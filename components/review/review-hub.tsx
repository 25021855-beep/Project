"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Difficulty } from "@prisma/client";
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  Flag,
  GraduationCap,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DIFFICULTY_LABELS } from "@/lib/toeic";
import { cn, formatDateTimeVN } from "@/lib/utils";

export type TopicSummaryItem = {
  topic: string;
  bankTotal: number;
  bankGroups: number;
  p5Bank: number;
  p6Bank: number;
  p7Bank: number;
  doneCount: number;
  correctCount: number;
  wrongCount: number;
  flaggedCount: number;
  doneGroups: number;
  accuracy: number;
};

export type ReviewTotals = {
  totalBank: number;
  totalGroups: number;
  totalDone: number;
  totalCorrect: number;
  totalWrong: number;
  totalFlagged: number;
  totalDoneGroups: number;
  excludedInProgressCount: number;
};

type ReviewQuestion = {
  id: string;
  orderInGroup: number;
  part: number;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string | null;
  correctOption: string;
  explanation: string;
  matchedFilter: boolean;
  lastSelectedOption: string | null;
  lastIsCorrect: boolean | null;
  lastIsFlagged: boolean;
  lastAttemptedAt: string | null;
  attemptCount: number;
};

type ReviewUnit = {
  kind: "single" | "group";
  unitKey: string;
  part: number;
  topic: string;
  difficulty: Difficulty;
  groupId: string | null;
  groupTitle: string | null;
  passage: string | null;
  passage2: string | null;
  passage3: string | null;
  questions: ReviewQuestion[];
};

type ReviewScope = "DONE" | "WRONG" | "FLAGGED" | "ALL";
type DisplayMode = "PRACTICE" | "STUDY";

const PAGE_SIZE = 10;

export function ReviewHub({
  topicSummaries,
  totals,
  initialTopic = "",
  initialScope = "DONE",
  initialPart = "",
}: {
  topicSummaries: TopicSummaryItem[];
  totals: ReviewTotals;
  initialTopic?: string;
  initialScope?: ReviewScope;
  initialPart?: string;
}) {
  const [selectedTopic, setSelectedTopic] = useState(initialTopic);
  const [scope, setScope] = useState<ReviewScope>(initialScope);
  const [partFilter, setPartFilter] = useState(initialPart);
  const [difficulty, setDifficulty] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [displayMode, setDisplayMode] = useState<DisplayMode>("PRACTICE");
  const [showAllTopics, setShowAllTopics] = useState(true);

  const [items, setItems] = useState<ReviewUnit[]>([]);
  const [totalUnits, setTotalUnits] = useState(0);
  const [totalQuestionsMatched, setTotalQuestionsMatched] = useState(0);
  const [excludedCount, setExcludedCount] = useState(totals.excludedInProgressCount);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // State tự ôn lại trên trình duyệt (chọn thử đáp án & ẩn/hiện giải thích từng câu)
  const [selfAnswers, setSelfAnswers] = useState<Record<string, string>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [collapsedPassages, setCollapsedPassages] = useState<Record<string, boolean>>({});

  const listAnchorRef = useRef<HTMLDivElement | null>(null);

  const activeTopicSummary = useMemo(
    () => topicSummaries.find((t) => t.topic === selectedTopic) ?? null,
    [selectedTopic, topicSummaries]
  );

  const loadItems = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams();
      qs.set("scope", scope);
      qs.set("page", String(page));
      qs.set("pageSize", String(PAGE_SIZE));
      if (selectedTopic) qs.set("topic", selectedTopic);
      if (partFilter) qs.set("part", partFilter);
      if (difficulty) qs.set("difficulty", difficulty);
      if (search.trim()) qs.set("search", search.trim());

      const res = await fetch(`/api/review/items?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Không thể tải danh sách câu hỏi ôn tập.");
        setItems([]);
        return;
      }

      setItems(json.items || []);
      setTotalUnits(json.totalUnits || 0);
      setTotalQuestionsMatched(json.totalQuestionsMatched || 0);
      setExcludedCount(json.excludedInProgressCount ?? 0);
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ khi tải dữ liệu ôn tập.");
      toast.error("Không thể tải dữ liệu ôn tập.");
    } finally {
      setLoading(false);
    }
  }, [difficulty, page, partFilter, scope, search, selectedTopic]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadItems();
    }, search ? 280 : 0);
    return () => clearTimeout(timer);
  }, [loadItems, search]);

  const totalPages = Math.max(1, Math.ceil(totalUnits / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  function selectTopic(topic: string) {
    setSelectedTopic(topic);
    setPage(1);
    requestAnimationFrame(() => {
      listAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function handlePickSelfOption(questionId: string, optionKey: string) {
    setSelfAnswers((prev) => ({ ...prev, [questionId]: optionKey }));
    setRevealedIds((prev) => ({ ...prev, [questionId]: true }));
  }

  function toggleRevealQuestion(questionId: string) {
    setRevealedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }

  function revealGroup(unit: ReviewUnit, show: boolean) {
    setRevealedIds((prev) => {
      const next = { ...prev };
      for (const q of unit.questions) {
        next[q.id] = show;
      }
      return next;
    });
  }

  function resetGroupSelfTest(unit: ReviewUnit) {
    setSelfAnswers((prev) => {
      const next = { ...prev };
      for (const q of unit.questions) delete next[q.id];
      return next;
    });
    revealGroup(unit, false);
  }

  function revealAllOnPage(show: boolean) {
    setRevealedIds((prev) => {
      const next = { ...prev };
      for (const u of items) {
        for (const q of u.questions) {
          next[q.id] = show;
        }
      }
      return next;
    });
    if (!show) {
      setSelfAnswers((prev) => {
        const next = { ...prev };
        for (const u of items) {
          for (const q of u.questions) delete next[q.id];
        }
        return next;
      });
    }
  }

  const createTopicExamHref = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set("type", "PART_PRACTICE");
    if (selectedTopic) qs.set("topic", selectedTopic);
    return `/exams/new?${qs.toString()}`;
  }, [selectedTopic]);

  const scopeOptions: Array<{
    key: ReviewScope;
    label: string;
    count: number;
    tone?: string;
  }> = [
    {
      key: "DONE",
      label: "Câu đã làm",
      count: activeTopicSummary ? activeTopicSummary.doneCount : totals.totalDone,
    },
    {
      key: "WRONG",
      label: "Câu làm sai",
      count: activeTopicSummary ? activeTopicSummary.wrongCount : totals.totalWrong,
      tone: "text-rose-700",
    },
    {
      key: "FLAGGED",
      label: "Đã đánh dấu",
      count: activeTopicSummary ? activeTopicSummary.flaggedCount : totals.totalFlagged,
      tone: "text-amber-700",
    },
    {
      key: "ALL",
      label: "Toàn bộ ngân hàng",
      count: activeTopicSummary ? activeTopicSummary.bankTotal : totals.totalBank,
    },
  ];

  function renderQuestionBlock(q: ReviewQuestion, idxLabel: string, compact = false) {
    const isRevealed = displayMode === "STUDY" || Boolean(revealedIds[q.id]);
    const picked = selfAnswers[q.id];
    const pickedCorrect = picked ? picked === q.correctOption : null;
    const opts = [
      { key: "A", text: q.optionA },
      { key: "B", text: q.optionB },
      { key: "C", text: q.optionC },
      ...(q.part !== 2 && q.optionD ? [{ key: "D", text: q.optionD }] : []),
    ];

    return (
      <div
        key={q.id}
        className={cn(
          "rounded-xl border bg-background p-4 space-y-3 transition-colors",
          !q.matchedFilter && "opacity-80 bg-muted/20",
          isRevealed && pickedCorrect === true && "border-emerald-300 bg-emerald-50/25",
          isRevealed && pickedCorrect === false && "border-rose-300 bg-rose-50/25"
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-sm">{idxLabel}</span>
            {q.attemptCount > 0 ? (
              q.lastIsCorrect ? (
                <Badge variant="success" className="text-[11px] gap-1">
                  <CheckCircle2 className="size-3" />
                  Lần trước: Đúng
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-[11px] gap-1">
                  <XCircle className="size-3" />
                  Lần trước: {q.lastSelectedOption ? `Sai (${q.lastSelectedOption})` : "Bỏ trống"}
                </Badge>
              )
            ) : (
              <Badge variant="outline" className="text-[11px]">
                Chưa làm
              </Badge>
            )}
            {q.lastIsFlagged && (
              <Badge variant="warning" className="text-[11px] gap-1">
                <Flag className="size-3" />
                Đánh dấu
              </Badge>
            )}
            {q.attemptCount > 1 && (
              <span className="text-[11px] text-muted-foreground">
                · {q.attemptCount} lần làm
              </span>
            )}
            {!q.matchedFilter && (
              <Badge variant="secondary" className="text-[10px]">
                Câu đi kèm trong đoạn
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {picked && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => {
                  setSelfAnswers((prev) => {
                    const next = { ...prev };
                    delete next[q.id];
                    return next;
                  });
                  if (displayMode === "PRACTICE") {
                    setRevealedIds((prev) => ({ ...prev, [q.id]: false }));
                  }
                }}
              >
                <RotateCcw className="size-3" />
                Chọn lại
              </Button>
            )}
            {displayMode === "PRACTICE" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={() => toggleRevealQuestion(q.id)}
              >
                {isRevealed ? (
                  <>
                    <EyeOff className="size-3.5" />
                    Ẩn đáp án
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5" />
                    Hiện đáp án
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        <p className="text-sm font-medium whitespace-pre-line leading-relaxed">
          {q.prompt}
        </p>

        <div className={cn("grid gap-2", compact ? "grid-cols-1" : "sm:grid-cols-2")}>
          {opts.map((opt) => {
            const isCorrectOpt = opt.key === q.correctOption;
            const isPicked = picked === opt.key;
            const isLastWrong =
              displayMode === "STUDY" &&
              !picked &&
              q.lastSelectedOption === opt.key &&
              q.lastIsCorrect === false;

            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handlePickSelfOption(q.id, opt.key)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-xs sm:text-sm flex items-start gap-2 transition-all duration-200 cursor-pointer active:scale-[0.99]",
                  isRevealed && isCorrectOpt
                    ? "border-emerald-500 bg-emerald-50 text-emerald-950 font-medium shadow-xs"
                    : isRevealed && (isPicked || isLastWrong) && !isCorrectOpt
                      ? "border-rose-400 bg-rose-50 text-rose-900"
                      : isPicked
                        ? "border-primary bg-primary/10 text-foreground"
                        : "bg-card hover:border-primary/40 hover:bg-muted/40 hover:translate-x-0.5"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold",
                    isRevealed && isCorrectOpt
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : isRevealed && (isPicked || isLastWrong) && !isCorrectOpt
                        ? "border-rose-500 bg-rose-500 text-white"
                        : "border-border bg-background"
                  )}
                >
                  {opt.key}
                </span>
                <span className="leading-snug">{opt.text}</span>
              </button>
            );
          })}
        </div>

        {isRevealed && (
          <div className="animate-pop-in space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/75 p-3 text-xs leading-relaxed text-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-emerald-800">
                Đáp án đúng: {q.correctOption}
              </span>
              {picked && (
                <span
                  className={cn(
                    "font-semibold",
                    pickedCorrect ? "text-emerald-700" : "text-rose-700"
                  )}
                >
                  {pickedCorrect
                    ? "Bạn vừa chọn đúng!"
                    : `Bạn chọn ${picked} — xem lại giải thích nhé`}
                </span>
              )}
              {q.lastAttemptedAt && (
                <span className="text-[11px] text-muted-foreground">
                  Lần làm gần nhất: {formatDateTimeVN(q.lastAttemptedAt)}
                </span>
              )}
            </div>
            {q.explanation ? (
              <p>
                <strong className="text-primary">Giải thích:</strong> {q.explanation}
              </p>
            ) : (
              <p className="text-muted-foreground italic">
                Chưa có giải thích chi tiết cho câu hỏi này.
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <GraduationCap className="size-7 text-primary" />
            Ôn tập theo chủ đề &amp; đoạn văn
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
            Ôn lại cẩn thận các câu hỏi bạn đã làm, câu làm sai hoặc toàn bộ ngân hàng theo từng chủ đề,
            tách rõ dạng <strong>Part 5</strong> và nguyên vẹn từng <strong>đoạn văn Part 6 &amp; Part 7</strong>.
          </p>
        </div>
        <Button asChild>
          <Link href={createTopicExamHref}>
            <Plus className="size-4" />
            {selectedTopic ? "Tạo đề chủ đề này" : "Tạo đề luyện mới"}
          </Link>
        </Button>
      </div>

      {excludedCount > 0 && (
        <Alert variant="warning">
          <AlertDescription className="flex items-center gap-2 text-xs">
            <AlertTriangle className="size-4 shrink-0" />
            Đang tạm ẩn <strong>{excludedCount}</strong> câu hỏi thuộc bài thi bạn đang làm dở để đảm bảo không lộ đáp án.
          </AlertDescription>
        </Alert>
      )}

      {/* Tổng quan nhanh */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 card-stagger">
        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
          <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Câu đã làm / Ngân hàng
            </CardTitle>
            <BookOpenCheck className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {totals.totalDone.toLocaleString("vi-VN")}
            <span className="text-sm font-normal text-muted-foreground ml-1.5">
              / {totals.totalBank.toLocaleString("vi-VN")}
            </span>
          </CardContent>
        </Card>

        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md">
          <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Câu sai cần ôn lại
            </CardTitle>
            <XCircle className="size-4 text-rose-600" />
          </CardHeader>
          <CardContent className="text-2xl font-bold text-rose-600">
            {totals.totalWrong.toLocaleString("vi-VN")}
          </CardContent>
        </Card>

        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md">
          <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Câu đã đánh dấu xem lại
            </CardTitle>
            <Flag className="size-4 text-amber-600" />
          </CardHeader>
          <CardContent className="text-2xl font-bold text-amber-600">
            {totals.totalFlagged.toLocaleString("vi-VN")}
          </CardContent>
        </Card>

        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
          <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Đoạn văn P6–P7 đã ôn
            </CardTitle>
            <FileText className="size-4 text-indigo-600" />
          </CardHeader>
          <CardContent className="text-2xl font-bold text-indigo-700">
            {totals.totalDoneGroups.toLocaleString("vi-VN")}
            <span className="text-sm font-normal text-muted-foreground ml-1.5">
              / {totals.totalGroups.toLocaleString("vi-VN")}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Lưới chọn chủ đề */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="size-4 text-primary" />
              Chọn chủ đề ôn tập ({topicSummaries.length} chủ đề)
            </CardTitle>
            <CardDescription>
              Nhấn vào từng chủ đề để xem câu hỏi đã làm, câu sai và đoạn văn liên quan
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowAllTopics((v) => !v)}
          >
            {showAllTopics ? (
              <>
                <ChevronUp className="size-4" />
                Thu gọn danh sách
              </>
            ) : (
              <>
                <ChevronDown className="size-4" />
                Mở danh sách chủ đề
              </>
            )}
          </Button>
        </CardHeader>

        <div
          className={cn(
            "grid transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            showAllTopics ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          )}
        >
          <div className="overflow-hidden">
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-1 card-stagger">
            {/* Thẻ tất cả chủ đề */}
            <button
              type="button"
              onClick={() => selectTopic("")}
              className={cn(
                "rounded-xl border p-4 text-left space-y-2.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]",
                selectedTopic === ""
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "bg-card hover:border-primary/40"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm">Tất cả chủ đề</span>
                <Badge variant={selectedTopic === "" ? "default" : "secondary"}>
                  {totals.totalDone > 0
                    ? `${Math.round((totals.totalCorrect / totals.totalDone) * 100)}% đúng`
                    : "Tổng hợp"}
                </Badge>
              </div>
              <Progress
                value={
                  totals.totalBank > 0
                    ? Math.round((totals.totalDone / totals.totalBank) * 100)
                    : 0
                }
              />
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground">
                <span>
                  Đã làm: <strong>{totals.totalDone}</strong>/{totals.totalBank}
                </span>
                <span>{totals.totalGroups} đoạn văn</span>
                {totals.totalWrong > 0 && (
                  <span className="text-rose-600 font-medium">
                    Sai: {totals.totalWrong}
                  </span>
                )}
              </div>
            </button>

            {topicSummaries.map((t) => {
              const active = selectedTopic === t.topic;
              const pctDone =
                t.bankTotal > 0 ? Math.round((t.doneCount / t.bankTotal) * 100) : 0;
              return (
                <button
                  key={t.topic}
                  type="button"
                  onClick={() => selectTopic(t.topic)}
                  className={cn(
                    "rounded-xl border p-4 text-left space-y-2.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]",
                    active
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "bg-card hover:border-primary/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-sm leading-snug">
                      {t.topic}
                    </span>
                    <Badge
                      variant={
                        t.doneCount === 0
                          ? "outline"
                          : t.accuracy >= 80
                            ? "success"
                            : t.accuracy >= 55
                              ? "warning"
                              : "destructive"
                      }
                      className="shrink-0 text-[11px]"
                    >
                      {t.doneCount > 0 ? `${t.accuracy}%` : "Chưa làm"}
                    </Badge>
                  </div>

                  <Progress value={pctDone} />

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span>
                      Đã làm <strong>{t.doneCount}</strong>/{t.bankTotal}
                    </span>
                    {t.wrongCount > 0 && (
                      <span className="text-rose-600 font-medium">
                        · Sai {t.wrongCount}
                      </span>
                    )}
                    {t.flaggedCount > 0 && (
                      <span className="text-amber-700 font-medium">
                        · Đánh dấu {t.flaggedCount}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {t.p5Bank > 0 && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        P5: {t.p5Bank}
                      </Badge>
                    )}
                    {t.p6Bank > 0 && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        P6: {t.p6Bank}
                      </Badge>
                    )}
                    {t.p7Bank > 0 && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        P7: {t.p7Bank}
                      </Badge>
                    )}
                    {t.bankGroups > 0 && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {t.bankGroups} đoạn văn
                      </Badge>
                    )}
                  </div>
                </button>
              );
            })}
          </CardContent>
          </div>
        </div>
      </Card>

      {/* Thanh lọc & điều khiển ôn tập */}
      <div ref={listAnchorRef} className="scroll-mt-20 space-y-4">
        <Card className="py-4">
          <CardContent className="px-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {scopeOptions.map((opt) => (
                  <Button
                    key={opt.key}
                    type="button"
                    size="sm"
                    variant={scope === opt.key ? "default" : "outline"}
                    onClick={() => {
                      setScope(opt.key);
                      setPage(1);
                    }}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={cn(
                        "ml-1 rounded-full px-1.5 py-0 text-[11px] font-semibold",
                        scope === opt.key
                          ? "bg-white/20 text-white"
                          : cn("bg-muted", opt.tone)
                      )}
                    >
                      {opt.count.toLocaleString("vi-VN")}
                    </span>
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={displayMode === "PRACTICE" ? "secondary" : "outline"}
                  onClick={() => setDisplayMode("PRACTICE")}
                >
                  <EyeOff className="size-3.5" />
                  Tự ôn (ẩn đáp án)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={displayMode === "STUDY" ? "secondary" : "outline"}
                  onClick={() => setDisplayMode("STUDY")}
                >
                  <Eye className="size-3.5" />
                  Hiện ngay giải thích
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <NativeSelect
                value={partFilter}
                onChange={(e) => {
                  setPartFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tất cả dạng (Part 5, 6, 7)</option>
                <option value="5">Part 5 · Chọn đáp án đúng</option>
                <option value="6">Part 6 · Đoạn văn điền từ</option>
                <option value="7">Part 7 · Đọc hiểu đoạn văn</option>
              </NativeSelect>

              <NativeSelect
                value={difficulty}
                onChange={(e) => {
                  setDifficulty(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tất cả độ khó</option>
                <option value="EASY">Dễ</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="HARD">Khó</option>
              </NativeSelect>

              <div className="relative sm:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tìm từ khóa trong câu hỏi, đoạn văn hoặc giải thích..."
                  className="pl-9"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground border-t pt-3">
              <span>
                Đang xem:{" "}
                <strong className="text-foreground">
                  {selectedTopic || "Tất cả chủ đề"}
                </strong>{" "}
                · {totalUnits.toLocaleString("vi-VN")} mục (
                {totalQuestionsMatched.toLocaleString("vi-VN")} câu khớp bộ lọc)
              </span>
              {displayMode === "PRACTICE" && items.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => revealAllOnPage(true)}
                  >
                    Hiện hết đáp án trang này
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => revealAllOnPage(false)}
                  >
                    Ẩn &amp; làm lại trang này
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {errorMsg && (
          <Alert variant="destructive">
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border bg-card py-16 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Đang tải câu hỏi &amp; đoạn văn ôn tập...
          </div>
        ) : items.length === 0 ? (
          <Card className="py-14 text-center space-y-3">
            <Sparkles className="size-8 text-muted-foreground mx-auto" />
            <div className="font-semibold text-base">
              {scope === "DONE"
                ? "Chưa có câu hỏi đã làm nào khớp bộ lọc này"
                : scope === "WRONG"
                  ? "Tuyệt vời! Bạn chưa có câu sai nào ở bộ lọc này"
                  : scope === "FLAGGED"
                    ? "Chưa có câu đánh dấu nào ở bộ lọc này"
                    : "Không tìm thấy câu hỏi nào phù hợp"}
            </div>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {scope !== "ALL"
                ? "Bạn có thể chuyển sang tab \"Toàn bộ ngân hàng\" để ôn thêm các câu hỏi & đoạn văn chưa làm trong chủ đề này."
                : "Hãy thử đổi bộ lọc Part, độ khó hoặc xóa từ khóa tìm kiếm."}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {scope !== "ALL" && (
                <Button
                  size="sm"
                  onClick={() => {
                    setScope("ALL");
                    setPage(1);
                  }}
                >
                  Xem toàn bộ ngân hàng chủ đề
                </Button>
              )}
              <Button size="sm" variant="outline" asChild>
                <Link href={createTopicExamHref}>Tạo đề luyện tập mới</Link>
              </Button>
            </div>
          </Card>
        ) : (
          <div
            key={`${scope}-${selectedTopic}-${partFilter}-${difficulty}-${safePage}`}
            className="space-y-5 animate-panel-enter"
          >
            {items.map((unit, unitIdx) => {
              const displayIdx = (safePage - 1) * PAGE_SIZE + unitIdx + 1;

              if (unit.kind === "single") {
                const q = unit.questions[0];
                if (!q) return null;
                return (
                  <Card key={unit.unitKey} className="py-4 gap-3 shadow-xs">
                    <CardHeader className="px-5 pb-0 flex-row flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">Part {unit.part}</Badge>
                        <Badge variant="secondary">{unit.topic}</Badge>
                        <Badge variant="outline">
                          {DIFFICULTY_LABELS[unit.difficulty]}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Mục #{displayIdx}
                      </span>
                    </CardHeader>
                    <CardContent className="px-5">
                      {renderQuestionBlock(q, `Câu hỏi đơn #${displayIdx}`)}
                    </CardContent>
                  </Card>
                );
              }

              const isCollapsed = Boolean(collapsedPassages[unit.unitKey]);
              const matchedInGroup = unit.questions.filter((q) => q.matchedFilter).length;
              const wrongInGroup = unit.questions.filter(
                (q) => q.attemptCount > 0 && q.lastIsCorrect === false
              ).length;

              return (
                <Card
                  key={unit.unitKey}
                  className="overflow-hidden border-indigo-200/80 shadow-xs"
                >
                  <CardHeader className="bg-indigo-50/55 border-b py-4 px-5 flex-row flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">
                          Part {unit.part} · Đoạn văn ({unit.questions.length} câu)
                        </Badge>
                        <Badge variant="secondary">{unit.topic}</Badge>
                        <Badge variant="outline">
                          {DIFFICULTY_LABELS[unit.difficulty]}
                        </Badge>
                        {(unit.passage2 || unit.passage3) && (
                          <Badge variant="warning">Đa đoạn</Badge>
                        )}
                        {wrongInGroup > 0 && (
                          <Badge variant="destructive">
                            Sai gần nhất: {wrongInGroup}/{unit.questions.length}
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-base leading-snug">
                        {unit.groupTitle || `Đoạn văn Part ${unit.part}`}
                      </CardTitle>
                      {scope !== "ALL" && matchedInGroup < unit.questions.length && (
                        <p className="text-xs text-muted-foreground">
                          Hiển thị trọn vẹn {unit.questions.length} câu của đoạn văn ({matchedInGroup} câu khớp trực tiếp bộ lọc).
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="bg-white h-8 text-xs"
                        onClick={() =>
                          setCollapsedPassages((prev) => ({
                            ...prev,
                            [unit.unitKey]: !prev[unit.unitKey],
                          }))
                        }
                      >
                        <FileText className="size-3.5" />
                        {isCollapsed ? "Mở đoạn văn" : "Thu gọn đoạn văn"}
                      </Button>
                      {displayMode === "PRACTICE" && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="bg-white h-8 text-xs"
                            onClick={() => revealGroup(unit, true)}
                          >
                            <Eye className="size-3.5" />
                            Hiện cả đoạn
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => resetGroupSelfTest(unit)}
                          >
                            <RotateCcw className="size-3.5" />
                            Làm lại
                          </Button>
                        </>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="p-0">
                    <div className="grid lg:grid-cols-12">
                      {/* Cột trái: Đoạn văn (cuộn độc lập trên máy tính) */}
                      {!isCollapsed && (
                        <div className="animate-panel-enter lg:col-span-6 border-b lg:border-b-0 lg:border-r bg-slate-50/60 p-5 space-y-4 lg:max-h-[680px] lg:overflow-y-auto custom-scrollbar">
                          {unit.passage && (
                            <div className="space-y-1.5">
                              {(unit.passage2 || unit.passage3) && (
                                <div className="text-xs font-semibold uppercase tracking-wide text-primary">
                                  Đoạn văn 1
                                </div>
                              )}
                              <div className="rounded-xl border bg-white p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-line shadow-xs">
                                {unit.passage}
                              </div>
                            </div>
                          )}
                          {unit.passage2 && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold uppercase tracking-wide text-primary">
                                Đoạn văn 2
                              </div>
                              <div className="rounded-xl border bg-white p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-line shadow-xs">
                                {unit.passage2}
                              </div>
                            </div>
                          )}
                          {unit.passage3 && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold uppercase tracking-wide text-primary">
                                Đoạn văn 3
                              </div>
                              <div className="rounded-xl border bg-white p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-line shadow-xs">
                                {unit.passage3}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Cột phải: Các câu hỏi đi kèm đoạn văn */}
                      <div
                        className={cn(
                          "p-5 space-y-3",
                          isCollapsed
                            ? "lg:col-span-12"
                            : "lg:col-span-6 lg:max-h-[680px] lg:overflow-y-auto custom-scrollbar"
                        )}
                      >
                        {unit.questions.map((q) =>
                          renderQuestionBlock(q, `Câu ${q.orderInGroup}`, !isCollapsed)
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-sm text-muted-foreground">
                <span>
                  Trang <strong>{safePage}</strong> / {totalPages} · Tổng{" "}
                  {totalUnits.toLocaleString("vi-VN")} mục ôn tập
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      listAnchorRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                  >
                    <ChevronLeft className="size-4" />
                    Trang trước
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      listAnchorRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                  >
                    Trang sau
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
