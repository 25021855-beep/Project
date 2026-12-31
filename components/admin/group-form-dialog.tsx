"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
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

type ChildQuestion = {
  id?: string;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
};

export type GroupRecord = {
  id?: string;
  part: number;
  title: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  status: "DRAFT" | "APPROVED";
  audioPath: string | null;
  imagePath: string | null;
  passage: string | null;
  passage2: string | null;
  passage3: string | null;
  audioScript: string | null;
  questions: (ChildQuestion & { orderInGroup: number })[];
};

const emptyChild = (): ChildQuestion => ({
  prompt: "",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correctOption: "A",
  explanation: "",
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: GroupRecord | null;
  onSaved: () => void;
};

export function GroupFormDialog({
  open,
  onOpenChange,
  initial,
  onSaved,
}: Props) {
  const [part, setPart] = useState(initial?.part ?? 6);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [topic, setTopic] = useState(initial?.topic ?? "Văn phòng & Công sở");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(
    initial?.difficulty ?? "MEDIUM"
  );
  const [status, setStatus] = useState<"DRAFT" | "APPROVED">(
    initial?.status ?? "DRAFT"
  );
  const [audioPath, setAudioPath] = useState(initial?.audioPath ?? "");
  const [imagePath, setImagePath] = useState(initial?.imagePath ?? "");
  const [passage, setPassage] = useState(initial?.passage ?? "");
  const [passage2, setPassage2] = useState(initial?.passage2 ?? "");
  const [passage3, setPassage3] = useState(initial?.passage3 ?? "");
  const [audioScript, setAudioScript] = useState(initial?.audioScript ?? "");
  const [questions, setQuestions] = useState<ChildQuestion[]>(() =>
    initial
      ? initial.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctOption: q.correctOption,
          explanation: q.explanation,
        }))
      : [emptyChild(), emptyChild(), emptyChild(), emptyChild()]
  );
  const [saving, setSaving] = useState(false);

  const isListeningGroup = part === 3 || part === 4;
  const isReadingGroup = part === 6 || part === 7;

  function updateChild(index: number, patch: Partial<ChildQuestion>) {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        part,
        title,
        topic,
        difficulty,
        status,
        audioPath: isListeningGroup ? audioPath || null : null,
        imagePath: isListeningGroup ? imagePath || null : null,
        passage: isReadingGroup ? passage || null : null,
        passage2: part === 7 ? passage2 || null : null,
        passage3: part === 7 ? passage3 || null : null,
        audioScript: isListeningGroup ? audioScript || null : null,
        questions: questions.map((q, idx) => ({
          ...q,
          orderInGroup: idx + 1,
        })),
      };

      const url = initial?.id
        ? `/api/admin/groups/${initial.id}`
        : "/api/admin/groups";
      const method = initial?.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.issues?.[0]?.message || json.error || "Lưu nhóm thất bại.");
        return;
      }
      toast.success(
        initial?.id ? "Đã cập nhật nhóm câu hỏi." : "Đã tạo nhóm câu hỏi mới."
      );
      onOpenChange(false);
      onSaved();
    } catch {
      toast.error("Có lỗi khi lưu nhóm câu hỏi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {initial?.id
              ? "Sửa nhóm câu hỏi"
              : LISTENING_ENABLED
                ? "Thêm nhóm câu hỏi (Part 3, 4, 6, 7)"
                : "Thêm đoạn văn (Part 6 & Part 7)"}
          </DialogTitle>
          <DialogDescription>
            {LISTENING_ENABLED
              ? "Các câu trong nhóm dùng chung audio (Part 3, 4) hoặc đoạn văn (Part 6, 7) và không bao giờ bị tách khi tạo đề."
              : "Các câu hỏi trong cùng đoạn văn dùng chung nội dung và không bao giờ bị tách khi tạo đề."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Part</Label>
              <NativeSelect
                value={part}
                onChange={(e) => {
                  const p = Number(e.target.value);
                  setPart(p);
                  if (!initial?.id) {
                    const desired = p === 6 ? 4 : 3;
                    setQuestions(Array.from({ length: desired }, emptyChild));
                  }
                }}
              >
                {LISTENING_ENABLED && <option value={3}>Part 3 (Hội thoại)</option>}
                {LISTENING_ENABLED && <option value={4}>Part 4 (Bài nói)</option>}
                <option value={6}>Part 6 (Đọc & điền đoạn văn)</option>
                <option value={7}>Part 7 (Đọc hiểu đoạn văn)</option>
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
                list="toeic-topics-group"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />
              <datalist id="toeic-topics-group">
                {COMMON_TOPICS.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Tiêu đề nhóm</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Hội thoại về lịch giao hàng quý 3"
              required
            />
          </div>

          {isListeningGroup && (
            <div className="space-y-3">
              <MediaUploadField
                label="Audio dùng chung (MP3/WAV)"
                kind="audio"
                value={audioPath}
                onChange={setAudioPath}
              />
              <MediaUploadField
                label="Biểu đồ / Hình ảnh đính kèm (tùy chọn)"
                kind="image"
                value={imagePath}
                onChange={setImagePath}
              />
              <div className="space-y-1.5">
                <Label>Audio Script (chỉ hiển thị sau khi nộp bài)</Label>
                <Textarea
                  rows={4}
                  value={audioScript}
                  onChange={(e) => setAudioScript(e.target.value)}
                  placeholder="Lời thoại đầy đủ của đoạn ghi âm..."
                />
              </div>
            </div>
          )}

          {isReadingGroup && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Đoạn văn chính (Passage 1) *</Label>
                <Textarea
                  rows={6}
                  value={passage}
                  onChange={(e) => setPassage(e.target.value)}
                  placeholder="Dán nội dung email, thông báo, bài báo..."
                  required
                />
              </div>
              {part === 7 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Đoạn văn 2 (nếu là đoạn đôi/ba)</Label>
                    <Textarea
                      rows={4}
                      value={passage2}
                      onChange={(e) => setPassage2(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Đoạn văn 3 (nếu là đoạn ba)</Label>
                    <Textarea
                      rows={4}
                      value={passage3}
                      onChange={(e) => setPassage3(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm">
                Danh sách câu hỏi con ({questions.length} câu)
              </h4>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuestions((prev) => [...prev, emptyChild()])}
              >
                <Plus className="size-4" />
                Thêm câu con
              </Button>
            </div>

            {questions.map((q, idx) => (
              <div
                key={q.id || idx}
                className="rounded-lg border bg-muted/20 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-primary">
                    Câu con #{idx + 1}
                  </span>
                  {questions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() =>
                        setQuestions((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="size-4" />
                      Xóa
                    </Button>
                  )}
                </div>

                <Input
                  placeholder="Nội dung câu hỏi..."
                  value={q.prompt}
                  onChange={(e) => updateChild(idx, { prompt: e.target.value })}
                  required
                />

                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Đáp án A"
                    value={q.optionA}
                    onChange={(e) => updateChild(idx, { optionA: e.target.value })}
                    required
                  />
                  <Input
                    placeholder="Đáp án B"
                    value={q.optionB}
                    onChange={(e) => updateChild(idx, { optionB: e.target.value })}
                    required
                  />
                  <Input
                    placeholder="Đáp án C"
                    value={q.optionC}
                    onChange={(e) => updateChild(idx, { optionC: e.target.value })}
                    required
                  />
                  <Input
                    placeholder="Đáp án D"
                    value={q.optionD}
                    onChange={(e) => updateChild(idx, { optionD: e.target.value })}
                    required
                  />
                </div>

                <div className="grid gap-2 sm:grid-cols-4">
                  <NativeSelect
                    value={q.correctOption}
                    onChange={(e) =>
                      updateChild(idx, {
                        correctOption: e.target.value as "A" | "B" | "C" | "D",
                      })
                    }
                  >
                    <option value="A">Đáp án đúng: A</option>
                    <option value="B">Đáp án đúng: B</option>
                    <option value="C">Đáp án đúng: C</option>
                    <option value="D">Đáp án đúng: D</option>
                  </NativeSelect>
                  <div className="sm:col-span-3">
                    <Input
                      placeholder="Giải thích đáp án..."
                      value={q.explanation}
                      onChange={(e) =>
                        updateChild(idx, { explanation: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {initial?.id ? "Lưu thay đổi nhóm" : "Tạo nhóm câu hỏi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
