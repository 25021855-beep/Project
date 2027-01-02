"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function DeleteExamButton({
  examId,
  examTitle,
}: {
  examId: string;
  examTitle: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/exams/${examId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể xóa đề.");
        return;
      }
      setOpen(false);
      toast.success("Đã xóa đề thi.");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối khi xóa đề.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground hover:text-destructive ml-auto"
        onClick={() => setOpen(true)}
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

      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Xóa đề thi này?"
        description={`Đề "${examTitle}" và toàn bộ lịch sử lượt làm của đề sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa đề"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </>
  );
}
