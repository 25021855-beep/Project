"use client";

import { useState } from "react";
import type { VocabWordType } from "@prisma/client";
import { FileUp, Loader2, Trash2, Upload } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { VOCAB_WORD_TYPE_LABELS } from "@/lib/vocab";

type ScannedWord = {
  term: string;
  wordType: VocabWordType;
  phonetic: string;
  meaningVi: string;
  exampleEn: string;
};

export function PdfUploadDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (deckId: string) => void;
}) {
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [title, setTitle] = useState("");
  const [words, setWords] = useState<ScannedWord[]>([]);

  async function handleFileSelect(file: File) {
    setError(null);
    setWords([]);
    setScanning(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/vocab/decks/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể quét file.");
        return;
      }
      setFileName(json.fileName);
      setTitle(json.suggestedTitle || "Bộ từ từ giáo viên");
      setWords(json.words || []);
      toast.success(`Đã tự động quét được ${json.count} từ mới!`);
    } catch {
      setError("Có lỗi kết nối khi tải & quét file.");
    } finally {
      setScanning(false);
    }
  }

  function updateWord(idx: number, patch: Partial<ScannedWord>) {
    setWords((prev) =>
      prev.map((w, i) => (i === idx ? { ...w, ...patch } : w))
    );
  }

  function removeWord(idx: number) {
    setWords((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleCommit() {
    if (!title.trim() || words.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/vocab/decks/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          topic: "Từ vựng từ giáo viên (PDF)",
          fileName: fileName || "tai-lieu.pdf",
          words,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể lưu bộ từ.");
        return;
      }
      toast.success(`Đã lưu bộ từ "${title.trim()}" (${json.wordCount} từ)!`);
      setWords([]);
      setFileName("");
      setTitle("");
      onOpenChange(false);
      onSaved(json.deckId);
    } catch {
      toast.error("Lỗi kết nối khi lưu bộ từ.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileUp className="size-5 text-primary" />
            Tải file PDF từ giáo viên &amp; tự động quét từ mới
          </DialogTitle>
          <DialogDescription>
            Hỗ trợ file <strong>.pdf</strong>, <strong>.txt</strong>, <strong>.csv</strong> (tối đa 10 MB). Hệ thống tự tách các cặp dạng{" "}
            <code>word - nghĩa</code>, <code>word (v) : nghĩa</code>, <code>word /ipa/ – nghĩa</code>. Bạn có thể sửa hoặc xóa dòng thừa trước khi lưu.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/30 p-6 text-center hover:border-primary/60 hover:bg-primary/5 transition-colors">
            {scanning ? (
              <Loader2 className="size-7 animate-spin text-primary" />
            ) : (
              <Upload className="size-7 text-muted-foreground" />
            )}
            <div className="text-sm font-medium">
              {scanning
                ? "Đang quét văn bản và trích xuất từ vựng..."
                : fileName || "Chọn file PDF / TXT / CSV danh sách từ mới"}
            </div>
            <div className="text-xs text-muted-foreground">
              Bạn có thể xóa hẳn bộ từ này sau khi đã học thuộc
            </div>
            <input
              type="file"
              accept=".pdf,.txt,.csv"
              className="hidden"
              disabled={scanning}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelect(f);
                e.target.value = "";
              }}
            />
          </label>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {words.length > 0 && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3 items-end">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="pdf-deck-title">Tên bộ từ vựng</Label>
                  <Input
                    id="pdf-deck-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Từ vựng Unit 5 - Cô Lan"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="success">Đã quét: {words.length} từ</Badge>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto rounded-lg border divide-y custom-scrollbar">
                {words.slice(0, 120).map((w, idx) => (
                  <div
                    key={`${w.term}-${idx}`}
                    className="grid gap-2 p-2.5 sm:grid-cols-12 items-center bg-card"
                  >
                    <Input
                      className="sm:col-span-4 h-8 text-xs font-medium"
                      value={w.term}
                      onChange={(e) => updateWord(idx, { term: e.target.value })}
                    />
                    <NativeSelect
                      className="sm:col-span-2 h-8 text-xs"
                      value={w.wordType}
                      onChange={(e) =>
                        updateWord(idx, { wordType: e.target.value as VocabWordType })
                      }
                    >
                      {Object.entries(VOCAB_WORD_TYPE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </NativeSelect>
                    <Input
                      className="sm:col-span-5 h-8 text-xs"
                      value={w.meaningVi}
                      onChange={(e) => updateWord(idx, { meaningVi: e.target.value })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="sm:col-span-1 size-8 text-destructive hover:text-destructive"
                      onClick={() => removeWord(idx)}
                      title="Xóa từ này"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
                {words.length > 120 && (
                  <div className="p-3 text-center text-xs text-muted-foreground">
                    ... và còn {words.length - 120} từ nữa sẽ được lưu đầy đủ.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button
            type="button"
            disabled={words.length === 0 || !title.trim() || saving}
            onClick={handleCommit}
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            Lưu bộ từ ({words.length} từ)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
