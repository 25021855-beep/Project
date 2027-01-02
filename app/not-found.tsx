import Link from "next/link";
import { FileQuestion, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-xl border bg-card p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <FileQuestion className="size-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">404 — Không tìm thấy trang</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Đường dẫn bạn truy cập không tồn tại hoặc đã bị di chuyển.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button asChild>
            <Link href="/dashboard">
              <Home className="size-4" />
              Về tổng quan
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Trang chủ</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
