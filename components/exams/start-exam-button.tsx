"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function StartExamButton({
  examId,
  mode,
  label = "Làm bài",
  forceNew = false,
  variant = "default",
}: {
  examId: string;
  mode?: "EXAM" | "PRACTICE";
  label?: string;
  forceNew?: boolean;
  variant?: "default" | "outline" | "secondary";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleStart() {
    setLoading(true);
    try {
      const res = await fetch(`/api/exams/${examId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, forceNew }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể bắt đầu bài thi.");
        return;
      }
      router.push(`/attempts/${json.attemptId}`);
    } catch {
      toast.error("Có lỗi kết nối.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant={variant} size="sm" onClick={handleStart} disabled={loading}>
      {loading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : forceNew ? (
        <RotateCcw className="size-4" />
      ) : (
        <Play className="size-4" />
      )}
      {label}
    </Button>
  );
}
