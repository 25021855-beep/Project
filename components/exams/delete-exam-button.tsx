"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function DeleteExamButton({
  examId,
  examTitle,
}: {
  examId: string;
  examTitle: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`Xóa đề "${examTitle}" và toàn bộ lịch sử lượt làm của đề này?`)) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/exams/${examId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể xóa đề.");
        return;
      }
      toast.success("Đã xóa đề thi.");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối khi xóa đề.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8 text-muted-foreground hover:text-destructive ml-auto"
      onClick={handleDelete}
      disabled={deleting}
      title="Xóa đề thi"
      aria-label="Xóa đề thi"
    >
      {deleting ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Trash2 className="size-4" />
      )}
    </Button>
  );
}
