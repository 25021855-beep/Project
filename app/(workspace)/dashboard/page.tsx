import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  ClipboardList,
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

  const [completedAttempts, inProgressCount, savedExamsCount, latestPerQuestion, approvedCounts] =
    await Promise.all([
      prisma.attempt.findMany({
        where: { userId: profile.id, status: "SUBMITTED" },
        include: { exam: { select: { title: true, type: true } } },
        orderBy: { submittedAt: "desc" },
        take: 5,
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
    ]);

  const wrongCount = latestPerQuestion.filter((r) => r.isCorrect === false);

  const bestReadingScore = completedAttempts.reduce(
    (max, a) =>
      a.readingScore && a.readingScore > max ? a.readingScore : max,
    0
  );
  const bestScore = completedAttempts.reduce(
    (max, a) =>
      a.estimatedTotalScore && a.estimatedTotalScore > max
        ? a.estimatedTotalScore
        : max,
    0
  );

  const totalAnsweredAll = completedAttempts.reduce(
    (sum, a) => sum + (a.totalQuestions || 0),
    0
  );
  const totalCorrectAll = completedAttempts.reduce(
    (sum, a) => sum + (a.totalCorrect || 0),
    0
  );
  const avgAccuracy =
    totalAnsweredAll > 0
      ? Math.round((totalCorrectAll / totalAnsweredAll) * 100)
      : 0;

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
              Ngân hàng hiện có <strong>{approvedCounts}</strong> câu hỏi đã duyệt sẵn sàng tạo đề.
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="py-4 gap-1">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {bestScore > 0 ? "Điểm tổng cao nhất" : "Điểm Reading cao nhất"}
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

          <Card className="py-4 gap-1">
            <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Độ chính xác gần đây
              </CardTitle>
              <Target className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent className="text-2xl font-bold">
              {completedAttempts.length > 0 ? `${avgAccuracy}%` : "—"}
            </CardContent>
          </Card>

          <Card className="py-4 gap-1">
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

          <Card className="py-4 gap-1">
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

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Lượt làm bài gần đây</CardTitle>
                <CardDescription>Nhấn vào từng bài để xem giải thích & script</CardDescription>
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
                <Link href="/vocab">
                  Học từ vựng, Game &amp; PDF (15.000 từ)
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
