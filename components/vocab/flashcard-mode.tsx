"use client";

import { useCallback, useEffect, useState } from "react";
import type { VocabWordType } from "@prisma/client";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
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
  correctCount: number;
  wrongCount: number;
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
    async (mastered: boolean) => {
      if (!current) return;
      const wordId = current.id;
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
                correctDelta: mastered ? 1 : 0,
                wrongDelta: mastered ? 0 : 1,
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
        markStatus(false);
      } else if (e.key === "2") {
        markStatus(true);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [index, markStatus, words.length]);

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

      {/* Thẻ lật Flashcard kiểu Quizlet */}
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className={cn(
          "w-full min-h-[300px] sm:min-h-[340px] rounded-2xl border-2 p-6 sm:p-10 shadow-sm transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-4 select-none",
          flipped
            ? "border-primary/40 bg-indigo-50/70"
            : "border-border bg-card hover:border-primary/40"
        )}
      >
        <div className="flex items-center gap-2">
          <Badge variant={flipped ? "default" : "secondary"}>
            {flipped ? "Nghĩa tiếng Việt" : "Tiếng Anh"}
          </Badge>
          <Badge variant="outline">
            {VOCAB_WORD_TYPE_LABELS[current.wordType]} ({VOCAB_WORD_TYPE_SHORT[current.wordType]})
          </Badge>
          {current.mastered && <Badge variant="success">Đã thuộc</Badge>}
        </div>

        {!flipped ? (
          <>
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
              Nhấn vào thẻ hoặc phím <kbd className="rounded border bg-muted px-1.5 py-0.5">Space</kbd> để xem nghĩa
            </div>
          </>
        ) : (
          <>
            <div className="text-2xl sm:text-3xl font-bold text-primary">
              {current.meaningVi}
            </div>
            {current.exampleEn && (
              <div className="max-w-lg space-y-1 rounded-xl bg-white/90 border p-4 text-sm text-left">
                <div className="font-medium text-slate-900">{current.exampleEn}</div>
                {current.exampleVi && (
                  <div className="text-xs text-muted-foreground">{current.exampleVi}</div>
                )}
              </div>
            )}
          </>
        )}
      </button>

      {/* Thanh hành động */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            speakEnglish(current.term);
          }}
        >
          <Volume2 className="size-4" />
          Nghe phát âm
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="border-rose-300 text-rose-700 hover:bg-rose-50"
            onClick={() => markStatus(false)}
          >
            <XCircle className="size-4" />
            Chưa thuộc (1)
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={() => markStatus(true)}
          >
            <CheckCircle2 className="size-4" />
            Đã thuộc (2)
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
