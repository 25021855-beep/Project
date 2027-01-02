"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error boundary:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-xl border bg-card p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-100 text-red-700">
          <AlertTriangle className="size-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">Đã xảy ra lỗi khi tải trang</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Hệ thống gặp sự cố tạm thời. Bạn hãy thử tải lại trang hoặc quay về trang chủ.
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-muted-foreground">
            Mã lỗi: {error.digest}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button onClick={() => reset()}>
            <RotateCcw className="size-4" />
            Thử lại
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <Home className="size-4" />
              Về tổng quan
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
