import Link from "next/link";
import { Plus, Clock, FileText } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DIFFICULTY_LABELS, EXAM_MODE_LABELS, EXAM_TYPE_LABELS } from "@/lib/toeic";
import { formatDateTimeVN } from "@/lib/utils";
import { StartExamButton } from "@/components/exams/start-exam-button";
import { DeleteExamButton } from "@/components/exams/delete-exam-button";

export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  const profile = await requireUserPage("/exams");

  const exams = await prisma.exam.findMany({
    where: { userId: profile.id },
    include: {
      attempts: {
        orderBy: { startedAt: "desc" },
        take: 1,
        select: {
          id: true,
          status: true,
          expiresAt: true,
          estimatedTotalScore: true,
          readingScore: true,
          readingTotal: true,
          totalCorrect: true,
        },
      },
      _count: { select: { attempts: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Đề thi đã lưu</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Mọi đề thi bạn tạo đều được lưu lại để làm tiếp hoặc làm lại bất cứ lúc nào.
            </p>
          </div>
          <Button asChild>
            <Link href="/exams/new">
              <Plus className="size-4" />
              Tự động tạo đề mới
            </Link>
          </Button>
        </div>

        {exams.length === 0 ? (
          <Card className="py-12 text-center">
            <CardContent className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Bạn chưa tạo đề thi nào. Hãy bắt đầu tạo Full Test, Mini Test hoặc luyện theo Part.
              </p>
              <Button asChild>
                <Link href="/exams/new">Tạo đề ngay</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {exams.map((exam) => {
              const latest = exam.attempts[0];
              const isInProgress =
                latest &&
                latest.status === "IN_PROGRESS" &&
                latest.expiresAt > new Date();

              return (
                <Card key={exam.id} className="justify-between">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <Badge variant="default">
                        {EXAM_TYPE_LABELS[exam.type]}
                      </Badge>
                      <Badge variant="outline">
                        {EXAM_MODE_LABELS[exam.mode]}
                      </Badge>
                      {exam.difficultyFilter && (
                        <Badge variant="secondary">
                          {DIFFICULTY_LABELS[exam.difficultyFilter]}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-base">{exam.title}</CardTitle>
                    <CardDescription>
                      Tạo lúc {formatDateTimeVN(exam.createdAt)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <FileText className="size-3.5" />
                        {exam.totalQuestions} câu
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {exam.durationMinutes} phút
                      </span>
                    </div>
                    <div>
                      Part: {exam.partFilters.map((p) => `P${p}`).join(", ")} ·{" "}
                      {exam._count.attempts} lượt làm
                    </div>
                    {latest?.status === "SUBMITTED" && (
                      <div className="font-medium text-primary">
                        Lần gần nhất:{" "}
                        {latest.estimatedTotalScore
                          ? `~${latest.estimatedTotalScore}/990`
                          : latest.readingScore !== null && latest.readingTotal > 0
                            ? `~${latest.readingScore}/495 (Reading)`
                            : `${latest.totalCorrect ?? 0}/${exam.totalQuestions} câu`}
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="flex flex-wrap gap-2">
                    {isInProgress ? (
                      <Button size="sm" asChild>
                        <Link href={`/attempts/${latest.id}`}>Tiếp tục làm</Link>
                      </Button>
                    ) : (
                      <StartExamButton
                        examId={exam.id}
                        mode={exam.mode}
                        forceNew
                        label={exam._count.attempts > 0 ? "Làm lại" : "Bắt đầu làm"}
                      />
                    )}
                    {latest?.status === "SUBMITTED" && (
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/attempts/${latest.id}/result`}>
                          Xem kết quả
                        </Link>
                      </Button>
                    )}
                    <DeleteExamButton examId={exam.id} examTitle={exam.title} />
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
