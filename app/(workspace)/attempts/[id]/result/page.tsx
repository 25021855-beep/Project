import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSignedMediaUrlsBatch } from "@/lib/storage";
import { EXAM_MODE_LABELS, PART_INFO } from "@/lib/toeic";
import { formatDateTimeVN, formatDurationSpent } from "@/lib/utils";
import { ResultReview } from "@/components/study/result-review";
import { RetryWrongButton } from "@/components/exams/retry-wrong-button";
import { StartExamButton } from "@/components/exams/start-exam-button";
import { PrintButton } from "@/components/layout/print-button";

export const dynamic = "force-dynamic";

export default async function AttemptResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireUserPage(`/attempts/${id}/result`);

  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: profile.id },
    include: {
      exam: {
        include: {
          examQuestions: {
            orderBy: { orderIndex: "asc" },
            include: {
              question: {
                include: { group: true },
              },
            },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    notFound();
  }

  if (attempt.status !== "SUBMITTED") {
    redirect(`/attempts/${attempt.id}`);
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const allPaths = attempt.exam.examQuestions.flatMap((eq) => [
    eq.question.group?.audioPath ?? eq.question.audioPath,
    eq.question.group?.imagePath ?? eq.question.imagePath,
  ]);
  const signedMap = await resolveSignedMediaUrlsBatch(allPaths, 3600);

  const partStatsMap = new Map<number, { correct: number; total: number }>();

  const reviewItems = attempt.exam.examQuestions.map((eq) => {
    const q = eq.question;
    const ans = answerMap.get(q.id);
    const isCorrect = Boolean(ans?.isCorrect);

    const stat = partStatsMap.get(q.part) ?? { correct: 0, total: 0 };
    stat.total++;
    if (isCorrect) stat.correct++;
    partStatsMap.set(q.part, stat);

    const audioPath = q.group?.audioPath ?? q.audioPath;
    const imagePath = q.group?.imagePath ?? q.imagePath;

    return {
      questionNumber: eq.questionNumber,
      id: q.id,
      part: q.part,
      prompt: q.prompt,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      correctOption: q.correctOption,
      selectedOption: ans?.selectedOption ?? null,
      isCorrect,
      isFlagged: Boolean(ans?.isFlagged),
      explanation: q.explanation,
      audioScript: q.group?.audioScript ?? q.audioScript ?? null,
      audioUrl: audioPath ? signedMap.get(audioPath) ?? null : null,
      imageUrl: imagePath ? signedMap.get(imagePath) ?? null : null,
      passage: q.group?.passage ?? null,
      passage2: q.group?.passage2 ?? null,
      passage3: q.group?.passage3 ?? null,
      groupTitle: q.group?.title ?? null,
    };
  });

  const partStats = Array.from(partStatsMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([part, stat]) => ({
      part,
      ...stat,
      pct: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
    }));

  const accuracy =
    attempt.totalQuestions > 0
      ? Math.round(((attempt.totalCorrect ?? 0) / attempt.totalQuestions) * 100)
      : 0;
  const wrongCount = attempt.totalQuestions - (attempt.totalCorrect ?? 0);

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/history"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Quay lại lịch sử
            </Link>
            <h1 className="text-2xl font-bold tracking-tight">
              Kết quả: {attempt.exam.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">{EXAM_MODE_LABELS[attempt.mode]}</Badge>
              <span>Nộp lúc {formatDateTimeVN(attempt.submittedAt)}</span>
              <span>· Thời gian làm: {formatDurationSpent(attempt.startedAt, attempt.submittedAt)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <PrintButton label="In kết quả" />
            {wrongCount > 0 && (
              <RetryWrongButton
                attemptId={attempt.id}
                label={`Làm lại ${wrongCount} câu sai`}
                size="sm"
              />
            )}
            <StartExamButton
              examId={attempt.examId}
              mode={attempt.mode}
              forceNew
              label="Làm lại đề này"
              variant="secondary"
            />
          </div>
        </div>

        <Alert>
          <AlertDescription className="flex items-start gap-2 text-xs">
            <Info className="size-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong>Lưu ý:</strong> Điểm quy đổi dưới đây là{" "}
              <strong>điểm ước tính tham khảo</strong> được tính trên server từ tỷ lệ trả lời đúng, không phải bảng quy đổi chính thức của ETS.
            </span>
          </AlertDescription>
        </Alert>

        {attempt.listeningTotal > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="py-4 gap-1 border-primary/40 bg-primary/5">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Tổng điểm ước tính (10–990)
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold text-primary">
                {attempt.estimatedTotalScore ? `~${attempt.estimatedTotalScore}` : "—"}
              </CardContent>
            </Card>

            <Card className="py-4 gap-1">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Listening (ước tính 5–495)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {attempt.listeningScore !== null ? `~${attempt.listeningScore}` : "—"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {attempt.listeningCorrect ?? 0}/{attempt.listeningTotal} câu đúng
                </div>
              </CardContent>
            </Card>

            <Card className="py-4 gap-1">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Reading (ước tính 5–495)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {attempt.readingScore !== null ? `~${attempt.readingScore}` : "—"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {attempt.readingCorrect ?? 0}/{attempt.readingTotal} câu đúng
                </div>
              </CardContent>
            </Card>

            <Card className="py-4 gap-1">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Độ chính xác chung
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-700">{accuracy}%</div>
                <div className="text-xs text-muted-foreground">
                  {attempt.totalCorrect ?? 0}/{attempt.totalQuestions} câu đúng
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="py-4 gap-1 border-primary/40 bg-primary/5">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Điểm Reading ước tính (5–495)
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold text-primary">
                {attempt.readingScore !== null ? `~${attempt.readingScore}` : "—"}
              </CardContent>
            </Card>

            <Card className="py-4 gap-1">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Số câu đúng
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {attempt.totalCorrect ?? 0}/{attempt.totalQuestions}
                </div>
                <div className="text-xs text-muted-foreground">
                  Sai / bỏ trống: {wrongCount} câu
                </div>
              </CardContent>
            </Card>

            <Card className="py-4 gap-1">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Độ chính xác
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-700">{accuracy}%</div>
                <div className="text-xs text-muted-foreground">
                  Hoàn thành phần Reading
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Phân tích theo từng Part</CardTitle>
            <CardDescription>Đúng / tổng số câu và tỷ lệ chính xác</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {partStats.map((ps) => (
              <div key={ps.part} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{PART_INFO[ps.part]?.name}</span>
                  <span className="font-semibold">
                    {ps.correct}/{ps.total} ({ps.pct}%)
                  </span>
                </div>
                <Progress value={ps.pct} />
              </div>
            ))}
          </CardContent>
        </Card>

        <ResultReview items={reviewItems} />
      </div>
    </AppShell>
  );
}
