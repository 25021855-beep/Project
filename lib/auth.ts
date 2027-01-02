import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Profile } from "@prisma/client";
import { createClient } from "@/utils/supabase/server";
import { prisma } from "@/lib/prisma";

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

/**
 * Kiểm tra nhanh cookie phiên Supabase trước khi gọi Auth/DB.
 * Giúp trang công khai (/) bỏ qua hoàn toàn round-trip khi khách chưa đăng nhập.
 */
async function hasSupabaseSessionCookie(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
}

/**
 * Dùng React cache() để trong MỘT request SSR chỉ xác minh auth 1 lần duy nhất
 * (thay vì lặp lại ở cả page.tsx lẫn AppShell).
 * Ưu tiên getClaims() (xác minh JWT chữ ký nhanh) cho trang đọc dữ liệu.
 */
export const getAuthIdentity = cache(
  async (): Promise<{
    id: string;
    email: string;
    fullNameFromMeta: string;
  } | null> => {
    if (!(await hasSupabaseSessionCookie())) {
      return null;
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;

    if (error || !claims?.sub) {
      return null;
    }

    const email = typeof claims.email === "string" ? claims.email : "";
    const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
    const fullNameFromMeta =
      typeof meta.full_name === "string"
        ? meta.full_name.trim()
        : typeof meta.name === "string"
          ? meta.name.trim()
          : "";

    return {
      id: claims.sub,
      email,
      fullNameFromMeta,
    };
  }
);

/**
 * Xác thực chặt hơn với Supabase Auth server (dành cho API ghi/xóa/admin).
 */
export const getVerifiedAuthUser = cache(async () => {
  if (!(await hasSupabaseSessionCookie())) {
    return null;
  }
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return null;
  }
  return user;
});

/**
 * Cache nhẹ profile trên bộ nhớ server (15 giây) cho trang đọc thông tin cá nhân
 * để tránh lặp lại query tới DB ap-southeast-1 (Singapore) khi chuyển tab liên tục.
 * Các API nhạy cảm (Admin/mutation) vẫn luôn đọc trực tiếp từ DB.
 */
const profileCache = new Map<string, { profile: Profile; expiresAt: number }>();
const PROFILE_CACHE_TTL_MS = 15_000;

export function invalidateProfileCache(userId: string) {
  profileCache.delete(userId);
}

/**
 * Tự động tạo bản ghi Profile trên server khi người dùng đăng nhập lần đầu.
 * Không tin tưởng role từ client metadata — luôn mặc định USER.
 */
export const getOrCreateProfile = cache(async (): Promise<Profile | null> => {
  const identity = await getAuthIdentity();
  if (!identity) {
    return null;
  }

  const cached = profileCache.get(identity.id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.profile;
  }

  const existing = await prisma.profile.findUnique({
    where: { id: identity.id },
  });

  if (existing) {
    profileCache.set(identity.id, {
      profile: existing,
      expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
    });
    return existing;
  }

  // Fallback lấy email/metadata mới nhất nếu JWT claim thiếu email
  let email = identity.email;
  let fullName = identity.fullNameFromMeta;
  if (!email) {
    const user = await getVerifiedAuthUser();
    if (!user?.email) return null;
    email = user.email;
    if (!fullName && typeof user.user_metadata?.full_name === "string") {
      fullName = user.user_metadata.full_name.trim();
    }
  }

  const fallbackName = fullName || email.split("@")[0] || "Học viên";

  const created = await prisma.profile.upsert({
    where: { id: identity.id },
    update: {},
    create: {
      id: identity.id,
      email: email.toLowerCase(),
      fullName: fallbackName,
      role: "USER",
    },
  });

  profileCache.set(identity.id, {
    profile: created,
    expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
  });
  return created;
});

async function getFreshProfileForMutation(): Promise<Profile | null> {
  const user = await getVerifiedAuthUser();
  if (!user || !user.email) {
    return null;
  }
  const existing = await prisma.profile.findUnique({
    where: { id: user.id },
  });
  if (existing) {
    profileCache.set(user.id, {
      profile: existing,
      expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
    });
    return existing;
  }
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const created = await prisma.profile.upsert({
    where: { id: user.id },
    update: {},
    create: {
      id: user.id,
      email: user.email.toLowerCase(),
      fullName: metaName || user.email.split("@")[0] || "Học viên",
      role: "USER",
    },
  });
  profileCache.set(user.id, {
    profile: created,
    expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
  });
  return created;
}

export async function requireUserPage(redirectPath = "/dashboard"): Promise<Profile> {
  const profile = await getOrCreateProfile();
  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(redirectPath)}`);
  }
  return profile;
}

export async function requireAdminPage(): Promise<Profile> {
  // Dùng profile đã cache trong request (getClaims + 15s RAM cache) cho trang đọc SSR;
  // mọi API ghi/xóa/upload/import của Admin vẫn gọi requireAdminApi() xác thực trực tiếp DB + getUser().
  const profile = await getOrCreateProfile();
  if (!profile) {
    redirect("/login?next=%2Fadmin");
  }
  if (profile.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }
  return profile;
}

export async function requireUserApi(): Promise<Profile> {
  const profile = await getOrCreateProfile();
  if (!profile) {
    throw new AuthError("Bạn cần đăng nhập để thực hiện thao tác này.", 401);
  }
  return profile;
}

export async function requireAdminApi(): Promise<Profile> {
  const profile = await getFreshProfileForMutation();
  if (!profile) {
    throw new AuthError("Bạn cần đăng nhập để thực hiện thao tác này.", 401);
  }
  if (profile.role !== "ADMIN") {
    throw new AuthError("Bạn không có quyền quản trị (ADMIN).", 403);
  }
  return profile;
}
