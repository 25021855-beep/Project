"use client";

import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type MediaFieldProps = {
  label: string;
  kind: "image" | "audio";
  value: string;
  onChange: (value: string) => void;
};

export function MediaUploadField({
  label,
  kind,
  value,
  onChange,
}: MediaFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Tải file thất bại.");
        return;
      }
      onChange(json.path);
      setPreviewUrl(json.signedUrl || null);
      toast.success("Đã tải file lên Supabase Storage riêng tư.");
    } catch {
      toast.error("Có lỗi khi tải file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handlePreview() {
    if (!value) return;
    setLoadingPreview(true);
    try {
      const res = await fetch(
        `/api/media/signed-url?path=${encodeURIComponent(value)}`
      );
      const json = await res.json();
      if (!res.ok || !json.signedUrl) {
        toast.error(json.error || "Không lấy được signed URL.");
        return;
      }
      setPreviewUrl(json.signedUrl);
    } catch {
      toast.error("Lỗi tạo link xem trước.");
    } finally {
      setLoadingPreview(false);
    }
  }

  return (
    <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label>{label}</Label>
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-accent">
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            Tải {kind === "image" ? "ảnh" : "audio"} lên Storage
            <input
              type="file"
              accept={kind === "image" ? "image/*" : "audio/*"}
              className="hidden"
              onChange={handleFileChange}
              disabled={uploading}
            />
          </label>
          {value && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePreview}
              disabled={loadingPreview}
            >
              {loadingPreview && <Loader2 className="size-3.5 animate-spin" />}
              Xem trước
            </Button>
          )}
        </div>
      </div>

      <Input
        placeholder={
          kind === "image"
            ? "images/... hoặc placeholder:image:Mo-ta"
            : "audio/... hoặc placeholder:audio:ten-file"
        }
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setPreviewUrl(null);
        }}
      />

      {previewUrl &&
        (kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Xem trước"
            className="max-h-48 rounded-md border bg-white object-contain"
          />
        ) : (
          <audio controls src={previewUrl} className="w-full h-9" />
        ))}
    </div>
  );
}
