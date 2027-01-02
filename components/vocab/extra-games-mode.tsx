"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Delete,
  Heart,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { VOCAB_WORD_TYPE_LABELS } from "@/lib/vocab";
import { speakEnglish, type VocabWordClient } from "@/components/vocab/flashcard-mode";
import { cn } from "@/lib/utils";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function syncGameProgress(
  words: VocabWordClient[],
  wrongMap: Record<string, number>,
  onProgressSynced?: () => void
) {
  if (words.length === 0) return;
  fetch("/api/vocab/progress", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      updates: words.map((w) => {
        const wrongDelta = wrongMap[w.id] ?? 0;
        const quality = wrongDelta >= 2 ? 1 : wrongDelta === 1 ? 3 : 4;
        return {
          wordId: w.id,
          mastered: wrongDelta === 0,
          correctDelta: wrongDelta === 0 ? 1 : 0,
          wrongDelta,
          quality,
        };
      }),
    }),
  })
    .then((res) => {
      if (!res.ok) throw new Error();
      onProgressSynced?.();
    })
    .catch(() => {
      toast.error("Chưa đồng bộ được kết quả trò chơi lên máy chủ.");
    });
}

// =============================================================================
// GAME 3: ĐIỀN CHỮ (FILL IN THE MISSING LETTERS)
// =============================================================================
type FillSlot = {
  char: string;
  isBlank: boolean;
  index: number;
};

type LetterTile = {
  id: string;
  char: string;
  used: boolean;
};

function buildFillChallenge(term: string): {
  slots: FillSlot[];
  blankIndices: number[];
  bank: LetterTile[];
} {
  const chars = Array.from(term);
  const letterPositions: number[] = [];
  chars.forEach((ch, idx) => {
    if (/[a-zA-Z]/.test(ch)) {
      letterPositions.push(idx);
    }
  });

  // Chọn 45% - 55% chữ cái để ẩn (tối thiểu 1, tối đa 8 chữ để chơi nhanh & vui)
  const targetBlanks = Math.max(
    1,
    Math.min(8, Math.round(letterPositions.length * 0.5))
  );

  // Ưu tiên giữ chữ cái đầu tiên để dễ đoán ngữ cảnh hơn (nếu từ >= 4 chữ)
  const candidatePositions =
    letterPositions.length >= 4 ? letterPositions.slice(1) : letterPositions;
  const blankSet = new Set(
    shuffle(candidatePositions).slice(0, Math.min(targetBlanks, candidatePositions.length))
  );

  const slots: FillSlot[] = chars.map((ch, idx) => ({
    char: ch,
    isBlank: blankSet.has(idx),
    index: idx,
  }));

  const blankIndices = Array.from(blankSet).sort((a, b) => a - b);

  // Tạo bộ chữ cái gợi ý gồm các chữ đúng + vài chữ cái nhiễu
  const answerLetters = blankIndices.map((i) => chars[i].toLowerCase());
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const decoyCount = Math.min(4, Math.max(2, Math.floor(answerLetters.length * 0.6)));
  const decoys: string[] = [];
  for (let i = 0; i < decoyCount; i++) {
    decoys.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
  }

  const bank = shuffle([...answerLetters, ...decoys]).map((ch, idx) => ({
    id: `tile-${idx}-${ch}`,
    char: ch,
    used: false,
  }));

  return { slots, blankIndices, bank };
}

function maskWordInExample(example: string, term: string): string {
  if (!example || !term) return example;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${escaped}\\b`, "gi");
  return example.replace(re, "______");
}

export function FillLettersGameMode({
  words,
  onExit,
  onProgressSynced,
}: {
  words: VocabWordClient[];
  onExit: () => void;
  onProgressSynced?: () => void;
}) {
  const [activeWords, setActiveWords] = useState<VocabWordClient[]>(words);
  const [index, setIndex] = useState(0);
  const [challenge, setChallenge] = useState(() =>
    buildFillChallenge(words[0]?.term ?? "")
  );
  const [filled, setFilled] = useState<Record<number, { char: string; tileId?: string }>>({});
  const [feedback, setFeedback] = useState<"NONE" | "CORRECT" | "WRONG">("NONE");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wrongMap, setWrongMap] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);

  const current = activeWords[index];

  const loadWordAt = useCallback((list: VocabWordClient[], nextIdx: number) => {
    setIndex(nextIdx);
    setChallenge(buildFillChallenge(list[nextIdx]?.term ?? ""));
    setFilled({});
    setFeedback("NONE");
  }, []);

  const checkSolution = useCallback(
    (nextFilled: Record<number, { char: string; tileId?: string }>) => {
      if (!current) return;
      const allFilled = challenge.blankIndices.every(
        (pos) => Boolean(nextFilled[pos]?.char)
      );
      if (!allFilled) return;

      const isRight = challenge.blankIndices.every(
        (pos) =>
          (nextFilled[pos]?.char ?? "").toLowerCase() ===
          (challenge.slots[pos]?.char ?? "").toLowerCase()
      );

      if (isRight) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setScore((s) => s + 100 + Math.min(100, nextStreak * 15));
        setFeedback("CORRECT");
        speakEnglish(current.term);
      } else {
        setStreak(0);
        setWrongMap((prev) => ({
          ...prev,
          [current.id]: (prev[current.id] ?? 0) + 1,
        }));
        setFeedback("WRONG");
      }
    },
    [challenge, current, streak]
  );

  const handlePickLetter = useCallback(
    (char: string, tileId?: string) => {
      if (feedback !== "NONE" || !current) return;
      const emptyPos = challenge.blankIndices.find((pos) => !filled[pos]?.char);
      if (emptyPos === undefined) return;

      const nextFilled = { ...filled, [emptyPos]: { char: char.toLowerCase(), tileId } };
      setFilled(nextFilled);
      if (tileId) {
        setChallenge((prev) => ({
          ...prev,
          bank: prev.bank.map((t) => (t.id === tileId ? { ...t, used: true } : t)),
        }));
      }
      checkSolution(nextFilled);
    },
    [challenge.blankIndices, checkSolution, current, feedback, filled]
  );

  const handleBackspace = useCallback(() => {
    if (feedback !== "NONE") return;
    const filledPositions = challenge.blankIndices.filter((pos) => Boolean(filled[pos]?.char));
    if (filledPositions.length === 0) return;
    const lastPos = filledPositions[filledPositions.length - 1];
    const removed = filled[lastPos];
    const nextFilled = { ...filled };
    delete nextFilled[lastPos];
    setFilled(nextFilled);
    if (removed?.tileId) {
      setChallenge((prev) => ({
        ...prev,
        bank: prev.bank.map((t) => (t.id === removed.tileId ? { ...t, used: false } : t)),
      }));
    }
  }, [challenge.blankIndices, feedback, filled]);

  const handleHint = useCallback(() => {
    if (feedback !== "NONE" || !current) return;
    const emptyPos = challenge.blankIndices.find((pos) => !filled[pos]?.char);
    if (emptyPos === undefined) return;
    const correctChar = challenge.slots[emptyPos]?.char.toLowerCase() ?? "";
    const matchingTile = challenge.bank.find(
      (t) => !t.used && t.char.toLowerCase() === correctChar
    );
    const nextFilled = {
      ...filled,
      [emptyPos]: { char: correctChar, tileId: matchingTile?.id },
    };
    setFilled(nextFilled);
    if (matchingTile) {
      setChallenge((prev) => ({
        ...prev,
        bank: prev.bank.map((t) => (t.id === matchingTile.id ? { ...t, used: true } : t)),
      }));
    }
    setWrongMap((prev) => ({
      ...prev,
      [current.id]: prev[current.id] ?? 1,
    }));
    checkSolution(nextFilled);
  }, [challenge, checkSolution, current, feedback, filled]);

  const handleClearWrongAndRetry = useCallback(() => {
    setFilled({});
    setFeedback("NONE");
    setChallenge((prev) => ({
      ...prev,
      bank: prev.bank.map((t) => ({ ...t, used: false })),
    }));
  }, []);

  const handleNext = useCallback(() => {
    if (index >= activeWords.length - 1) {
      setFinished(true);
      syncGameProgress(activeWords, wrongMap, onProgressSynced);
    } else {
      loadWordAt(activeWords, index + 1);
    }
  }, [activeWords, index, loadWordAt, onProgressSynced, wrongMap]);

  // Hỗ trợ gõ trực tiếp bàn phím
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (finished) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (feedback !== "NONE") {
        if (e.key === "Enter") {
          e.preventDefault();
          if (feedback === "WRONG") {
            handleClearWrongAndRetry();
          } else {
            handleNext();
          }
        }
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const lower = e.key.toLowerCase();
        const availableTile = challenge.bank.find(
          (t) => !t.used && t.char.toLowerCase() === lower
        );
        handlePickLetter(lower, availableTile?.id);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    challenge.bank,
    feedback,
    finished,
    handleBackspace,
    handleClearWrongAndRetry,
    handleNext,
    handlePickLetter,
  ]);

  function restartWith(list: VocabWordClient[]) {
    setActiveWords(list);
    setScore(0);
    setStreak(0);
    setWrongMap({});
    setFinished(false);
    loadWordAt(list, 0);
  }

  const mistakenWords = activeWords.filter((w) => (wrongMap[w.id] ?? 0) > 0);

  if (finished) {
    return (
      <Card className="mx-auto max-w-lg text-center py-8 animate-pop-in">
        <CardHeader className="items-center space-y-2">
          <Trophy className="size-12 text-amber-500" />
          <CardTitle className="text-2xl">Hoàn thành Điền chữ!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-4xl font-bold text-primary">{score} điểm</div>
          <p className="text-sm text-muted-foreground">
            Đã hoàn tất <strong>{activeWords.length}</strong> từ · Đúng chuẩn ngay lần đầu:{" "}
            <strong>{activeWords.length - mistakenWords.length}/{activeWords.length}</strong>.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {mistakenWords.length > 0 && (
              <Button onClick={() => restartWith(mistakenWords)}>
                <RotateCcw className="size-4" />
                Luyện lại {mistakenWords.length} từ cần ôn
              </Button>
            )}
            <Button
              variant={mistakenWords.length > 0 ? "outline" : "default"}
              onClick={() => restartWith(activeWords)}
            >
              <RotateCcw className="size-4" />
              Chơi lại toàn bộ
            </Button>
            <Button variant="ghost" onClick={onExit}>
              Quay lại
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!current) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft className="size-4" />
          Thoát game
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            Từ {index + 1}/{activeWords.length}
          </Badge>
          {streak >= 2 && <Badge variant="warning">Combo {streak} 🔥</Badge>}
          <Badge variant="default" className="font-mono">
            {score} điểm
          </Badge>
        </div>
      </div>

      <Progress value={Math.round(((index + 1) / activeWords.length) * 100)} />

      <Card key={current.id} className="animate-panel-enter py-6 shadow-sm">
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary">
              {VOCAB_WORD_TYPE_LABELS[current.wordType]}
            </Badge>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => speakEnglish(current.term)}
              >
                <Volume2 className="size-4" />
                Nghe mẫu
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleHint}
                disabled={feedback !== "NONE"}
              >
                <HelpCircle className="size-4" />
                Gợi ý
              </Button>
            </div>
          </div>

          {/* Nghĩa tiếng Việt */}
          <div className="text-center space-y-2">
            <div className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
              Điền các chữ cái bị ẩn để tạo từ đúng
            </div>
            <div className="text-xl sm:text-2xl font-bold text-primary">
              {current.meaningVi}
            </div>
            {current.phonetic && (
              <div className="text-xs font-mono text-muted-foreground">{current.phonetic}</div>
            )}
            {current.exampleEn && (
              <p className="text-xs sm:text-sm text-muted-foreground italic max-w-xl mx-auto">
                &ldquo;{maskWordInExample(current.exampleEn, current.term)}&rdquo;
              </p>
            )}
          </div>

          {/* Các ô chữ */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 py-2">
            {challenge.slots.map((slot) => {
              if (slot.char === " ") {
                return <div key={slot.index} className="w-4 sm:w-6" />;
              }
              if (!slot.isBlank) {
                return (
                  <span
                    key={slot.index}
                    className="flex h-11 min-w-8 sm:h-12 sm:min-w-9 items-center justify-center rounded-lg border bg-muted/60 px-2 text-lg sm:text-xl font-bold text-slate-800"
                  >
                    {slot.char}
                  </span>
                );
              }
              const entered = filled[slot.index]?.char ?? "";
              return (
                <span
                  key={slot.index}
                  className={cn(
                    "flex h-11 min-w-8 sm:h-12 sm:min-w-9 items-center justify-center rounded-lg border-2 px-2 text-lg sm:text-xl font-bold transition-all duration-200",
                    feedback === "CORRECT"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 scale-105"
                      : feedback === "WRONG"
                        ? "border-rose-500 bg-rose-50 text-rose-700 animate-pulse"
                        : entered
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-dashed border-primary/45 bg-white text-muted-foreground"
                  )}
                >
                  {entered || "_"}
                </span>
              );
            })}
          </div>

          {/* Ngân hàng chữ cái bấm chọn */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {challenge.bank.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  disabled={tile.used || feedback !== "NONE"}
                  onClick={() => handlePickLetter(tile.char, tile.id)}
                  className={cn(
                    "size-10 sm:size-11 rounded-xl border-2 text-base font-bold uppercase shadow-xs transition-all duration-150 cursor-pointer",
                    tile.used
                      ? "opacity-25 scale-90 bg-muted border-border pointer-events-none"
                      : "bg-card border-border hover:border-primary hover:bg-primary/5 hover:-translate-y-0.5 active:scale-95"
                  )}
                >
                  {tile.char}
                </button>
              ))}
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-10 sm:size-11 rounded-xl"
                onClick={handleBackspace}
                disabled={feedback !== "NONE"}
                title="Xóa chữ vừa nhập"
              >
                <Delete className="size-4" />
              </Button>
            </div>
            <p className="text-center text-[11px] text-muted-foreground">
              Chạm chữ cái ở trên hoặc gõ trực tiếp trên bàn phím (Backspace để xóa)
            </p>
          </div>

          {/* Phản hồi */}
          {feedback !== "NONE" && (
            <div
              className={cn(
                "animate-pop-in rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3",
                feedback === "CORRECT"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-rose-300 bg-rose-50 text-rose-900"
              )}
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                {feedback === "CORRECT" ? (
                  <>
                    <CheckCircle2 className="size-5 text-emerald-600" />
                    Chính xác! Từ đúng là <strong>{current.term}</strong>
                  </>
                ) : (
                  <>
                    <XCircle className="size-5 text-rose-600" />
                    Chưa khớp! Bạn thử xếp lại hoặc bấm bỏ qua để xem đáp án nhé.
                  </>
                )}
              </div>
              <div className="flex gap-2">
                {feedback === "WRONG" ? (
                  <>
                    <Button size="sm" variant="outline" onClick={handleClearWrongAndRetry}>
                      Thử lại
                    </Button>
                    <Button size="sm" onClick={handleNext}>
                      Bỏ qua ({current.term})
                    </Button>
                  </>
                ) : (
                  <Button size="sm" onClick={handleNext}>
                    {index >= activeWords.length - 1 ? "Xem kết quả" : "Từ tiếp theo"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// =============================================================================
// GAME 4: BẮT GÀ (CATCH THE CHICKEN ARCADE)
// =============================================================================
type ChickenOption = {
  id: string;
  meaning: string;
  isCorrect: boolean;
  topPct: number;
  leftPct: number;
  facingLeft: boolean;
};

const ROUND_TIME_SEC = 10;

function generateChickenPositions(count: number): Array<{ top: number; left: number; facingLeft: boolean }> {
  // Chia thành 4 vùng trong sân cỏ để gà chạy nhảy tự nhiên mà KHÔNG đè lên nhau
  const slots = [
    { topMin: 8, topMax: 22, leftMin: 4, leftMax: 22 },
    { topMin: 8, topMax: 22, leftMin: 52, leftMax: 68 },
    { topMin: 54, topMax: 66, leftMin: 6, leftMax: 24 },
    { topMin: 54, topMax: 66, leftMin: 50, leftMax: 66 },
  ];
  return shuffle(slots)
    .slice(0, count)
    .map((s) => ({
      top: Math.round(s.topMin + Math.random() * (s.topMax - s.topMin)),
      left: Math.round(s.leftMin + Math.random() * (s.leftMax - s.leftMin)),
      facingLeft: Math.random() >= 0.5,
    }));
}

function buildChickenRound(
  targetWord: VocabWordClient,
  allWords: VocabWordClient[]
): ChickenOption[] {
  const meanings = allWords.map((w) => w.meaningVi);
  const distractors = shuffle(
    Array.from(new Set(meanings.filter((m) => m !== targetWord.meaningVi)))
  ).slice(0, 3);
  while (distractors.length < 3) {
    distractors.push(`(đáp án khác #${distractors.length + 1})`);
  }
  const rawOptions = shuffle([
    { meaning: targetWord.meaningVi, isCorrect: true },
    ...distractors.map((m) => ({ meaning: m, isCorrect: false })),
  ]);
  const positions = generateChickenPositions(rawOptions.length);
  return rawOptions.map((opt, idx) => ({
    id: `${targetWord.id}-c-${idx}`,
    meaning: opt.meaning,
    isCorrect: opt.isCorrect,
    topPct: positions[idx]?.top ?? 20,
    leftPct: positions[idx]?.left ?? 15,
    facingLeft: positions[idx]?.facingLeft ?? false,
  }));
}

export function CatchChickenGameMode({
  words,
  onExit,
  onProgressSynced,
}: {
  words: VocabWordClient[];
  onExit: () => void;
  onProgressSynced?: () => void;
}) {
  const [activeWords, setActiveWords] = useState<VocabWordClient[]>(words);
  const [index, setIndex] = useState(0);
  const [chickens, setChickens] = useState<ChickenOption[]>(() =>
    words[0] ? buildChickenRound(words[0], words) : []
  );
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME_SEC);
  const [lockedId, setLockedId] = useState<string | null>(null);
  const [roundResult, setRoundResult] = useState<"NONE" | "HIT" | "MISS">("NONE");
  const [wrongMap, setWrongMap] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);

  const advancingRef = useRef(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = activeWords[index];

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTransitionTimer, [clearTransitionTimer]);

  const advanceOrFinish = useCallback(
    (nextLives: number, nextWrongMap: Record<string, number>) => {
      advancingRef.current = false;
      transitionTimerRef.current = null;
      setLockedId(null);
      setRoundResult("NONE");

      if (nextLives <= 0 || index >= activeWords.length - 1) {
        setFinished(true);
        syncGameProgress(activeWords, nextWrongMap, onProgressSynced);
      } else {
        const nextIdx = index + 1;
        setIndex(nextIdx);
        setChickens(buildChickenRound(activeWords[nextIdx], words));
        setTimeLeft(ROUND_TIME_SEC);
      }
    },
    [activeWords, index, onProgressSynced, words]
  );

  // Cho các chú gà chạy nhảy nhẹ trong sân cỏ mỗi 1.8 giây
  useEffect(() => {
    if (finished || roundResult !== "NONE") return;
    const moveTimer = setInterval(() => {
      const nextPos = generateChickenPositions(4);
      setChickens((prev) =>
        prev.map((c, idx) => ({
          ...c,
          topPct: nextPos[idx]?.top ?? c.topPct,
          leftPct: nextPos[idx]?.left ?? c.leftPct,
          facingLeft: nextPos[idx]?.facingLeft ?? c.facingLeft,
        }))
      );
    }, 1800);
    return () => clearInterval(moveTimer);
  }, [finished, roundResult]);

  // Đồng hồ đếm ngược 10 giây mỗi lượt bắt gà (tách riêng tránh side-effect trong updater)
  useEffect(() => {
    if (finished || roundResult !== "NONE" || !current) return;
    if (timeLeft <= 0) {
      if (advancingRef.current) return;
      advancingRef.current = true;
      const timerId = setTimeout(() => {
        const nextLives = lives - 1;
        const nextWrong = {
          ...wrongMap,
          [current.id]: (wrongMap[current.id] ?? 0) + 1,
        };
        setLives(nextLives);
        setStreak(0);
        setWrongMap(nextWrong);
        setRoundResult("MISS");
        clearTransitionTimer();
        transitionTimerRef.current = setTimeout(
          () => advanceOrFinish(nextLives, nextWrong),
          900
        );
      }, 0);
      return () => clearTimeout(timerId);
    }

    const tick = setTimeout(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearTimeout(tick);
  }, [
    advanceOrFinish,
    clearTransitionTimer,
    current,
    finished,
    lives,
    roundResult,
    timeLeft,
    wrongMap,
  ]);

  function catchChicken(chicken: ChickenOption) {
    if (finished || roundResult !== "NONE" || advancingRef.current || !current) return;
    advancingRef.current = true;
    setLockedId(chicken.id);
    clearTransitionTimer();

    if (chicken.isCorrect) {
      const nextStreak = streak + 1;
      const bonus = Math.min(3, 1 + Math.floor(nextStreak / 3));
      setStreak(nextStreak);
      setCaughtCount((c) => c + 1);
      setScore((s) => s + 100 * bonus + timeLeft * 10);
      setRoundResult("HIT");
      speakEnglish(current.term);
      transitionTimerRef.current = setTimeout(
        () => advanceOrFinish(lives, wrongMap),
        650
      );
    } else {
      const nextLives = lives - 1;
      const nextWrong = {
        ...wrongMap,
        [current.id]: (wrongMap[current.id] ?? 0) + 1,
      };
      setLives(nextLives);
      setStreak(0);
      setWrongMap(nextWrong);
      setRoundResult("MISS");
      transitionTimerRef.current = setTimeout(
        () => advanceOrFinish(nextLives, nextWrong),
        900
      );
    }
  }

  function restartWith(list: VocabWordClient[]) {
    clearTransitionTimer();
    advancingRef.current = false;
    setActiveWords(list);
    setIndex(0);
    setChickens(list[0] ? buildChickenRound(list[0], words) : []);
    setLives(3);
    setScore(0);
    setStreak(0);
    setCaughtCount(0);
    setTimeLeft(ROUND_TIME_SEC);
    setLockedId(null);
    setRoundResult("NONE");
    setWrongMap({});
    setFinished(false);
  }

  const mistakenWords = activeWords.filter((w) => (wrongMap[w.id] ?? 0) > 0);

  if (finished) {
    return (
      <Card className="mx-auto max-w-lg text-center py-8 animate-pop-in">
        <CardHeader className="items-center space-y-2">
          <div className="text-5xl">🐔</div>
          <CardTitle className="text-2xl">
            {lives > 0 ? "Bắt gà xuất sắc!" : "Hết tim mất rồi!"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-4xl font-bold text-primary">{score} điểm</div>
          <p className="text-sm text-muted-foreground">
            Bạn đã bắt trúng <strong>{caughtCount}/{activeWords.length}</strong> chú gà mang nghĩa đúng!
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {mistakenWords.length > 0 && (
              <Button onClick={() => restartWith(mistakenWords)}>
                <RotateCcw className="size-4" />
                Bắt lại {mistakenWords.length} từ trượt
              </Button>
            )}
            <Button
              variant={mistakenWords.length > 0 ? "outline" : "default"}
              onClick={() => restartWith(activeWords)}
            >
              <RotateCcw className="size-4" />
              Chơi lại toàn bộ
            </Button>
            <Button variant="ghost" onClick={onExit}>
              Quay lại
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!current) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft className="size-4" />
          Thoát game
        </Button>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1" aria-label={`Còn ${lives} tim`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={cn(
                  "size-5 transition-transform",
                  i < lives ? "fill-rose-500 text-rose-500 scale-100" : "text-slate-300 scale-90"
                )}
              />
            ))}
          </div>
          {streak >= 2 && (
            <Badge variant="warning">
              Combo ×{Math.min(3, 1 + Math.floor(streak / 3))} ({streak})
            </Badge>
          )}
          <Badge variant="default" className="font-mono">
            {score} điểm
          </Badge>
        </div>
      </div>

      {/* Bảng mục tiêu từ cần bắt */}
      <Card className="py-4 border-primary/25 bg-card">
        <CardContent className="px-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">
                {VOCAB_WORD_TYPE_LABELS[current.wordType]}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Chú gà {index + 1}/{activeWords.length} · Còn <strong>{timeLeft}s</strong>
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => speakEnglish(current.term)}
            >
              <Volume2 className="size-4" />
              Phát âm
            </Button>
          </div>
          <div className="text-center">
            <div className="text-2xl sm:text-3xl font-bold text-slate-900">
              {current.term}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Bấm nhanh vào chú gà đang mang nghĩa tiếng Việt đúng!
            </div>
          </div>
          <Progress value={(timeLeft / ROUND_TIME_SEC) * 100} />
        </CardContent>
      </Card>

      {/* Sân cỏ Bắt gà */}
      <div className="relative h-[380px] sm:h-[410px] w-full overflow-hidden rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-sky-50 via-emerald-50 to-emerald-100/90 shadow-inner select-none">
        {/* Trang trí sân cỏ */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-emerald-200/70 to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-4 text-2xl opacity-60"
        >
          ☁️
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-8 text-3xl opacity-50"
        >
          🌾
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-6 text-xl opacity-60"
        >
          🌼
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-10 text-xl opacity-60"
        >
          🍀
        </span>

        {/* Các chú gà chạy nhảy */}
        {chickens.map((chicken) => {
          const isPicked = lockedId === chicken.id;
          const revealRight = roundResult !== "NONE" && chicken.isCorrect;
          const revealWrong = roundResult === "MISS" && isPicked && !chicken.isCorrect;

          return (
            <button
              key={chicken.id}
              type="button"
              onClick={() => catchChicken(chicken)}
              style={{
                top: `${chicken.topPct}%`,
                left: `${chicken.leftPct}%`,
              }}
              className={cn(
                "absolute w-[42%] max-w-[230px] sm:w-[210px] flex flex-col items-center gap-1 rounded-2xl border-2 p-2.5 shadow-md transition-all duration-700 ease-in-out cursor-pointer active:scale-90",
                revealRight
                  ? "border-emerald-500 bg-emerald-50 scale-105 ring-4 ring-emerald-300/60 z-20"
                  : revealWrong
                    ? "border-rose-500 bg-rose-50 scale-95 z-10"
                    : "border-white bg-white/95 hover:border-amber-400 hover:shadow-lg z-10"
              )}
            >
              <span
                className={cn(
                  "text-3xl sm:text-4xl leading-none inline-block",
                  roundResult === "NONE" && "animate-chicken-bob",
                  chicken.facingLeft && "-scale-x-100"
                )}
              >
                {revealRight ? "🎉" : revealWrong ? "💨" : "🐔"}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-800 leading-snug text-center line-clamp-2">
                {chicken.meaning}
              </span>
            </button>
          );
        })}

        {/* Banner kết quả từng lượt */}
        {roundResult !== "NONE" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center z-30">
            <div
              className={cn(
                "animate-pop-in inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold shadow-lg",
                roundResult === "HIT"
                  ? "bg-emerald-600 text-white"
                  : "bg-rose-600 text-white"
              )}
            >
              {roundResult === "HIT" ? (
                <>
                  <Sparkles className="size-4" />
                  Bắt trúng rồi!
                </>
              ) : (
                <>
                  <XCircle className="size-4" />
                  Trượt mất rồi! Đáp án: {current.meaningVi}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
