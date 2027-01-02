import { AppShell } from "@/components/layout/app-shell";
import { AdminConsole, type BankItem } from "@/components/admin/admin-console";
import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_PARTS } from "@/lib/toeic";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const profile = await requireAdminPage();
  const activePartList = [...ACTIVE_PARTS];

  // Chỉ lấy đúng 20 dòng cho trang 1 + tổng số THẬT bằng count() song song (siêu nhẹ, không kéo 200 record nặng!)
  const [groupedCounts, singleCount, groupCount, singles] = await Promise.all([
    prisma.question.groupBy({
      by: ["part", "status"],
      where: { part: { in: activePartList } },
      _count: { _all: true },
    }),
    prisma.question.count({
      where: { groupId: null, part: { in: activePartList } },
    }),
    prisma.questionGroup.count({
      where: { part: { in: activePartList } },
    }),
    prisma.question.findMany({
      where: { groupId: null, part: { in: activePartList } },
      orderBy: [{ part: "asc" }, { createdAt: "desc" }],
      take: 20,
    }),
  ]);

  let groups: Awaited<
    ReturnType<
      typeof prisma.questionGroup.findMany<{
        include: { questions: true };
      }>
    >
  > = [];

  if (singles.length < 20) {
    groups = await prisma.questionGroup.findMany({
      where: { part: { in: activePartList } },
      include: { questions: { orderBy: { orderInGroup: "asc" } } },
      orderBy: [{ part: "asc" }, { createdAt: "desc" }],
      take: 20 - singles.length,
    });
  }

  let totalQuestions = 0;
  let approvedQuestions = 0;
  let draftQuestions = 0;
  const byPart: Record<number, { approved: number; draft: number }> = {};
  for (const p of ACTIVE_PARTS) byPart[p] = { approved: 0, draft: 0 };

  for (const row of groupedCounts) {
    totalQuestions += row._count._all;
    if (row.status === "APPROVED") {
      approvedQuestions += row._count._all;
      if (byPart[row.part]) byPart[row.part].approved += row._count._all;
    } else {
      draftQuestions += row._count._all;
      if (byPart[row.part]) byPart[row.part].draft += row._count._all;
    }
  }

  const initialItems: BankItem[] = [
    ...singles.map((q) => ({
      kind: "single" as const,
      id: q.id,
      part: q.part,
      title: q.prompt,
      topic: q.topic,
      difficulty: q.difficulty,
      status: q.status,
      questionCount: 1,
      hasAudio: Boolean(q.audioPath),
      hasImage: Boolean(q.imagePath),
      createdAt: q.createdAt.toISOString(),
      data: {
        id: q.id,
        part: q.part,
        topic: q.topic,
        difficulty: q.difficulty,
        status: q.status,
        prompt: q.prompt,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctOption: q.correctOption as "A" | "B" | "C" | "D",
        explanation: q.explanation,
        audioPath: q.audioPath,
        imagePath: q.imagePath,
        audioScript: q.audioScript,
      },
    })),
    ...groups.map((g) => ({
      kind: "group" as const,
      id: g.id,
      part: g.part,
      title: g.title,
      topic: g.topic,
      difficulty: g.difficulty,
      status: g.status,
      questionCount: g.questions.length,
      hasAudio: Boolean(g.audioPath),
      hasImage: Boolean(g.imagePath),
      createdAt: g.createdAt.toISOString(),
      data: {
        id: g.id,
        part: g.part,
        title: g.title,
        topic: g.topic,
        difficulty: g.difficulty,
        status: g.status,
        audioPath: g.audioPath,
        imagePath: g.imagePath,
        passage: g.passage,
        passage2: g.passage2,
        passage3: g.passage3,
        audioScript: g.audioScript,
        questions: g.questions.map((q) => ({
          id: q.id,
          orderInGroup: q.orderInGroup,
          prompt: q.prompt,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD ?? "",
          correctOption: q.correctOption as "A" | "B" | "C" | "D",
          explanation: q.explanation,
        })),
      },
    })),
  ];

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <AdminConsole
          stats={{
            totalQuestions,
            approvedQuestions,
            draftQuestions,
            byPart,
          }}
          initialItems={initialItems}
          initialTotal={singleCount + groupCount}
        />
      </div>
    </AppShell>
  );
}
