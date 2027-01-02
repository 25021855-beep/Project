import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EXAM_MODE_LABELS, EXAM_TYPE_LABELS, LISTENING_ENABLED } from "@/lib/toeic";
import { formatDateTimeVN, formatDateVN } from "@/lib/utils";
import { ProgressCharts } from "@/components/study/progress-charts";
import { RetryWrongButton } from "@/components/exams/retry-wrong-button";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const profile = await requireUserPage("/history");

  const [attempts, latestPerQuestion, partStatsRows] = await Promise.all([
    prisma.attempt.findMany({
      where: { userId: profile.id },
      include: {
        exam: { select: { title: true, type: true } },
      },
      orderBy: { startedAt: "desc" },
    }),
    prisma.attemptAnswer.findMany({
      where: {
        attempt: { userId: profile.id, status: "SUBMITTED" },
        question: { status: "APPROVED" },
      },
      orderBy: { attempt: { submittedAt: "desc" } },
      select: { questionId: true, isCorrect: true },
      distinct: ["questionId"],
    }),
    prisma.$queryRaw<Array<{ part: number; total: bigint; correct: bigint }>>`
      SELECT q.part,
             COUNT(*)::bigint AS total,
             SUM(CASE WHEN aa.is_correct THEN 1 ELSE 0 END)::bigint AS correct
      FROM "attempt_answers" aa
      JOIN "attempts" a ON a.id = aa.attempt_id
      JOIN "questions" q ON q.id = aa.question_id
      WHERE a.user_id = ${profile.id}::uuid
        AND a.status = 'SUBMITTED'
      GROUP BY q.part
      ORDER BY q.part ASC
    `,
  ]);

  const wrongAnswers = latestPerQuestion.filter((r) => r.isCorrect === false);

  const submittedChronological = attempts
    .filter(
      (a) =>
        a.status === "SUBMITTED" &&
        (a.readingScore !== null || a.estimatedTotalScore !== null)
    )
    .reverse();

  const scoreData = submittedChronological.map((a, idx) => ({
    label: `#${idx + 1} (${formatDateVN(a.submittedAt).slice(0, 5)})`,
    total: a.estimatedTotalScore,
    listening: a.listeningScore,
    reading: a.readingScore,
  }));

  const partData = partStatsRows.map((row) => {
    const total = Number(row.total);
    const correct = Number(row.correct);
    return {
      part: `Part ${row.part}`,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
      correct,
      total,
    };
  });

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Lịch sử & Biểu đồ tiến bộ
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {LISTENING_ENABLED
                ? "Theo dõi quá trình luyện tập, điểm ước tính 10–990 và ôn lại toàn bộ câu sai."
                : "Theo dõi quá trình luyện tập, điểm Reading ước tính 5–495 và ôn lại toàn bộ câu sai."}
            </p>
          </div>
          {wrongAnswers.length > 0 && (
            <RetryWrongButton
              label={`Làm lại ${wrongAnswers.length} câu sai`}
              variant="default"
            />
          )}
        </div>

        <ProgressCharts scoreData={scoreData} partData={partData} />

        <Card className="py-4">
          <CardHeader className="px-5">
            <CardTitle className="text-base">Lịch sử làm bài ({attempts.length})</CardTitle>
            <CardDescription>
              Bao gồm bài đã nộp và bài đang làm dở
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            {attempts.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                Bạn chưa có lượt làm bài nào.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Đề thi</TableHead>
                    <TableHead>Loại</TableHead>
                    <TableHead>Chế độ</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Kết quả</TableHead>
                    <TableHead>Thời gian</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attempts.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium max-w-xs truncate">
                        {a.exam.title}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {EXAM_TYPE_LABELS[a.exam.type]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {EXAM_MODE_LABELS[a.mode]}
                      </TableCell>
                      <TableCell>
                        {a.status === "SUBMITTED" ? (
                          <Badge variant="success">Đã nộp</Badge>
                        ) : (
                          <Badge variant="warning">Đang làm</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm font-semibold">
                        {a.status === "SUBMITTED" ? (
                          a.estimatedTotalScore ? (
                            <span className="text-primary">
                              ~{a.estimatedTotalScore}/990 ({a.totalCorrect ?? 0}/
                              {a.totalQuestions})
                            </span>
                          ) : a.readingScore !== null && a.readingTotal > 0 ? (
                            <span className="text-primary">
                              ~{a.readingScore}/495 ({a.totalCorrect ?? 0}/
                              {a.totalQuestions})
                            </span>
                          ) : (
                            <span>
                              {a.totalCorrect ?? 0}/{a.totalQuestions} câu
                            </span>
                          )
                        ) : (
                          <span className="text-muted-foreground font-normal">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTimeVN(a.submittedAt ?? a.startedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link
                            href={
                              a.status === "SUBMITTED"
                                ? `/attempts/${a.id}/result`
                                : `/attempts/${a.id}`
                            }
                          >
                            {a.status === "SUBMITTED" ? "Xem chi tiết" : "Tiếp tục"}
                            <ArrowRight className="size-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
