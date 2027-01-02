import { AppShell } from "@/components/layout/app-shell";
import { ExamGeneratorForm } from "@/components/exams/exam-generator-form";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_PARTS } from "@/lib/toeic";

export const dynamic = "force-dynamic";

export default async function NewExamPage() {
  const profile = await requireUserPage("/exams/new");
  const activeParts = [...ACTIVE_PARTS];

  const [counts, topicRows] = await Promise.all([
    prisma.question.groupBy({
      by: ["part"],
      where: {
        status: "APPROVED",
        part: { in: activeParts },
      },
      _count: { _all: true },
    }),
    prisma.question.groupBy({
      by: ["topic"],
      where: {
        status: "APPROVED",
        part: { in: activeParts },
      },
      _count: { _all: true },
      orderBy: { topic: "asc" },
    }),
  ]);

  const approvedByPart: Record<number, number> = {};
  for (const p of ACTIVE_PARTS) approvedByPart[p] = 0;
  for (const c of counts) {
    approvedByPart[c.part] = c._count._all;
  }

  const topics = topicRows.map((t) => ({
    name: t.topic,
    count: t._count._all,
  }));

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tự động tạo đề Reading</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Chọn đáp án đúng (Part 5) và đọc đoạn văn &amp; chọn đáp án đúng (Part 6, 7). Hệ thống chỉ lấy câu đã duyệt, giữ nguyên từng đoạn văn và ưu tiên câu bạn chưa làm.
          </p>
        </div>
        <ExamGeneratorForm approvedByPart={approvedByPart} topics={topics} />
      </div>
    </AppShell>
  );
}
