"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function RetryWrongButton({
  attemptId,
  label = "Làm lại câu sai",
  variant = "outline",
  size = "default",
}: {
  attemptId?: string;
  label?: string;
  variant?: "default" | "outline" | "secondary";
  size?: "default" | "sm";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRetry() {
    setLoading(true);
    try {
      const res = await fetch("/api/exams/retry-wrong", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, autoStart: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không tạo được đề làm lại câu sai.");
        return;
      }
      toast.success(`Đã tạo đề làm lại ${json.totalQuestions} câu sai!`);
      if (json.attemptId) {
        router.push(`/attempts/${json.attemptId}`);
      } else {
        router.push("/exams");
      }
    } catch {
      toast.error("Có lỗi xảy ra.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant={variant} size={size} onClick={handleRetry} disabled={loading}>
      {loading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <RotateCcw className="size-4" />
      )}
      {label}
    </Button>
  );
}
