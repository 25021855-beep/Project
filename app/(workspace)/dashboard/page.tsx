import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookText,
  ClipboardList,
  Clock,
  Flame,
  Plus,
  RotateCcw,
  Target,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_PARTS, EXAM_MODE_LABELS, EXAM_TYPE_LABELS } from "@/lib/toeic";
import { computeStudyStreak } from "@/lib/vocab-srs";
import { formatDateTimeVN } from "@/lib/utils";
import { RetryWrongButton } from "@/components/exams/retry-wrong-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const profile = await requireUserPage("/dashboard");
  const sp = await searchParams;
  const now = new Date();

  const [
    completedAttempts,
    attemptAgg,
    inProgressCount,
    savedExamsCount,
    latestPerQuestion,
    approvedCounts,
    vocabMastered,
    vocabDue,
    systemVocabTotal,
    recentAttemptDates,
    recentVocabDates,
  ] = await Promise.all([
    prisma.attempt.findMany({
      where: { userId: profile.id, status: "SUBMITTED" },
      include: { exam: { select: { title: true, type: true } } },
      orderBy: { submittedAt: "desc" },
      take: 5,
    }),
    // Kỷ lục & độ chính xác toàn bộ lịch sử (không bị giới hạn take: 5)
    prisma.attempt.aggregate({
      where: { userId: profile.id, status: "SUBMITTED" },
      _max: {
        estimatedTotalScore: true,
        readingScore: true,
      },
      _sum: {
        totalCorrect: true,
        totalQuestions: true,
      },
      _count: { _all: true },
    }),
    prisma.attempt.count({
      where: { userId: profile.id, status: "IN_PROGRESS" },
    }),
    prisma.exam.count({ where: { userId: profile.id } }),
    prisma.attemptAnswer.findMany({
      where: {
        attempt: { userId: profile.id, status: "SUBMITTED" },
        question: { status: "APPROVED" },
      },
      orderBy: { attempt: { submittedAt: "desc" } },
      select: { questionId: true, isCorrect: true },
      distinct: ["questionId"],
    }),
    prisma.question.count({
      where: { status: "APPROVED", part: { in: [...ACTIVE_PARTS] } },
    }),
    prisma.vocabProgress.count({
      where: { userId: profile.id, mastered: true },
    }),
    prisma.vocabProgress.count({
      where: { userId: profile.id, nextReviewAt: { not: null, lte: now } },
    }),
    prisma.vocabWord.count({
      where: { isSystem: true },
    }),
    prisma.attempt.findMany({
      where: { userId: profile.id, status: "SUBMITTED", submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      take: 180,
      select: { submittedAt: true },
    }),
    prisma.vocabProgress.findMany({
      where: { userId: profile.id },
      orderBy: { lastReviewedAt: "desc" },
      take: 180,
      select: { lastReviewedAt: true },
    }),
  ]);

  const wrongCount = latestPerQuestion.filter((r) => r.isCorrect === false);
  const bestScore = attemptAgg._max.estimatedTotalScore ?? 0;
  const bestReadingScore = attemptAgg._max.readingScore ?? 0;
  const totalSubmittedCount = attemptAgg._count._all;
  const totalAnsweredAll = attemptAgg._sum.totalQuestions ?? 0;
  const totalCorrectAll = attemptAgg._sum.totalCorrect ?? 0;
  const avgAccuracy =
    totalAnsweredAll > 0
      ? Math.round((totalCorrectAll / totalAnsweredAll) * 100)
      : 0;

  const studyStreak = computeStudyStreak([
    ...recentAttemptDates
      .map((r) => r.submittedAt)
      .filter((d): d is Date => d !== null),
    ...recentVocabDates.map((r) => r.lastReviewedAt),
  ]);

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        {sp.error === "forbidden" && (
          <Alert variant="warning">
            <AlertDescription className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              Bạn không có quyền truy cập trang Quản trị (chỉ dành cho ADMIN).
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Xin chào, {profile.fullName}!
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Ngân hàng hiện có <strong>{approvedCounts.toLocaleString("vi-VN")}</strong> câu Reading đã duyệt &amp; <strong>{systemVocabTotal.toLocaleString("vi-VN")}</strong> từ vựng hệ thống.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {wrongCount.length > 0 && (
              <RetryWrongButton label={`Làm lại ${wrongCount.length} câu sai`} />
            )}
            <Button asChild>
              <Link href="/exams/new">
                <Plus className="size-4" />
                Tạo đề mới
              </Link>
            </Button>
          </div>
        </div>

        {/* Hàng 1: thống kê luyện đề */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {bestScore > 0 ? "Kỷ lục điểm tổng" : "Kỷ lục Reading"}
              </CardTitle>
              <Award className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="text-2xl font-bold text-primary">
              {bestScore > 0
                ? `${bestScore}/990`
                : bestReadingScore > 0
                  ? `${bestReadingScore}/495`
                  : "—"}
            </CardContent>
          </Card>

          <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Độ chính xác tích lũy
              </CardTitle>
              <Target className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">
                {totalSubmittedCount > 0 ? `${avgAccuracy}%` : "—"}
              </span>
              {totalSubmittedCount > 0 && (
                <span className="text-xs text-muted-foreground">
                  ({totalSubmittedCount} bài)
                </span>
              )}
            </CardContent>
          </Card>

          <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Đề đã lưu
              </CardTitle>
              <ClipboardList className="size-4 text-indigo-600" />
            </CardHeader>
            <CardContent className="text-2xl font-bold">
              {savedExamsCount}
              {inProgressCount > 0 && (
                <span className="ml-2 text-xs font-medium text-amber-700">
                  ({inProgressCount} đang làm)
                </span>
              )}
            </CardContent>
          </Card>

          <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Câu sai cần ôn lại
              </CardTitle>
              <RotateCcw className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent className="text-2xl font-bold text-rose-600">
              {wrongCount.length}
            </CardContent>
          </Card>
        </div>

        {/* Hàng 2: chuỗi ngày học & tiến độ từ vựng */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="py-4 gap-1 border-orange-200 bg-orange-50/75 hover:-translate-y-0.5 hover:shadow-md">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-orange-800">
                Chuỗi ngày học liên tiếp
              </CardTitle>
              <Flame className="size-4 text-orange-500" />
            </CardHeader>
            <CardContent className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-orange-700">
                {studyStreak} ngày
              </span>
              <span className="text-xs text-orange-800/80">
                {studyStreak > 0 ? "Giữ vững phong độ!" : "Học ngay hôm nay"}
              </span>
            </CardContent>
          </Card>

          <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Từ vựng đã thuộc
              </CardTitle>
              <BookText className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-2xl font-bold text-emerald-700">
                {vocabMastered.toLocaleString("vi-VN")}
              </span>
              <Link href="/vocab" className="text-xs font-medium text-primary hover:underline">
                Học tiếp →
              </Link>
            </CardContent>
          </Card>

          <Card className="py-4 gap-1 border-amber-200 bg-amber-50/70 hover:-translate-y-0.5 hover:shadow-md">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-amber-800">
                Từ đến hạn ôn (SRS)
              </CardTitle>
              <Clock className="size-4 text-amber-600" />
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-2xl font-bold text-amber-700">
                {vocabDue}
              </span>
              <Link href="/vocab" className="text-xs font-medium text-amber-800 hover:underline">
                Ôn tập →
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Lượt làm bài gần đây</CardTitle>
                <CardDescription>Nhấn vào từng bài để xem giải thích &amp; script</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/history">
                  Xem tất cả
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {completedAttempts.length === 0 ? (
                <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground space-y-3">
                  <p>Bạn chưa hoàn thành bài luyện tập nào.</p>
                  <Button size="sm" asChild>
                    <Link href="/exams/new">Tạo đề đầu tiên</Link>
                  </Button>
                </div>
              ) : (
                <div className="divide-y">
                  {completedAttempts.map((a) => (
                    <Link
                      key={a.id}
                      href={`/attempts/${a.id}/result`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-muted/40 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="font-medium text-sm">{a.exam.title}</div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-[11px]">
                            {EXAM_TYPE_LABELS[a.exam.type]}
                          </Badge>
                          <span>{EXAM_MODE_LABELS[a.mode]}</span>
                          <span>· {formatDateTimeVN(a.submittedAt)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-sm text-primary">
                          {a.estimatedTotalScore
                            ? `~${a.estimatedTotalScore}/990`
                            : a.readingScore !== null && a.readingTotal > 0
                              ? `~${a.readingScore}/495 (Reading)`
                              : `${a.totalCorrect ?? 0}/${a.totalQuestions} câu`}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Đúng {a.totalCorrect ?? 0}/{a.totalQuestions}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lối tắt luyện thi</CardTitle>
              <CardDescription>Chọn hình thức phù hợp quỹ thời gian</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Button variant="outline" className="w-full justify-between" asChild>
                <Link href="/exams/new?type=FULL_TEST">
                  Đề Reading 100 câu (75 phút)
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-between" asChild>
                <Link href="/exams/new?type=MINI_TEST">
                  Mini Reading (40 / 50 câu)
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-between" asChild>
                <Link href="/exams/new?type=PART_PRACTICE">
                  Luyện Part 5, Part 6, Part 7
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-between" asChild>
                <Link href="/review">
                  Ôn tập theo chủ đề &amp; đoạn văn
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-between" asChild>
                <Link href="/vocab">
                  Học từ vựng, SRS &amp; PDF ({systemVocabTotal.toLocaleString("vi-VN")} từ)
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-between" asChild>
                <Link href="/history">
                  <span className="flex items-center gap-2">
                    <TrendingUp className="size-4" />
                    Biểu đồ tiến bộ
                  </span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
