import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { ExamsBrowser, type SavedExamCardItem } from "@/components/exams/exams-browser";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function serializeExams(
  exams: Awaited<ReturnType<typeof fetchUserExams>>
): SavedExamCardItem[] {
  const nowMs = Date.now();
  return exams.map((exam) => {
    const latest = exam.attempts[0] ?? null;
    return {
      id: exam.id,
      title: exam.title,
      type: exam.type,
      mode: exam.mode,
      difficultyFilter: exam.difficultyFilter,
      partFilters: exam.partFilters,
      durationMinutes: exam.durationMinutes,
      totalQuestions: exam.totalQuestions,
      createdAtIso: exam.createdAt.toISOString(),
      attemptsCount: exam._count.attempts,
      latestAttempt: latest
        ? {
            id: latest.id,
            status: latest.status,
            isActive:
              latest.status === "IN_PROGRESS" && latest.expiresAt.getTime() > nowMs,
            estimatedTotalScore: latest.estimatedTotalScore,
            readingScore: latest.readingScore,
            readingTotal: latest.readingTotal,
            totalCorrect: latest.totalCorrect,
          }
        : null,
    };
  });
}

function fetchUserExams(userId: string) {
  return prisma.exam.findMany({
    where: { userId },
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
}

export default async function ExamsPage() {
  const profile = await requireUserPage("/exams");
  const exams = await fetchUserExams(profile.id);
  const serialized = serializeExams(exams);

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Đề thi đã lưu</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Tìm kiếm, lọc, đổi tên, làm lại hoặc xóa các đề thi bạn đã tạo.
            </p>
          </div>
          <Button asChild>
            <Link href="/exams/new">
              <Plus className="size-4" />
              Tự động tạo đề mới
            </Link>
          </Button>
        </div>

        <ExamsBrowser exams={serialized} />
      </div>
    </AppShell>
  );
}
