"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Headphones, RotateCcw, Star, Volume2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { normalizeAnswer, VOCAB_WORD_TYPE_LABELS } from "@/lib/vocab";
import { speakEnglish, type VocabWordClient } from "@/components/vocab/flashcard-mode";
import { cn } from "@/lib/utils";

export type QuizQuestionType =
  | "MCQ_EN_VI"
  | "MCQ_VI_EN"
  | "TRUE_FALSE"
  | "WRITING"
  | "DICTATION"
  | "MIXED";

type GeneratedQuizItem = {
  word: VocabWordClient;
  kind: "MCQ_EN_VI" | "MCQ_VI_EN" | "TRUE_FALSE" | "WRITING" | "DICTATION";
  prompt: string;
  options: string[];
  correctAnswer: string;
  tfShownMeaning?: string;
  tfIsTrue?: boolean;
};

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuizItems(words: VocabWordClient[], mode: QuizQuestionType): GeneratedQuizItem[] {
  const allMeanings = words.map((w) => w.meaningVi);
  const allTerms = words.map((w) => w.term);

  return words.map((w, idx) => {
    const kindPool: Array<"MCQ_EN_VI" | "MCQ_VI_EN" | "TRUE_FALSE" | "WRITING" | "DICTATION"> = [
      "MCQ_EN_VI",
      "MCQ_VI_EN",
      "TRUE_FALSE",
      "WRITING",
      "DICTATION",
    ];
    const kind = mode === "MIXED" ? kindPool[idx % kindPool.length] : mode;

    if (kind === "MCQ_EN_VI") {
      const distractors = shuffleArr(
        Array.from(new Set(allMeanings.filter((m) => m !== w.meaningVi)))
      ).slice(0, 3);
      while (distractors.length < 3) distractors.push(`(khác #${distractors.length + 1})`);
      return {
        word: w,
        kind,
        prompt: w.term,
        options: shuffleArr([w.meaningVi, ...distractors]),
        correctAnswer: w.meaningVi,
      };
    }

    if (kind === "MCQ_VI_EN") {
      const distractors = shuffleArr(
        Array.from(new Set(allTerms.filter((t) => t !== w.term)))
      ).slice(0, 3);
      while (distractors.length < 3) distractors.push(`option${distractors.length + 1}`);
      return {
        word: w,
        kind,
        prompt: w.meaningVi,
        options: shuffleArr([w.term, ...distractors]),
        correctAnswer: w.term,
      };
    }

    if (kind === "TRUE_FALSE") {
      const isTrue = Math.random() >= 0.5 || words.length < 2;
      const shown = isTrue
        ? w.meaningVi
        : shuffleArr(allMeanings.filter((m) => m !== w.meaningVi))[0] || w.meaningVi;
      const actualTrue = shown === w.meaningVi;
      return {
        word: w,
        kind,
        prompt: w.term,
        tfShownMeaning: shown,
        tfIsTrue: actualTrue,
        options: ["Đúng", "Sai"],
        correctAnswer: actualTrue ? "Đúng" : "Sai",
      };
    }

    if (kind === "DICTATION") {
      return {
        word: w,
        kind: "DICTATION",
        prompt: "Nghe phát âm và gõ lại từ tiếng Anh",
        options: [],
        correctAnswer: w.term,
      };
    }

    return {
      word: w,
      kind: "WRITING",
      prompt: w.meaningVi,
      options: [],
      correctAnswer: w.term,
    };
  });
}

export function QuizMode({
  words,
  quizType,
  onExit,
  onProgressSynced,
}: {
  words: VocabWordClient[];
  quizType: QuizQuestionType;
  onExit: () => void;
  onProgressSynced?: () => void;
}) {
  const [activeWords, setActiveWords] = useState<VocabWordClient[]>(words);
  const [items, setItems] = useState<GeneratedQuizItem[]>(() =>
    buildQuizItems(words, quizType)
  );
  const [index, setIndex] = useState(0);
  const [typingInput, setTypingInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [results, setResults] = useState<
    Array<{ item: GeneratedQuizItem; userAnswer: string; isCorrect: boolean }>
  >([]);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    correctAnswer: string;
    userAnswer: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [starredMap, setStarredMap] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    for (const w of words) {
      if (w.isStarred) m[w.id] = true;
    }
    return m;
  });

  const current = items[index];
  const scoreCount = useMemo(
    () => results.filter((r) => r.isCorrect).length,
    [results]
  );

  // Tự động phát âm khi vào câu Nghe & gõ chính tả (Dictation)
  useEffect(() => {
    if (!finished && current?.kind === "DICTATION" && !lastFeedback) {
      const t = setTimeout(() => speakEnglish(current.word.term), 250);
      return () => clearTimeout(t);
    }
  }, [current, finished, lastFeedback]);

  async function toggleCurrentStar() {
    if (!current) return;
    const id = current.word.id;
    const next = !starredMap[id];
    setStarredMap((prev) => ({ ...prev, [id]: next }));
    try {
      const res = await fetch(`/api/vocab/words/${id}/star`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isStarred: next }),
      });
      if (!res.ok) throw new Error();
      onProgressSynced?.();
    } catch {
      setStarredMap((prev) => ({ ...prev, [id]: !next }));
      toast.error("Không thể cập nhật dấu sao.");
    }
  }

  async function syncAllProgress(finalResults: typeof results) {
    try {
      await fetch("/api/vocab/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updates: finalResults.map((r) => ({
            wordId: r.item.word.id,
            mastered: r.isCorrect,
            correctDelta: r.isCorrect ? 1 : 0,
            wrongDelta: r.isCorrect ? 0 : 1,
          })),
        }),
      });
      onProgressSynced?.();
    } catch {
      toast.error("Chưa đồng bộ được kết quả kiểm tra lên server.");
    }
  }

  function submitAnswer(answer: string) {
    if (!current || lastFeedback) return;
    const isCorrect =
      current.kind === "WRITING" || current.kind === "DICTATION"
        ? normalizeAnswer(answer) === normalizeAnswer(current.correctAnswer)
        : answer === current.correctAnswer;

    const nextResults = [...results, { item: current, userAnswer: answer, isCorrect }];
    setResults(nextResults);
    setLastFeedback({
      isCorrect,
      correctAnswer: current.correctAnswer,
      userAnswer: answer,
    });

    if (index === items.length - 1) {
      syncAllProgress(nextResults);
    }
  }

  function handleNext() {
    setLastFeedback(null);
    setTypingInput("");
    setShowHint(false);
    if (index >= items.length - 1) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function handleRetryWrong() {
    const wrongWords = results.filter((r) => !r.isCorrect).map((r) => r.item.word);
    if (wrongWords.length === 0) return;
    setActiveWords(wrongWords);
    setItems(buildQuizItems(wrongWords, quizType));
    setIndex(0);
    setResults([]);
    setLastFeedback(null);
    setTypingInput("");
    setShowHint(false);
    setFinished(false);
  }

  if (finished) {
    const wrongItems = results.filter((r) => !r.isCorrect);
    const pct = items.length > 0 ? Math.round((scoreCount / items.length) * 100) : 0;

    return (
      <div className="mx-auto max-w-3xl space-y-5 animate-pop-in">
        <Card className="text-center py-6 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl">Hoàn thành bài kiểm tra!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-bold text-primary">
              {scoreCount} / {items.length} ({pct}%)
            </div>
            <p className="text-sm text-muted-foreground">
              Tiến độ thuộc / chưa thuộc đã được tự động lưu vào tài khoản của bạn.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {wrongItems.length > 0 && (
                <Button onClick={handleRetryWrong}>
                  <RotateCcw className="size-4" />
                  Ôn lại {wrongItems.length} từ sai
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  setItems(buildQuizItems(activeWords, quizType));
                  setIndex(0);
                  setResults([]);
                  setFinished(false);
                }}
              >
                Làm lại lượt này
              </Button>
              <Button variant="ghost" onClick={onExit}>
                Về kho từ vựng
              </Button>
            </div>
          </CardContent>
        </Card>

        {wrongItems.length > 0 && (
          <Card className="py-4">
            <CardHeader className="px-5">
              <CardTitle className="text-base">Danh sách từ cần nhớ lại ({wrongItems.length})</CardTitle>
            </CardHeader>
            <CardContent className="px-5 space-y-2">
              {wrongItems.map((r, i) => (
                <div
                  key={`${r.item.word.id}-${i}`}
                  className="rounded-lg border border-rose-200 bg-rose-50/40 p-3 text-sm flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-bold">{r.item.word.term}</span>{" "}
                    <span className="text-muted-foreground">— {r.item.word.meaningVi}</span>
                  </div>
                  <div className="text-xs text-rose-700">
                    Bạn trả lời: <strong>{r.userAnswer || "(bỏ trống)"}</strong>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft className="size-4" />
          Đổi chế độ
        </Button>
        <Badge variant="outline">
          Đúng: {scoreCount}/{results.length}
        </Badge>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Câu {index + 1} / {items.length}</span>
          <span>
            {current.kind === "MCQ_EN_VI"
              ? "Trắc nghiệm (Anh → Việt)"
              : current.kind === "MCQ_VI_EN"
                ? "Trắc nghiệm (Việt → Anh)"
                : current.kind === "TRUE_FALSE"
                  ? "Đúng / Sai"
                  : current.kind === "DICTATION"
                    ? "Nghe & gõ chính tả (Dictation)"
                    : "Tự luận gõ từ"}
          </span>
        </div>
        <Progress value={Math.round(((index + 1) / items.length) * 100)} />
      </div>

      <Card key={index} className="py-6 animate-panel-enter shadow-sm">
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary">
              {VOCAB_WORD_TYPE_LABELS[current.word.wordType]}
            </Badge>
            <div className="flex items-center gap-1">
              {(current.kind === "MCQ_EN_VI" ||
                current.kind === "TRUE_FALSE" ||
                current.kind === "DICTATION" ||
                Boolean(lastFeedback)) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => speakEnglish(current.word.term)}
                >
                  <Volume2 className="size-4" />
                  Phát âm
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={toggleCurrentStar}
                title="Gắn sao từ khó"
              >
                <Star
                  className={cn(
                    "size-4",
                    starredMap[current.word.id] && "fill-amber-400 text-amber-500"
                  )}
                />
              </Button>
            </div>
          </div>

          <div className="space-y-2 text-center py-2">
            {current.kind === "DICTATION" ? (
              <div className="space-y-3 py-2">
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={() => speakEnglish(current.word.term)}
                  className="gap-2"
                >
                  <Headphones className="size-5 text-primary" />
                  Nghe lại từ vựng
                </Button>
                <div className="text-sm text-muted-foreground">
                  Nghĩa gợi ý: <strong className="text-foreground">{current.word.meaningVi}</strong>
                </div>
              </div>
            ) : (
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {current.prompt}
              </div>
            )}
            {current.kind === "TRUE_FALSE" && (
              <div className="text-lg text-primary font-semibold border-t pt-3 mt-3">
                Nghĩa: &ldquo;{current.tfShownMeaning}&rdquo;
              </div>
            )}
            {(current.kind === "WRITING" || current.kind === "DICTATION") && showHint && (
              <div className="text-xs font-mono text-amber-800 bg-amber-50 border border-amber-200 rounded-md inline-block px-2.5 py-1">
                Gợi ý: {current.word.term.slice(0, Math.min(2, current.word.term.length))}
                {"_".repeat(Math.max(1, current.word.term.length - 2))} ({current.word.term.length} ký tự)
              </div>
            )}
          </div>

          {current.kind === "WRITING" || current.kind === "DICTATION" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitAnswer(typingInput);
              }}
              className="space-y-3"
            >
              <Input
                placeholder="Gõ từ / cụm từ tiếng Anh..."
                value={typingInput}
                onChange={(e) => setTypingInput(e.target.value)}
                disabled={Boolean(lastFeedback)}
                autoFocus
              />
              {!lastFeedback && (
                <div className="flex justify-between">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowHint(true)}
                  >
                    Hiện gợi ý
                  </Button>
                  <Button type="submit" disabled={!typingInput.trim()}>
                    Kiểm tra
                  </Button>
                </div>
              )}
            </form>
          ) : (
            <div
              className={cn(
                "grid gap-2.5",
                current.kind === "TRUE_FALSE" ? "grid-cols-2" : "sm:grid-cols-2"
              )}
            >
              {current.options.map((opt) => {
                const isChosen = lastFeedback?.userAnswer === opt;
                const isRight = lastFeedback?.correctAnswer === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(lastFeedback)}
                    onClick={() => submitAnswer(opt)}
                    className={cn(
                      "rounded-xl border px-4 py-3.5 text-sm font-medium text-left transition-all cursor-pointer",
                      lastFeedback
                        ? isRight
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                          : isChosen
                            ? "border-rose-500 bg-rose-50 text-rose-900"
                            : "opacity-60"
                        : "bg-card hover:border-primary hover:bg-primary/5"
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {lastFeedback && (
            <div
              className={cn(
                "animate-pop-in rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3",
                lastFeedback.isCorrect
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-rose-300 bg-rose-50 text-rose-900"
              )}
            >
              <div className="flex items-start gap-2 text-sm">
                {lastFeedback.isCorrect ? (
                  <CheckCircle2 className="size-5 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <XCircle className="size-5 shrink-0 text-rose-600 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">
                    {lastFeedback.isCorrect ? "Chính xác!" : "Chưa đúng!"}
                  </div>
                  {!lastFeedback.isCorrect && (
                    <div className="text-xs mt-0.5">
                      Đáp án đúng: <strong>{lastFeedback.correctAnswer}</strong>
                    </div>
                  )}
                </div>
              </div>
              <Button size="sm" onClick={handleNext} autoFocus>
                {index >= items.length - 1 ? "Xem tổng kết" : "Câu tiếp"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
