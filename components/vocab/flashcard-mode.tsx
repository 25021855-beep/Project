"use client";

import { useCallback, useEffect, useState } from "react";
import type { VocabWordType } from "@prisma/client";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  Shuffle,
  Star,
  Volume2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { VOCAB_WORD_TYPE_LABELS, VOCAB_WORD_TYPE_SHORT } from "@/lib/vocab";
import { cn } from "@/lib/utils";

export type VocabWordClient = {
  id: string;
  deckId: string;
  term: string;
  wordType: VocabWordType;
  phonetic: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  wordForms: string;
  topic: string;
  isSystem: boolean;
  mastered: boolean;
  isStarred?: boolean;
  correctCount: number;
  wrongCount: number;
  repetitions?: number;
  intervalDays?: number;
  nextReviewAt?: string | null;
};

export function speakEnglish(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

export function FlashcardMode({
  initialWords,
  onExit,
  onProgressSynced,
}: {
  initialWords: VocabWordClient[];
  onExit: () => void;
  onProgressSynced?: () => void;
}) {
  const [words, setWords] = useState<VocabWordClient[]>(initialWords);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const current = words[index];
  const masteredCount = words.filter((w) => w.mastered).length;
  const pct = words.length > 0 ? Math.round(((index + 1) / words.length) * 100) : 0;

  const markStatus = useCallback(
    async (mastered: boolean, quality?: number) => {
      if (!current) return;
      const wordId = current.id;
      const q = quality ?? (mastered ? 4 : 1);
      setWords((prev) =>
        prev.map((w) => (w.id === wordId ? { ...w, mastered } : w))
      );

      // Chuyển sang thẻ tiếp theo cho mượt tay
      if (index < words.length - 1) {
        setFlipped(false);
        setIndex((i) => i + 1);
      }

      try {
        await fetch("/api/vocab/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            updates: [
              {
                wordId,
                mastered,
                quality: q,
                correctDelta: q >= 3 ? 1 : 0,
                wrongDelta: q < 3 ? 1 : 0,
              },
            ],
          }),
        });
        onProgressSynced?.();
      } catch {
        toast.error("Chưa lưu được trạng thái lên máy chủ.");
      }
    },
    [current, index, onProgressSynced, words.length]
  );

  const toggleStar = useCallback(async () => {
    if (!current) return;
    const wordId = current.id;
    const nextStar = !current.isStarred;
    setWords((prev) =>
      prev.map((w) => (w.id === wordId ? { ...w, isStarred: nextStar } : w))
    );
    try {
      const res = await fetch(`/api/vocab/words/${wordId}/star`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isStarred: nextStar }),
      });
      if (!res.ok) throw new Error();
      onProgressSynced?.();
    } catch {
      setWords((prev) =>
        prev.map((w) => (w.id === wordId ? { ...w, isStarred: !nextStar } : w))
      );
      toast.error("Không thể cập nhật dấu sao.");
    }
  }, [current, onProgressSynced]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowLeft" && index > 0) {
        setFlipped(false);
        setIndex((i) => i - 1);
      } else if (e.key === "ArrowRight" && index < words.length - 1) {
        setFlipped(false);
        setIndex((i) => i + 1);
      } else if (e.key === "1") {
        markStatus(false, 1);
      } else if (e.key === "2") {
        markStatus(false, 3);
      } else if (e.key === "3") {
        markStatus(true, 4);
      } else if (e.key === "s" || e.key === "S") {
        toggleStar();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [index, markStatus, toggleStar, words.length]);

  function handleShuffle() {
    const copy = [...words];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setWords(copy);
    setIndex(0);
    setFlipped(false);
    toast.success("Đã xáo trộn bộ thẻ!");
  }

  if (!current) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center space-y-3">
        <p className="text-muted-foreground text-sm">Không có từ vựng nào để học.</p>
        <Button onClick={onExit}>Quay lại</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft className="size-4" />
          Đổi chế độ
        </Button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="success">Đã thuộc: {masteredCount}/{words.length}</Badge>
          <Button variant="outline" size="sm" onClick={handleShuffle}>
            <Shuffle className="size-3.5" />
            Trộn thẻ
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Thẻ {index + 1} / {words.length}</span>
          <span>{current.topic}</span>
        </div>
        <Progress value={pct} />
      </div>

      {/* Thẻ lật Flashcard 3D kiểu Quizlet */}
      <div key={current.id} className="flip-scene animate-panel-enter">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label="Lật thẻ flashcard 3D"
          className={cn(
            "flip-card relative w-full h-[320px] sm:h-[360px] cursor-pointer text-center select-none",
            flipped && "is-flipped"
          )}
        >
          {/* Mặt trước */}
          <div className="flip-face absolute inset-0 rounded-2xl border-2 border-border bg-card p-6 sm:p-10 shadow-md transition-colors hover:border-primary/45 flex flex-col items-center justify-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="secondary">Tiếng Anh</Badge>
              <Badge variant="outline">
                {VOCAB_WORD_TYPE_LABELS[current.wordType]} ({VOCAB_WORD_TYPE_SHORT[current.wordType]})
              </Badge>
              {current.mastered && <Badge variant="success">Đã thuộc</Badge>}
              {current.intervalDays && current.intervalDays > 0 ? (
                <Badge variant="outline" className="text-[11px] gap-1">
                  <Clock className="size-3" />
                  SRS: {current.intervalDays}d
                </Badge>
              ) : null}
            </div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {current.term}
            </div>
            {current.phonetic && (
              <div className="text-sm font-mono text-muted-foreground">
                {current.phonetic}
              </div>
            )}
            {current.wordForms && (
              <div className="rounded-md bg-muted px-3 py-1 text-xs text-muted-foreground">
                Dạng từ: <strong>{current.wordForms}</strong>
              </div>
            )}
            <div className="pt-2 text-xs text-muted-foreground">
              Nhấn vào thẻ hoặc phím <kbd className="rounded border bg-muted px-1.5 py-0.5">Space</kbd> để lật 3D
            </div>
          </div>

          {/* Mặt sau */}
          <div className="flip-face flip-face-back absolute inset-0 rounded-2xl border-2 border-primary/35 bg-gradient-to-br from-indigo-50/90 via-white to-slate-50 p-6 sm:p-10 shadow-md flex flex-col items-center justify-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="default">Nghĩa tiếng Việt</Badge>
              <Badge variant="outline">
                {VOCAB_WORD_TYPE_LABELS[current.wordType]} ({VOCAB_WORD_TYPE_SHORT[current.wordType]})
              </Badge>
              {current.mastered && <Badge variant="success">Đã thuộc</Badge>}
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-primary">
              {current.meaningVi}
            </div>
            {current.exampleEn && (
              <div className="max-w-lg space-y-1 rounded-xl bg-white/95 border p-4 text-sm text-left shadow-xs">
                <div className="font-medium text-slate-900">{current.exampleEn}</div>
                {current.exampleVi && (
                  <div className="text-xs text-muted-foreground">{current.exampleVi}</div>
                )}
              </div>
            )}
            <div className="text-xs text-muted-foreground">
              Nhấn <kbd className="rounded border bg-white px-1.5 py-0.5">1</kbd> Chưa thuộc ·{" "}
              <kbd className="rounded border bg-white px-1.5 py-0.5">2</kbd> Nhớ tạm ·{" "}
              <kbd className="rounded border bg-white px-1.5 py-0.5">3</kbd> Đã thuộc
            </div>
          </div>
        </button>
      </div>

      {/* Thanh hành động */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              speakEnglish(current.term);
            }}
          >
            <Volume2 className="size-4" />
            Phát âm
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleStar}
            className={cn(
              current.isStarred && "border-amber-400 bg-amber-50 text-amber-700 hover:bg-amber-100"
            )}
            title="Đánh dấu sao (phím S)"
          >
            <Star className={cn("size-4", current.isStarred && "fill-amber-500 text-amber-500")} />
            {current.isStarred ? "Đã gắn sao" : "Gắn sao (S)"}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="border-rose-300 text-rose-700 hover:bg-rose-50"
            onClick={() => markStatus(false, 1)}
          >
            <XCircle className="size-4" />
            Chưa thuộc (1)
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-amber-300 text-amber-700 hover:bg-amber-50"
            onClick={() => markStatus(false, 3)}
          >
            <Clock className="size-4" />
            Nhớ tạm (2)
          </Button>
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={() => markStatus(true, 4)}
          >
            <CheckCircle2 className="size-4" />
            Đã thuộc (3)
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <Button
          variant="ghost"
          size="sm"
          disabled={index <= 0}
          onClick={() => {
            setFlipped(false);
            setIndex((i) => i - 1);
          }}
        >
          <ChevronLeft className="size-4" />
          Thẻ trước
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setIndex(0);
            setFlipped(false);
          }}
        >
          <RotateCcw className="size-3.5" />
          Học lại từ đầu
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={index >= words.length - 1}
          onClick={() => {
            setFlipped(false);
            setIndex((i) => i + 1);
          }}
        >
          Thẻ tiếp
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
