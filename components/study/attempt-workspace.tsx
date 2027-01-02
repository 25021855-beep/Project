"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid2x2,
  Loader2,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StickyAudioPlayer } from "@/components/study/sticky-audio-player";
import { useAttemptStore, type AnswerEntry } from "@/stores/attempt-store";
import { PART_INFO, isListeningPart } from "@/lib/toeic";
import { cn, formatTimeVN, formatTimer } from "@/lib/utils";

export type AttemptQuestionClient = {
  questionNumber: number;
  id: string;
  part: number;
  groupId: string | null;
  groupTitle: string | null;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string | null;
  audioUrl: string | null;
  imageUrl: string | null;
  passage: string | null;
  passage2: string | null;
  passage3: string | null;
};

type Unit = {
  unitKey: string;
  part: number;
  groupId: string | null;
  groupTitle: string | null;
  audioUrl: string | null;
  imageUrl: string | null;
  passage: string | null;
  passage2: string | null;
  passage3: string | null;
  questions: AttemptQuestionClient[];
  firstNumber: number;
  lastNumber: number;
};

type AttemptMeta = {
  id: string;
  examTitle: string;
  mode: "EXAM" | "PRACTICE";
  expiresAt: string;
  lastSavedAt: string | null;
  serverNow: string;
  totalQuestions: number;
};

export function AttemptWorkspace({
  attempt,
  questions,
  initialAnswers,
}: {
  attempt: AttemptMeta;
  questions: AttemptQuestionClient[];
  initialAnswers: Record<string, AnswerEntry>;
}) {
  const router = useRouter();
  const hydrate = useAttemptStore((s) => s.hydrate);
  const answers = useAttemptStore((s) => s.answers);
  const dirtyQuestionIds = useAttemptStore((s) => s.dirtyQuestionIds);
  const currentNumber = useAttemptStore((s) => s.currentNumber);
  const isSaving = useAttemptStore((s) => s.isSaving);
  const lastSavedAt = useAttemptStore((s) => s.lastSavedAt);
  const saveError = useAttemptStore((s) => s.saveError);
  const setAnswer = useAttemptStore((s) => s.setAnswer);
  const toggleFlag = useAttemptStore((s) => s.toggleFlag);
  const setCurrentNumber = useAttemptStore((s) => s.setCurrentNumber);
  const markSaving = useAttemptStore((s) => s.markSaving);
  const markSaved = useAttemptStore((s) => s.markSaved);
  const setSaveError = useAttemptStore((s) => s.setSaveError);

  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const autoSubmittedRef = useRef(false);
  const submittingRef = useRef(false);
  const backupKey = `toeic-draft-${attempt.id}`;

  // Đồng bộ đồng hồ theo giờ server
  const [serverOffsetMs] = useState(
    () => new Date(attempt.serverNow).getTime() - Date.now()
  );
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(
      0,
      Math.floor(
        (new Date(attempt.expiresAt).getTime() -
          new Date(attempt.serverNow).getTime()) /
          1000
      )
    )
  );

  useEffect(() => {
    let merged = { ...initialAnswers };
    const recoveredDirty: Record<string, boolean> = {};
    try {
      const raw = window.localStorage.getItem(backupKey);
      if (raw) {
        const draft = JSON.parse(raw) as Record<string, AnswerEntry>;
        if (draft && typeof draft === "object") {
          merged = { ...merged, ...draft };
          for (const key of Object.keys(draft)) {
            recoveredDirty[key] = true;
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    hydrate({
      attemptId: attempt.id,
      initialAnswers: merged,
      lastSavedAt: attempt.lastSavedAt,
      dirtyQuestionIds: recoveredDirty,
    });
  }, [attempt.id, attempt.lastSavedAt, backupKey, hydrate, initialAnswers]);

  // Gom nhóm hiển thị: giữ nguyên nhóm Part 3, 4, 6, 7; gom Part 5 thành 5 câu/trang cho mượt
  const units = useMemo<Unit[]>(() => {
    const result: Unit[] = [];
    for (const q of questions) {
      const prev = result[result.length - 1];
      if (q.groupId && prev && prev.groupId === q.groupId) {
        prev.questions.push(q);
        prev.lastNumber = q.questionNumber;
      } else if (
        !q.groupId &&
        q.part === 5 &&
        prev &&
        !prev.groupId &&
        prev.part === 5 &&
        prev.questions.length < 5
      ) {
        prev.questions.push(q);
        prev.lastNumber = q.questionNumber;
      } else {
        result.push({
          unitKey: q.groupId ? `g-${q.groupId}` : `p${q.part}-${q.questionNumber}`,
          part: q.part,
          groupId: q.groupId,
          groupTitle: q.groupTitle,
          audioUrl: q.audioUrl,
          imageUrl: q.imageUrl,
          passage: q.passage,
          passage2: q.passage2,
          passage3: q.passage3,
          questions: [q],
          firstNumber: q.questionNumber,
          lastNumber: q.questionNumber,
        });
      }
    }
    return result;
  }, [questions]);

  const currentUnitIndex = useMemo(() => {
    const idx = units.findIndex(
      (u) => currentNumber >= u.firstNumber && currentNumber <= u.lastNumber
    );
    return idx >= 0 ? idx : 0;
  }, [units, currentNumber]);

  const currentUnit = units[currentUnitIndex];

  const flushSave = useCallback(async () => {
    const state = useAttemptStore.getState();
    const ids = Object.keys(state.dirtyQuestionIds);
    if (ids.length === 0) return;

    const payload = ids.map((qId) => ({
      questionId: qId,
      selectedOption: state.answers[qId]?.selectedOption ?? null,
      isFlagged: state.answers[qId]?.isFlagged ?? false,
    }));

    markSaving(true);
    try {
      const res = await fetch(`/api/attempts/${attempt.id}/answers`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.expired && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          toast.warning("Đã hết giờ! Hệ thống đang tự động nộp bài...");
          const submitRes = await fetch(`/api/attempts/${attempt.id}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ answers: payload }),
          });
          if (submitRes.ok) {
            router.push(`/attempts/${attempt.id}/result`);
            router.refresh();
          } else {
            autoSubmittedRef.current = false;
            setSaveError("Hết giờ nhưng chưa nộp được bài, vui lòng nhấn Nộp bài.");
          }
          return;
        }
        setSaveError(json.error || "Lưu tạm thất bại");
        return;
      }
      markSaved(json.savedQuestionIds ?? ids, json.savedAt);
      try {
        const remaining = Object.keys(useAttemptStore.getState().dirtyQuestionIds);
        if (remaining.length === 0) {
          window.localStorage.removeItem(backupKey);
        }
      } catch {
        // ignore storage errors
      }
    } catch {
      setSaveError("Mất kết nối, đang thử lại...");
    }
  }, [attempt.id, backupKey, markSaved, markSaving, router, setSaveError]);

  // Lưu bản nháp tức thì vào localStorage mỗi khi có câu chưa lưu lên server
  const dirtyCount = Object.keys(dirtyQuestionIds).length;
  useEffect(() => {
    if (dirtyCount === 0) return;
    try {
      const state = useAttemptStore.getState();
      const draft: Record<string, AnswerEntry> = {};
      for (const id of Object.keys(state.dirtyQuestionIds)) {
        if (state.answers[id]) draft[id] = state.answers[id];
      }
      window.localStorage.setItem(backupKey, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
  }, [backupKey, dirtyCount, dirtyQuestionIds]);

  // Cảnh báo nếu người dùng đóng tab khi còn thay đổi chưa lưu
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (Object.keys(useAttemptStore.getState().dirtyQuestionIds).length > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Debounced auto-save (400ms cho phản hồi mượt hơn)
  useEffect(() => {
    if (dirtyCount === 0) return;
    const timer = setTimeout(() => {
      flushSave();
    }, 400);
    return () => clearTimeout(timer);
  }, [dirtyCount, dirtyQuestionIds, flushSave]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const state = useAttemptStore.getState();
        const unsavedIds = Object.keys(state.dirtyQuestionIds);
        const pendingAnswers = unsavedIds.map((qId) => ({
          questionId: qId,
          selectedOption: state.answers[qId]?.selectedOption ?? null,
          isFlagged: state.answers[qId]?.isFlagged ?? false,
        }));

        const res = await fetch(`/api/attempts/${attempt.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: pendingAnswers }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error || "Không thể nộp bài.");
          submittingRef.current = false;
          setSubmitting(false);
          return;
        }
        try {
          window.localStorage.removeItem(backupKey);
        } catch {
          // ignore
        }
        toast.success(
          isAuto ? "Hết giờ! Bài làm đã được tự động nộp." : "Đã nộp bài thành công!"
        );
        router.push(`/attempts/${attempt.id}/result`);
      } catch {
        toast.error("Có lỗi kết nối khi nộp bài.");
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [attempt.id, backupKey, router]
  );

  const jumpToQuestion = useCallback(
    (num: number) => {
      setCurrentNumber(num);
      flushSave();
      requestAnimationFrame(() => {
        const el = document.getElementById(`question-${num}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    },
    [flushSave, setCurrentNumber]
  );

  // Phím tắt: ← / → chuyển trang, A/B/C/D (hoặc 1/2/3/4) chọn đáp án, F đánh dấu xem lại
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (submitOpen || mobilePaletteOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowLeft" && currentUnitIndex > 0) {
        e.preventDefault();
        const prev = units[currentUnitIndex - 1];
        if (prev) jumpToQuestion(prev.firstNumber);
        return;
      }
      if (e.key === "ArrowRight" && currentUnitIndex < units.length - 1) {
        e.preventDefault();
        const next = units[currentUnitIndex + 1];
        if (next) jumpToQuestion(next.firstNumber);
        return;
      }

      const activeQuestion =
        questions.find((q) => q.questionNumber === currentNumber) ??
        currentUnit?.questions[0];
      if (!activeQuestion) return;

      const upper = e.key.toUpperCase();
      const keyMap: Record<string, "A" | "B" | "C" | "D"> = {
        A: "A",
        B: "B",
        C: "C",
        D: "D",
        "1": "A",
        "2": "B",
        "3": "C",
        "4": "D",
      };
      const opt = keyMap[upper];
      if (opt) {
        if (activeQuestion.part === 2 && opt === "D") return;
        e.preventDefault();
        setAnswer(activeQuestion.id, opt);
        return;
      }
      if (upper === "F") {
        e.preventDefault();
        toggleFlag(activeQuestion.id);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentNumber,
    currentUnit,
    currentUnitIndex,
    jumpToQuestion,
    mobilePaletteOpen,
    questions,
    setAnswer,
    submitOpen,
    toggleFlag,
    units,
  ]);

  async function handleExit() {
    if (exiting) return;
    setExiting(true);
    try {
      await flushSave();
    } finally {
      router.push("/exams");
    }
  }

  // Đếm ngược thời gian thực theo server offset
  useEffect(() => {
    const expiresMs = new Date(attempt.expiresAt).getTime();
    const interval = setInterval(() => {
      const syncedNow = Date.now() + serverOffsetMs;
      const diffSec = Math.max(0, Math.floor((expiresMs - syncedNow) / 1000));
      setRemainingSeconds(diffSec);

      if (diffSec === 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleSubmit(true);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [attempt.expiresAt, handleSubmit, serverOffsetMs]);

  const answeredCount = questions.filter((q) => Boolean(answers[q.id]?.selectedOption)).length;
  const flaggedCount = questions.filter((q) => Boolean(answers[q.id]?.isFlagged)).length;
  const isListeningUnit = currentUnit ? isListeningPart(currentUnit.part) : false;
  const hasPassage = Boolean(
    currentUnit && (currentUnit.passage || currentUnit.passage2 || currentUnit.passage3)
  );
  const isLowTime = remainingSeconds <= 300;

  function renderQuestionCard(q: AttemptQuestionClient) {
    const entry = answers[q.id];
    const selected = entry?.selectedOption ?? null;
    const isFlagged = entry?.isFlagged ?? false;
    const options: { key: "A" | "B" | "C" | "D"; text: string }[] = [
      { key: "A", text: q.optionA },
      { key: "B", text: q.optionB },
      { key: "C", text: q.optionC },
      ...(q.part !== 2 && q.optionD ? [{ key: "D" as const, text: q.optionD }] : []),
    ];

    return (
      <div
        key={q.id}
        id={`question-${q.questionNumber}`}
        className={cn(
          "rounded-xl border bg-card p-4 shadow-xs space-y-3 transition-colors",
          isFlagged && "border-amber-300 bg-amber-50/30"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">
              {q.questionNumber}
            </span>
            <Badge variant="outline" className="text-[11px]">
              Part {q.part}
            </Badge>
          </div>
          <Button
            type="button"
            variant={isFlagged ? "secondary" : "ghost"}
            size="sm"
            className={cn(
              "h-7 px-2 text-xs",
              isFlagged && "bg-amber-100 text-amber-900 hover:bg-amber-200"
            )}
            onClick={() => toggleFlag(q.id)}
          >
            <Flag className="size-3.5" />
            {isFlagged ? "Đã đánh dấu" : "Xem lại"}
          </Button>
        </div>

        <p className="text-sm font-medium leading-relaxed text-slate-900 whitespace-pre-line">
          {q.prompt}
        </p>

        <div className="space-y-2">
          {options.map((opt) => {
            const active = selected === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setAnswer(q.id, active ? null : opt.key);
                  setCurrentNumber(q.questionNumber);
                }}
                className={cn(
                  "flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors cursor-pointer",
                  active
                    ? "border-primary bg-primary/8 text-slate-900 ring-1 ring-primary"
                    : "bg-card hover:bg-muted/50"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-slate-300 text-slate-600"
                  )}
                >
                  {opt.key}
                </span>
                <span className="leading-snug">{opt.text}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderPalette() {
    const groupedByPart = new Map<number, AttemptQuestionClient[]>();
    for (const q of questions) {
      const list = groupedByPart.get(q.part) ?? [];
      list.push(q);
      groupedByPart.set(q.part, list);
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Đã làm: <strong className="text-foreground">{answeredCount}</strong>/{questions.length}
          </span>
          <span>
            Đánh dấu: <strong className="text-amber-700">{flaggedCount}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-3 rounded bg-primary inline-block" /> Đã chọn
          </span>
          <span className="flex items-center gap-1">
            <span className="size-3 rounded bg-amber-400 inline-block" /> Đánh dấu
          </span>
          <span className="flex items-center gap-1">
            <span className="size-3 rounded border border-primary/60 bg-primary/10 inline-block" /> Đang xem
          </span>
          <span className="flex items-center gap-1">
            <span className="size-3 rounded border bg-card inline-block" /> Chưa làm
          </span>
        </div>

        <div className="space-y-3">
          {Array.from(groupedByPart.entries()).map(([partNum, list]) => (
            <div key={partNum} className="space-y-1.5">
              <div className="text-xs font-semibold text-muted-foreground">
                Part {partNum}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {list.map((q) => {
                  const ans = answers[q.id];
                  const isAnswered = Boolean(ans?.selectedOption);
                  const isFlagged = Boolean(ans?.isFlagged);
                  const isInCurrentUnit =
                    currentUnit &&
                    q.questionNumber >= currentUnit.firstNumber &&
                    q.questionNumber <= currentUnit.lastNumber;
                  const isActive = q.questionNumber === currentNumber;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        jumpToQuestion(q.questionNumber);
                        setMobilePaletteOpen(false);
                      }}
                      className={cn(
                        "relative flex h-8 items-center justify-center rounded-md border text-xs font-semibold transition-all cursor-pointer",
                        isFlagged
                          ? "border-amber-500 bg-amber-100 text-amber-900"
                          : isAnswered
                            ? "border-primary bg-primary text-primary-foreground"
                            : isInCurrentUnit
                              ? "border-primary/50 bg-primary/5 text-primary hover:bg-primary/10"
                              : "bg-card text-slate-700 hover:bg-muted",
                        isActive && "ring-2 ring-primary/40 border-primary"
                      )}
                    >
                      {q.questionNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Thanh trên cố định */}
      <header className="sticky top-0 z-40 h-14 border-b bg-card/95 backdrop-blur px-3 sm:px-5">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
              disabled={exiting}
              onClick={handleExit}
            >
              {exiting ? <Loader2 className="size-3.5 animate-spin" /> : "Thoát"}
            </Button>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{attempt.examTitle}</div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>
                  {isSaving ? (
                    <span className="inline-flex items-center gap-1">
                      <Loader2 className="size-3 animate-spin" /> Đang lưu...
                    </span>
                  ) : saveError ? (
                    <button
                      type="button"
                      onClick={() => flushSave()}
                      className="text-red-600 underline cursor-pointer"
                    >
                      {saveError} · Thử lưu lại
                    </button>
                  ) : lastSavedAt ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="size-3" /> Đã lưu {formatTimeVN(lastSavedAt)}
                    </span>
                  ) : (
                    "Tự động lưu đang bật"
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm font-mono font-bold",
                isLowTime
                  ? "border-red-300 bg-red-50 text-red-700 animate-pulse"
                  : "bg-muted/50 text-slate-900"
              )}
            >
              <Clock className="size-4" />
              {formatTimer(remainingSeconds)}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobilePaletteOpen(true)}
            >
              <Grid2x2 className="size-4" />
              <span className="hidden sm:inline">Bảng câu</span>
            </Button>

            <Button size="sm" onClick={() => setSubmitOpen(true)}>
              <Send className="size-3.5" />
              Nộp bài
            </Button>
          </div>
        </div>
      </header>

      {/* Thanh audio cố định cho Listening */}
      {isListeningUnit && currentUnit?.audioUrl && (
        <StickyAudioPlayer
          key={currentUnit.unitKey}
          attemptId={attempt.id}
          audioKey={currentUnit.unitKey}
          audioUrl={currentUnit.audioUrl}
          label={
            currentUnit.groupTitle ||
            `${PART_INFO[currentUnit.part]?.shortName} · Câu ${currentUnit.firstNumber}${
              currentUnit.lastNumber > currentUnit.firstNumber
                ? `–${currentUnit.lastNumber}`
                : ""
            }`
          }
          mode={attempt.mode}
        />
      )}

      {/* Nội dung làm bài */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-5 p-4 sm:p-5">
        <div className="min-w-0 flex-1 space-y-4">
          {currentUnit && (
            <div key={currentUnit.unitKey} className="space-y-4 animate-panel-enter">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base">
                    {PART_INFO[currentUnit.part]?.name}
                  </h2>
                  {currentUnit.groupTitle && (
                    <p className="text-xs text-muted-foreground">
                      {currentUnit.groupTitle} (Câu {currentUnit.firstNumber}–
                      {currentUnit.lastNumber})
                    </p>
                  )}
                </div>
                <Badge variant="outline">
                  Mục {currentUnitIndex + 1}/{units.length}
                </Badge>
              </div>

              {/* READING có đoạn văn: 2 cột cuộn độc lập trên desktop, xếp dọc trên mobile */}
              {hasPassage ? (
                <div className="grid gap-4 lg:grid-cols-2 lg:h-[calc(100vh-14.5rem)]">
                  <div className="rounded-xl border bg-card p-5 shadow-xs space-y-4 lg:overflow-y-auto custom-scrollbar">
                    {[
                      { label: "Đoạn văn 1", text: currentUnit.passage },
                      { label: "Đoạn văn 2", text: currentUnit.passage2 },
                      { label: "Đoạn văn 3", text: currentUnit.passage3 },
                    ]
                      .filter((p) => Boolean(p.text))
                      .map((p) => (
                        <div key={p.label} className="space-y-2">
                          {(currentUnit.passage2 || currentUnit.passage3) && (
                            <Badge variant="secondary">{p.label}</Badge>
                          )}
                          <div className="rounded-lg bg-slate-50 border p-4 text-sm leading-7 whitespace-pre-line font-normal text-slate-800">
                            {p.text}
                          </div>
                        </div>
                      ))}
                  </div>
                  <div className="space-y-4 lg:overflow-y-auto lg:pr-1 custom-scrollbar">
                    {currentUnit.questions.map(renderQuestionCard)}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {currentUnit.imageUrl && (
                    <div className="rounded-xl border bg-card p-3 flex justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={currentUnit.imageUrl}
                        alt="Hình minh họa câu hỏi"
                        className="max-h-80 w-auto rounded-lg object-contain"
                      />
                    </div>
                  )}
                  <div className="space-y-4">
                    {currentUnit.questions.map(renderQuestionCard)}
                  </div>
                </div>
              )}

              {/* Điều hướng trước / sau */}
              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="outline"
                  disabled={currentUnitIndex <= 0}
                  onClick={() => {
                    const prev = units[currentUnitIndex - 1];
                    if (prev) jumpToQuestion(prev.firstNumber);
                  }}
                >
                  <ChevronLeft className="size-4" />
                  {currentUnit && currentUnit.firstNumber === currentUnit.lastNumber ? "Câu trước" : "Trang trước"}
                </Button>
                <span className="hidden md:inline text-xs text-muted-foreground">
                  Phím tắt: A/B/C/D chọn · F đánh dấu · ←/→ chuyển trang
                </span>
                <Button
                  variant={
                    currentUnitIndex >= units.length - 1 ? "default" : "outline"
                  }
                  onClick={() => {
                    const next = units[currentUnitIndex + 1];
                    if (next) jumpToQuestion(next.firstNumber);
                    else setSubmitOpen(true);
                  }}
                >
                  {currentUnitIndex >= units.length - 1 ? (
                    <>
                      Hoàn thành &amp; Nộp bài
                      <Send className="size-4" />
                    </>
                  ) : (
                    <>
                      {currentUnit && currentUnit.firstNumber === currentUnit.lastNumber ? "Câu tiếp" : "Trang tiếp"}
                      <ChevronRight className="size-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Bảng số câu desktop */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-20 rounded-xl border bg-card p-4 shadow-xs max-h-[calc(100vh-6rem)] overflow-y-auto custom-scrollbar">
            <h3 className="font-semibold text-sm mb-3">Bảng câu hỏi</h3>
            {renderPalette()}
          </div>
        </aside>
      </div>

      {/* Ngăn bảng số câu mobile */}
      {mobilePaletteOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-950/50 backdrop-blur-[2px] animate-in fade-in-0 duration-200">
          <div className="w-80 max-w-[85vw] h-full bg-card p-4 overflow-y-auto custom-scrollbar shadow-xl space-y-4 animate-in slide-in-from-right duration-250">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-semibold">Bảng câu hỏi</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobilePaletteOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            {renderPalette()}
          </div>
        </div>
      )}

      {/* Hộp xác nhận nộp bài */}
      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận nộp bài</DialogTitle>
            <DialogDescription>
              Bạn đã trả lời <strong>{answeredCount}/{questions.length}</strong> câu
              {questions.length - answeredCount > 0 && (
                <>
                  {" "}
                  (còn <strong>{questions.length - answeredCount}</strong> câu chưa chọn đáp án)
                </>
              )}
              . Sau khi nộp, hệ thống sẽ chấm điểm ở server và hiển thị đáp án, giải thích, audio script.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSubmitOpen(false)}
              disabled={submitting}
            >
              Làm tiếp
            </Button>
            <Button onClick={() => handleSubmit(false)} disabled={submitting}>
              {submitting && <Loader2 className="size-4 animate-spin" />}
              Nộp bài ngay
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
