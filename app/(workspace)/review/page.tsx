import { AppShell } from "@/components/layout/app-shell";
import {
  ReviewHub,
  type ReviewTotals,
  type TopicSummaryItem,
} from "@/components/review/review-hub";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_PARTS } from "@/lib/toeic";

export const dynamic = "force-dynamic";

type BankTopicPartRow = {
  topic: string;
  part: number;
  cnt: bigint;
};

type BankGroupRow = {
  topic: string;
  cnt: bigint;
};

type UserTopicRow = {
  topic: string;
  done_count: bigint;
  correct_count: bigint;
  wrong_count: bigint;
  flagged_count: bigint;
  done_groups: bigint;
};

const VALID_SCOPES = new Set(["DONE", "WRONG", "FLAGGED", "ALL"]);

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; scope?: string; part?: string }>;
}) {
  const profile = await requireUserPage("/review");
  const sp = await searchParams;
  const activeParts = [...ACTIVE_PARTS];

  const [bankByTopicPart, bankGroupsByTopic, userStatsByTopic, inProgressRows] =
    await Promise.all([
      prisma.$queryRaw<BankTopicPartRow[]>`
        SELECT topic, part, COUNT(*)::bigint AS cnt
        FROM "questions"
        WHERE status = 'APPROVED'
          AND part = ANY(${activeParts}::int[])
        GROUP BY topic, part
      `,
      prisma.$queryRaw<BankGroupRow[]>`
        SELECT topic, COUNT(*)::bigint AS cnt
        FROM "question_groups"
        WHERE status = 'APPROVED'
          AND part = ANY(${activeParts}::int[])
        GROUP BY topic
      `,
      prisma.$queryRaw<UserTopicRow[]>`
        WITH ranked AS (
          SELECT
            aa.question_id,
            q.topic,
            q.group_id,
            aa.is_correct,
            ROW_NUMBER() OVER (
              PARTITION BY aa.question_id
              ORDER BY a.submitted_at DESC NULLS LAST, aa.id DESC
            ) AS rn,
            BOOL_OR(aa.is_flagged) OVER (PARTITION BY aa.question_id) AS ever_flagged
          FROM "attempt_answers" aa
          JOIN "attempts" a ON a.id = aa.attempt_id
          JOIN "questions" q ON q.id = aa.question_id
          WHERE a.user_id = ${profile.id}::uuid
            AND a.status = 'SUBMITTED'
            AND q.status = 'APPROVED'
            AND q.part = ANY(${activeParts}::int[])
        )
        SELECT
          topic,
          COUNT(*)::bigint AS done_count,
          SUM(CASE WHEN is_correct = true THEN 1 ELSE 0 END)::bigint AS correct_count,
          SUM(CASE WHEN is_correct = false THEN 1 ELSE 0 END)::bigint AS wrong_count,
          SUM(CASE WHEN ever_flagged = true THEN 1 ELSE 0 END)::bigint AS flagged_count,
          COUNT(DISTINCT group_id)::bigint AS done_groups
        FROM ranked
        WHERE rn = 1
        GROUP BY topic
      `,
      prisma.examQuestion.findMany({
        where: {
          exam: {
            attempts: {
              some: {
                userId: profile.id,
                status: "IN_PROGRESS",
                expiresAt: { gt: new Date() },
              },
            },
          },
        },
        select: { questionId: true },
        distinct: ["questionId"],
      }),
    ]);

  const map = new Map<string, TopicSummaryItem>();

  const ensure = (topic: string): TopicSummaryItem => {
    let item = map.get(topic);
    if (!item) {
      item = {
        topic,
        bankTotal: 0,
        bankGroups: 0,
        p5Bank: 0,
        p6Bank: 0,
        p7Bank: 0,
        doneCount: 0,
        correctCount: 0,
        wrongCount: 0,
        flaggedCount: 0,
        doneGroups: 0,
        accuracy: 0,
      };
      map.set(topic, item);
    }
    return item;
  };

  for (const r of bankByTopicPart) {
    const item = ensure(r.topic);
    const c = Number(r.cnt);
    item.bankTotal += c;
    if (r.part === 5) item.p5Bank += c;
    if (r.part === 6) item.p6Bank += c;
    if (r.part === 7) item.p7Bank += c;
  }

  for (const r of bankGroupsByTopic) {
    ensure(r.topic).bankGroups = Number(r.cnt);
  }

  for (const r of userStatsByTopic) {
    const item = ensure(r.topic);
    item.doneCount = Number(r.done_count);
    item.correctCount = Number(r.correct_count);
    item.wrongCount = Number(r.wrong_count);
    item.flaggedCount = Number(r.flagged_count);
    item.doneGroups = Number(r.done_groups);
    item.accuracy =
      item.doneCount > 0 ? Math.round((item.correctCount / item.doneCount) * 100) : 0;
  }

  const topicSummaries = Array.from(map.values()).sort((a, b) => {
    // Ưu tiên chủ đề đã làm hoặc có câu sai lên trước
    if (b.doneCount !== a.doneCount) return b.doneCount - a.doneCount;
    return b.bankTotal - a.bankTotal;
  });

  const totals: ReviewTotals = topicSummaries.reduce(
    (acc, t) => ({
      totalBank: acc.totalBank + t.bankTotal,
      totalGroups: acc.totalGroups + t.bankGroups,
      totalDone: acc.totalDone + t.doneCount,
      totalCorrect: acc.totalCorrect + t.correctCount,
      totalWrong: acc.totalWrong + t.wrongCount,
      totalFlagged: acc.totalFlagged + t.flaggedCount,
      totalDoneGroups: acc.totalDoneGroups + t.doneGroups,
      excludedInProgressCount: acc.excludedInProgressCount,
    }),
    {
      totalBank: 0,
      totalGroups: 0,
      totalDone: 0,
      totalCorrect: 0,
      totalWrong: 0,
      totalFlagged: 0,
      totalDoneGroups: 0,
      excludedInProgressCount: inProgressRows.length,
    }
  );

  const initialTopic =
    sp.topic && map.has(sp.topic.trim()) ? sp.topic.trim() : "";
  const rawScope = (sp.scope || "DONE").toUpperCase();
  const initialScope = (
    VALID_SCOPES.has(rawScope) ? rawScope : "DONE"
  ) as "DONE" | "WRONG" | "FLAGGED" | "ALL";
  const initialPart =
    sp.part && ["5", "6", "7"].includes(sp.part) ? sp.part : "";

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ReviewHub
          topicSummaries={topicSummaries}
          totals={totals}
          initialTopic={initialTopic}
          initialScope={initialScope}
          initialPart={initialPart}
        />
      </div>
    </AppShell>
  );
}
