"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { MediaUploadField } from "@/components/admin/media-upload-field";
import { COMMON_TOPICS, LISTENING_ENABLED } from "@/lib/toeic";

export type SingleQuestionRecord = {
  id?: string;
  part: number;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  status: "DRAFT" | "APPROVED";
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string | null;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  audioPath: string | null;
  imagePath: string | null;
  audioScript: string | null;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: SingleQuestionRecord | null;
  onSaved: () => void;
};

export function QuestionFormDialog({
  open,
  onOpenChange,
  initial,
  onSaved,
}: Props) {
  const [part, setPart] = useState(initial?.part ?? 5);
  const [topic, setTopic] = useState(initial?.topic ?? "Ngữ pháp");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(
    initial?.difficulty ?? "MEDIUM"
  );
  const [status, setStatus] = useState<"DRAFT" | "APPROVED">(
    initial?.status ?? "DRAFT"
  );
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [optionA, setOptionA] = useState(initial?.optionA ?? "");
  const [optionB, setOptionB] = useState(initial?.optionB ?? "");
  const [optionC, setOptionC] = useState(initial?.optionC ?? "");
  const [optionD, setOptionD] = useState(initial?.optionD ?? "");
  const [correctOption, setCorrectOption] = useState<"A" | "B" | "C" | "D">(
    initial?.correctOption ?? "A"
  );
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [audioPath, setAudioPath] = useState(initial?.audioPath ?? "");
  const [imagePath, setImagePath] = useState(initial?.imagePath ?? "");
  const [audioScript, setAudioScript] = useState(initial?.audioScript ?? "");
  const [saving, setSaving] = useState(false);

  const isPart2 = part === 2;
  const hasAudio = part === 1 || part === 2;
  const hasImage = part === 1;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        part,
        topic,
        difficulty,
        status,
        prompt,
        optionA,
        optionB,
        optionC,
        optionD: isPart2 ? null : optionD,
        correctOption: isPart2 && correctOption === "D" ? "A" : correctOption,
        explanation,
        audioPath: hasAudio ? audioPath || null : null,
        imagePath: hasImage ? imagePath || null : null,
        audioScript: hasAudio ? audioScript || null : null,
      };

      const url = initial?.id
        ? `/api/admin/questions/${initial.id}`
        : "/api/admin/questions";
      const method = initial?.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.issues?.[0]?.message || json.error || "Lưu thất bại.");
        return;
      }

      toast.success(initial?.id ? "Đã cập nhật câu hỏi." : "Đã thêm câu hỏi mới.");
      onOpenChange(false);
      onSaved();
    } catch {
      toast.error("Có lỗi xảy ra khi lưu câu hỏi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {initial?.id
              ? "Sửa câu hỏi đơn"
              : LISTENING_ENABLED
                ? "Thêm câu hỏi đơn (Part 1, 2, 5)"
                : "Thêm câu hỏi Part 5 (Chọn đáp án đúng)"}
          </DialogTitle>
          <DialogDescription>
            {LISTENING_ENABLED
              ? "Part 2 chỉ có 3 lựa chọn (A–C). Part 1 và Part 5 có đủ 4 lựa chọn (A–D)."
              : "Nhập câu hỏi trắc nghiệm 4 lựa chọn (A–D), đáp án đúng và giải thích tiếng Việt."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Part</Label>
              <NativeSelect
                value={part}
                onChange={(e) => {
                  const p = Number(e.target.value);
                  setPart(p);
                  if (p === 2 && correctOption === "D") setCorrectOption("A");
                }}
              >
                {LISTENING_ENABLED && <option value={1}>Part 1 (Mô tả tranh)</option>}
                {LISTENING_ENABLED && <option value={2}>Part 2 (Hỏi - Đáp)</option>}
                <option value={5}>Part 5 (Chọn đáp án đúng)</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Độ khó</Label>
              <NativeSelect
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD")}
              >
                <option value="EASY">Dễ</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="HARD">Khó</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Trạng thái</Label>
              <NativeSelect
                value={status}
                onChange={(e) => setStatus(e.target.value as "DRAFT" | "APPROVED")}
              >
                <option value="DRAFT">Nháp</option>
                <option value="APPROVED">Đã duyệt</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Chủ đề</Label>
              <Input
                list="toeic-topics-single"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />
              <datalist id="toeic-topics-single">
                {COMMON_TOPICS.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>

          {hasImage && (
            <MediaUploadField
              label="Hình ảnh (Part 1)"
              kind="image"
              value={imagePath}
              onChange={setImagePath}
            />
          )}

          {hasAudio && (
            <MediaUploadField
              label="File âm thanh (MP3/WAV)"
              kind="audio"
              value={audioPath}
              onChange={setAudioPath}
            />
          )}

          <div className="space-y-1.5">
            <Label>Nội dung câu hỏi</Label>
            <Textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Nhập câu hỏi hoặc yêu cầu..."
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Đáp án A</Label>
              <Input value={optionA} onChange={(e) => setOptionA(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Đáp án B</Label>
              <Input value={optionB} onChange={(e) => setOptionB(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Đáp án C</Label>
              <Input value={optionC} onChange={(e) => setOptionC(e.target.value)} required />
            </div>
            {!isPart2 && (
              <div className="space-y-1.5">
                <Label>Đáp án D</Label>
                <Input value={optionD} onChange={(e) => setOptionD(e.target.value)} required />
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Đáp án đúng</Label>
              <NativeSelect
                value={correctOption}
                onChange={(e) =>
                  setCorrectOption(e.target.value as "A" | "B" | "C" | "D")
                }
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                {!isPart2 && <option value="D">D</option>}
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Giải thích chi tiết</Label>
            <Textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Giải thích tại sao chọn đáp án đúng..."
            />
          </div>

          {hasAudio && (
            <div className="space-y-1.5">
              <Label>Audio Script (chỉ hiển thị sau khi nộp bài)</Label>
              <Textarea
                rows={3}
                value={audioScript}
                onChange={(e) => setAudioScript(e.target.value)}
                placeholder="Nội dung băng ghi âm..."
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {initial?.id ? "Lưu thay đổi" : "Tạo câu hỏi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
