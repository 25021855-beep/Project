"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Heart, RotateCcw, Star, Timer, Trophy, Volume2, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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

// =============================================================================
// GAME 1: GHÉP THẺ (MATCH GAME) — hỗ trợ tối đa 200 từ chia vòng 6 cặp/bảng
// =============================================================================
type MatchTile = {
  tileId: string;
  wordId: string;
  side: "EN" | "VI";
  text: string;
};

const MATCH_ROUND_SIZE = 6;

export function MatchGameMode({
  words,
  onExit,
  onProgressSynced,
}: {
  words: VocabWordClient[];
  onExit: () => void;
  onProgressSynced?: () => void;
}) {
  const [activeWords, setActiveWords] = useState<VocabWordClient[]>(words);
  const rounds = useMemo(() => {
    const list: VocabWordClient[][] = [];
    for (let i = 0; i < activeWords.length; i += MATCH_ROUND_SIZE) {
      list.push(activeWords.slice(i, i + MATCH_ROUND_SIZE));
    }
    return list;
  }, [activeWords]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [tiles, setTiles] = useState<MatchTile[]>(() => buildRoundTiles(rounds[0] ?? []));
  const [selected, setSelected] = useState<MatchTile | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<string[]>([]);
  const [wrongCountByWord, setWrongCountByWord] = useState<Record<string, number>>({});
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [finished, setFinished] = useState(false);

  function buildRoundTiles(roundWords: VocabWordClient[]): MatchTile[] {
    return shuffle(
      roundWords.flatMap((w) => [
        { tileId: `en-${w.id}`, wordId: w.id, side: "EN" as const, text: w.term },
        { tileId: `vi-${w.id}`, wordId: w.id, side: "VI" as const, text: w.meaningVi },
      ])
    );
  }

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [finished]);

  function handleTileClick(tile: MatchTile) {
    if (finished || wrongPair.length > 0 || matchedIds.includes(tile.wordId)) return;
    if (!selected) {
      setSelected(tile);
      return;
    }
    if (selected.tileId === tile.tileId) {
      setSelected(null);
      return;
    }
    if (selected.wordId === tile.wordId && selected.side !== tile.side) {
      const nextMatched = [...matchedIds, tile.wordId];
      setMatchedIds(nextMatched);
      setSelected(null);

      const roundWords = rounds[roundIdx] ?? [];
      if (nextMatched.length >= roundWords.length) {
        if (roundIdx < rounds.length - 1) {
          setTimeout(() => {
            const nextRound = roundIdx + 1;
            setRoundIdx(nextRound);
            setTiles(buildRoundTiles(rounds[nextRound] ?? []));
            setMatchedIds([]);
            setSelected(null);
          }, 420);
        } else {
          setFinished(true);
          fetch("/api/vocab/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              updates: activeWords.map((w) => {
                const wrongDelta = wrongCountByWord[w.id] ?? 0;
                const quality = wrongDelta >= 2 ? 1 : wrongDelta === 1 ? 3 : 4;
                return {
                  wordId: w.id,
                  mastered: wrongDelta === 0,
                  correctDelta: 1,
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
              toast.error("Chưa đồng bộ được kết quả Ghép thẻ lên máy chủ.");
            });
        }
      }
    } else {
      setMistakes((m) => m + 1);
      setWrongCountByWord((prev) => ({
        ...prev,
        [selected.wordId]: (prev[selected.wordId] ?? 0) + 1,
        ...(tile.wordId !== selected.wordId
          ? { [tile.wordId]: (prev[tile.wordId] ?? 0) + 1 }
          : {}),
      }));
      setWrongPair([selected.tileId, tile.tileId]);
      setSelected(null);
      setTimeout(() => setWrongPair([]), 450);
    }
  }

  function handleRestart(overrideWords?: VocabWordClient[]) {
    const nextList = overrideWords ?? activeWords;
    const nextRounds: VocabWordClient[][] = [];
    for (let i = 0; i < nextList.length; i += MATCH_ROUND_SIZE) {
      nextRounds.push(nextList.slice(i, i + MATCH_ROUND_SIZE));
    }
    setActiveWords(nextList);
    setRoundIdx(0);
    setTiles(buildRoundTiles(nextRounds[0] ?? []));
    setMatchedIds([]);
    setSelected(null);
    setWrongPair([]);
    setWrongCountByWord({});
    setMistakes(0);
    setSeconds(0);
    setFinished(false);
  }

  const finalScoreTime = seconds + mistakes * 2;
  const mistakenWords = activeWords.filter((w) => (wrongCountByWord[w.id] ?? 0) > 0);

  if (finished) {
    return (
      <Card className="mx-auto max-w-lg text-center py-8 space-y-4 animate-pop-in shadow-sm">
        <CardHeader>
          <Trophy className="size-12 text-amber-500 mx-auto" />
          <CardTitle className="text-2xl">Hoàn thành Ghép thẻ!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-3xl font-bold text-primary">{finalScoreTime}s</div>
          <p className="text-sm text-muted-foreground">
            Hoàn tất <strong>{activeWords.length}</strong> cặp từ qua {rounds.length} vòng · Thời gian thực: {seconds}s · Ghép sai: {mistakes} lần (+{mistakes * 2}s phạt).
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {mistakenWords.length >= 2 && (
              <Button onClick={() => handleRestart(mistakenWords)}>
                <RotateCcw className="size-4" />
                Chơi lại {mistakenWords.length} từ nhầm
              </Button>
            )}
            <Button variant={mistakenWords.length >= 2 ? "outline" : "default"} onClick={() => handleRestart()}>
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

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft className="size-4" />
          Thoát game
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            Vòng {roundIdx + 1}/{rounds.length}
          </Badge>
          <Badge variant="secondary" className="gap-1 font-mono">
            <Timer className="size-3.5" />
            {seconds}s {mistakes > 0 ? `(+${mistakes * 2}s)` : ""}
          </Badge>
        </div>
      </div>

      <Progress value={Math.round(((roundIdx + matchedIds.length / Math.max(1, rounds[roundIdx]?.length ?? 1)) / Math.max(1, rounds.length)) * 100)} />

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {tiles.map((tile) => {
          const isMatched = matchedIds.includes(tile.wordId);
          const isSelected = selected?.tileId === tile.tileId;
          const isWrong = wrongPair.includes(tile.tileId);

          return (
            <button
              key={tile.tileId}
              type="button"
              disabled={isMatched}
              onClick={() => handleTileClick(tile)}
              className={cn(
                "min-h-[92px] rounded-xl border-2 p-3 text-center text-sm font-medium transition-all duration-200 active:scale-[0.96] cursor-pointer flex items-center justify-center shadow-xs",
                isMatched
                  ? "opacity-20 scale-95 border-emerald-300 bg-emerald-50 pointer-events-none"
                  : isWrong
                    ? "border-rose-500 bg-rose-50 text-rose-800 animate-pulse"
                    : isSelected
                      ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30 scale-[1.02]"
                      : tile.side === "EN"
                        ? "bg-card border-border hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-md"
                        : "bg-indigo-50/40 border-indigo-100 hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-md"
              )}
            >
              <span className="leading-snug break-words">{tile.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// GAME 2: PHẢN XẠ NHANH (SPEED QUIZ / STREAK) — 3 tim, 8s mỗi câu, phím 1-4
// =============================================================================
export function SpeedQuizGameMode({
  words,
  onExit,
  onProgressSynced,
}: {
  words: VocabWordClient[];
  onExit: () => void;
  onProgressSynced?: () => void;
}) {
  const [starredMap, setStarredMap] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    for (const w of words) {
      if (w.isStarred) m[w.id] = true;
    }
    return m;
  });

  const questions = useMemo(() => {
    const meanings = words.map((w) => w.meaningVi);
    return words.map((w) => {
      const distractors = shuffle(
        Array.from(new Set(meanings.filter((m) => m !== w.meaningVi)))
      ).slice(0, 3);
      while (distractors.length < 3) distractors.push(`(khác #${distractors.length + 1})`);
      return {
        word: w,
        options: shuffle([w.meaningVi, ...distractors]),
      };
    });
  }, [words]);

  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(8);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [answered, setAnswered] = useState<Array<{ wordId: string; ok: boolean }>>([]);
  const timeoutLockRef = useRef(false);

  const current = questions[index];

  const finishGame = useCallback(
    (finalAnswered: Array<{ wordId: string; ok: boolean }>) => {
      setFinished(true);
      if (finalAnswered.length === 0) return;
      fetch("/api/vocab/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updates: finalAnswered.map((a) => ({
            wordId: a.wordId,
            mastered: a.ok,
            correctDelta: a.ok ? 1 : 0,
            wrongDelta: a.ok ? 0 : 1,
            quality: a.ok ? 4 : 1,
          })),
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error();
          onProgressSynced?.();
        })
        .catch(() => {
          toast.error("Chưa đồng bộ được kết quả Phản xạ nhanh lên máy chủ.");
        });
    },
    [onProgressSynced]
  );

  const pickOption = useCallback(
    (opt: string | null) => {
      if (finished || !current) return;
      timeoutLockRef.current = false;
      const isCorrect = opt !== null && opt === current.word.meaningVi;
      const nextAnswered = [...answered, { wordId: current.word.id, ok: isCorrect }];
      setAnswered(nextAnswered);

      let nextLives = lives;
      if (isCorrect) {
        const nextStreak = streak + 1;
        const multiplier = Math.min(3, 1 + Math.floor(nextStreak / 4));
        setStreak(nextStreak);
        setScore((s) => s + (10 + timeLeft * 2) * multiplier);
      } else {
        setStreak(0);
        nextLives = lives - 1;
        setLives(nextLives);
      }

      if (nextLives <= 0 || index >= questions.length - 1) {
        finishGame(nextAnswered);
      } else {
        setIndex((i) => i + 1);
        setTimeLeft(8);
      }
    },
    [answered, current, finishGame, finished, index, lives, questions.length, streak, timeLeft]
  );

  // Tách riêng tick và xử lý hết giờ để tránh gọi side-effect trong state updater (React Strict Mode)
  useEffect(() => {
    if (finished || !current) return;
    if (timeLeft <= 0) {
      if (timeoutLockRef.current) return;
      timeoutLockRef.current = true;
      const timerId = setTimeout(() => pickOption(null), 0);
      return () => clearTimeout(timerId);
    }

    const tick = setTimeout(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(tick);
  }, [current, finished, pickOption, timeLeft]);

  useEffect(() => {
    if (finished || !current) return;
    function onKey(e: KeyboardEvent) {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const opt = current.options[Number(e.key) - 1];
        if (opt) pickOption(opt);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, finished, pickOption]);

  if (finished) {
    const correctCnt = answered.filter((a) => a.ok).length;
    return (
      <Card className="mx-auto max-w-lg text-center py-8 space-y-4 animate-pop-in shadow-sm">
        <CardHeader>
          <Zap className="size-12 text-amber-500 mx-auto" />
          <CardTitle className="text-2xl">
            {lives <= 0 ? "Hết mạng rồi!" : "Xuất sắc hoàn thành!"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-4xl font-bold text-primary">{score} điểm</div>
          <p className="text-sm text-muted-foreground">
            Trả lời đúng <strong>{correctCnt}/{answered.length}</strong> câu.
          </p>
          <div className="flex justify-center gap-2">
            <Button
              onClick={() => {
                setIndex(0);
                setTimeLeft(8);
                setLives(3);
                setScore(0);
                setStreak(0);
                setAnswered([]);
                setFinished(false);
              }}
            >
              <RotateCcw className="size-4" />
              Chơi lại
            </Button>
            <Button variant="outline" onClick={onExit}>
              Quay lại
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!current) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft className="size-4" />
          Thoát game
        </Button>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={cn(
                  "size-5",
                  i < lives ? "fill-rose-500 text-rose-500" : "text-slate-300"
                )}
              />
            ))}
          </div>
          <Badge variant="default" className="font-mono">
            {score} điểm
          </Badge>
          {streak >= 2 && (
            <Badge variant="warning">Combo ×{Math.min(3, 1 + Math.floor(streak / 4))} ({streak})</Badge>
          )}
        </div>
      </div>

      <Progress value={(timeLeft / 8) * 100} />

      <Card key={index} className="py-6 animate-panel-enter shadow-sm">
        <CardContent className="space-y-5">
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2">
              <span className="text-xs text-muted-foreground">
                Câu {index + 1}/{questions.length} · Còn <strong>{timeLeft}s</strong>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={() => speakEnglish(current.word.term)}
                title="Nghe phát âm"
              >
                <Volume2 className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={async () => {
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
                    toast.success(next ? "Đã gắn sao từ này." : "Đã bỏ sao.");
                  } catch {
                    setStarredMap((prev) => ({ ...prev, [id]: !next }));
                    toast.error("Không thể cập nhật dấu sao.");
                  }
                }}
                title="Gắn sao từ khó"
              >
                <Star className={cn("size-4", starredMap[current.word.id] && "fill-amber-400 text-amber-500")} />
              </Button>
            </div>
            <div className="text-3xl font-bold text-slate-900 py-2">
              {current.word.term}
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {current.options.map((opt, i) => (
              <button
                key={opt}
                type="button"
                onClick={() => pickOption(opt)}
                className="rounded-xl border-2 bg-card px-4 py-3.5 text-left text-sm font-medium hover:border-primary hover:bg-primary/5 transition-all cursor-pointer flex items-center gap-2.5"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold">
                  {i + 1}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
