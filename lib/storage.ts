import "server-only";

import crypto from "crypto";
import { createAdminClient } from "@/utils/supabase/server";

export const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "toeic-media";

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
]);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

// Cache signed URL trong RAM server 45 phút (URL sống 60 phút)
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();
const CACHE_TTL_MS = 45 * 60 * 1000;

export function isPlaceholderPath(path: string | null | undefined): boolean {
  return Boolean(path && path.startsWith("placeholder:"));
}

export function isValidStoragePath(path: string): boolean {
  if (!path || path.includes("..") || path.startsWith("/") || path.includes("\\")) {
    return false;
  }
  return /^(images|audio)\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp|gif|mp3|wav|ogg|m4a|aac)$/i.test(
    path
  );
}

export function getPlaceholderMediaUrl(path: string): string {
  const withoutPrefix = path.replace(/^placeholder:/, "");
  return `/api/media/placeholder?ref=${encodeURIComponent(withoutPrefix)}`;
}

export async function createSignedMediaUrl(
  path: string | null | undefined,
  expiresInSeconds = 3600
): Promise<string | null> {
  if (!path) return null;
  if (isPlaceholderPath(path)) {
    return getPlaceholderMediaUrl(path);
  }
  if (!isValidStoragePath(path)) {
    return null;
  }

  const cached = signedUrlCache.get(path);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(path, expiresInSeconds);
    if (error || !data?.signedUrl) {
      return null;
    }
    signedUrlCache.set(path, {
      url: data.signedUrl,
      expiresAt: Date.now() + Math.min(CACHE_TTL_MS, expiresInSeconds * 750),
    });
    return data.signedUrl;
  } catch {
    return null;
  }
}

/**
 * Tạo hàng loạt signed URL chỉ trong 1 HTTP request tới Supabase Storage
 * kết hợp cache RAM server 45 phút.
 */
export async function resolveSignedMediaUrlsBatch(
  paths: (string | null | undefined)[],
  expiresInSeconds = 3600
): Promise<Map<string, string | null>> {
  const result = new Map<string, string | null>();
  const toSign: string[] = [];
  const now = Date.now();

  for (const raw of paths) {
    if (!raw || result.has(raw)) continue;
    if (isPlaceholderPath(raw)) {
      result.set(raw, getPlaceholderMediaUrl(raw));
      continue;
    }
    if (!isValidStoragePath(raw)) {
      result.set(raw, null);
      continue;
    }
    const cached = signedUrlCache.get(raw);
    if (cached && cached.expiresAt > now) {
      result.set(raw, cached.url);
    } else {
      toSign.push(raw);
    }
  }

  if (toSign.length > 0) {
    try {
      const admin = createAdminClient();
      const { data, error } = await admin.storage
        .from(STORAGE_BUCKET)
        .createSignedUrls(toSign, expiresInSeconds);

      if (!error && Array.isArray(data)) {
        const ttl = Math.min(CACHE_TTL_MS, expiresInSeconds * 750);
        for (const item of data) {
          if (item.path && item.signedUrl && !item.error) {
            result.set(item.path, item.signedUrl);
            signedUrlCache.set(item.path, {
              url: item.signedUrl,
              expiresAt: now + ttl,
            });
          } else if (item.path) {
            result.set(item.path, null);
          }
        }
      } else {
        for (const p of toSign) result.set(p, null);
      }
    } catch {
      for (const p of toSign) result.set(p, null);
    }
  }

  return result;
}

export async function uploadMediaFile(
  file: File,
  kind: "image" | "audio"
): Promise<{ path: string; signedUrl: string | null }> {
  const mime = (file.type || "").toLowerCase();
  if (kind === "image") {
    if (!ALLOWED_IMAGE_TYPES.has(mime)) {
      throw new Error("Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error("Dung lượng ảnh tối đa là 5 MB.");
    }
  } else {
    if (!ALLOWED_AUDIO_TYPES.has(mime)) {
      throw new Error("Chỉ chấp nhận file âm thanh MP3, WAV, M4A, OGG hoặc AAC.");
    }
    if (file.size > MAX_AUDIO_BYTES) {
      throw new Error("Dung lượng file audio tối đa là 25 MB.");
    }
  }

  const rawExt = file.name.split(".").pop()?.toLowerCase() || "";
  const safeExt =
    kind === "image"
      ? ["jpg", "jpeg", "png", "webp", "gif"].includes(rawExt)
        ? rawExt
        : "png"
      : ["mp3", "wav", "ogg", "m4a", "aac"].includes(rawExt)
        ? rawExt
        : "mp3";

  const folder = kind === "image" ? "images" : "audio";
  const path = `${folder}/${Date.now()}-${crypto.randomUUID()}.${safeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const admin = createAdminClient();
  const { error } = await admin.storage.from(STORAGE_BUCKET).upload(path, buffer, {
    contentType: mime || (kind === "image" ? "image/png" : "audio/mpeg"),
    upsert: false,
  });

  if (error) {
    throw new Error(`Không thể tải file lên Storage: ${error.message}`);
  }

  const signedUrl = await createSignedMediaUrl(path);
  return { path, signedUrl };
}
