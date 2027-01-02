import { NextRequest, NextResponse } from "next/server";
import { Prisma, type Difficulty } from "@prisma/client";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_PARTS } from "@/lib/toeic";
import { parsePositiveInt } from "@/lib/utils";

type ReviewScope = "DONE" | "WRONG" | "FLAGGED" | "ALL";

type HistoryRow = {
  question_id: string;
  selected_option: string | null;
  is_correct: boolean | null;
  is_flagged: boolean;
  submitted_at: Date | null;
  attempt_count: bigint;
};

type QuestionHistoryMeta = {
  lastSelectedOption: string | null;
  lastIsCorrect: boolean | null;
  lastIsFlagged: boolean;
  lastAttemptedAt: string | null;
  attemptCount: number;
};

const VALID_SCOPES = new Set<string>(["DONE", "WRONG", "FLAGGED", "ALL"]);
const VALID_DIFFICULTIES = new Set<string>(["EASY", "MEDIUM", "HARD"]);

export async function GET(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const sp = request.nextUrl.searchParams;

    const topic = sp.get("topic")?.trim() || "";
    const rawScope = (sp.get("scope") || "DONE").toUpperCase();
    const scope: ReviewScope = VALID_SCOPES.has(rawScope)
      ? (rawScope as ReviewScope)
      : "DONE";
    const partParam = sp.get("part")?.trim() || "";
    const rawDiff = (sp.get("difficulty") || "").toUpperCase();
    const difficulty: Difficulty | null = VALID_DIFFICULTIES.has(rawDiff)
      ? (rawDiff as Difficulty)
      : null;
    const search = sp.get("search")?.trim() || "";
    const page = parsePositiveInt(sp.get("page"), 1, 1, 10_000);
    const pageSize = parsePositiveInt(sp.get("pageSize"), 10, 1, 30);

    const activePartList = [...ACTIVE_PARTS];
    const requestedPart =
      partParam && ["5", "6", "7", "1", "2", "3", "4"].includes(partParam)
        ? Number(partParam)
        : null;
    const partFilter =
      requestedPart !== null && activePartList.includes(requestedPart)
        ? requestedPart
        : null;

    // BẢO MẬT: Loại trừ mọi câu hỏi đang nằm trong lượt làm bài IN_PROGRESS còn hạn
    // để đảm bảo không lộ đáp án khi đang thi.
    const [inProgressRows, historyRows] = await Promise.all([
      prisma.examQuestion.findMany({
        where: {
          exam: {
            attempts: {
              some: {
                userId: user.id,
                status: "IN_PROGRESS",
                expiresAt: { gt: new Date() },
              },
            },
          },
        },
        select: { questionId: true },
        distinct: ["questionId"],
      }),
      prisma.$queryRaw<HistoryRow[]>`
        WITH ranked AS (
          SELECT
            aa.question_id,
            aa.selected_option,
            aa.is_correct,
            aa.is_flagged,
            a.submitted_at,
            ROW_NUMBER() OVER (PARTITION BY aa.question_id ORDER BY a.submitted_at DESC NULLS LAST, aa.id DESC) AS rn,
            COUNT(*) OVER (PARTITION BY aa.question_id) AS attempt_count,
            BOOL_OR(aa.is_flagged) OVER (PARTITION BY aa.question_id) AS ever_flagged
          FROM "attempt_answers" aa
          JOIN "attempts" a ON a.id = aa.attempt_id
          WHERE a.user_id = ${user.id}::uuid
            AND a.status = 'SUBMITTED'
        )
        SELECT
          question_id,
          selected_option,
          is_correct,
          ever_flagged AS is_flagged,
          submitted_at,
          attempt_count
        FROM ranked
        WHERE rn = 1
      `,
    ]);

    const excludedInProgressIds = inProgressRows.map((r) => r.questionId);
    const excludedSet = new Set(excludedInProgressIds);

    const historyMap = new Map<string, QuestionHistoryMeta>();
    const doneIds: string[] = [];
    const wrongIds: string[] = [];
    const flaggedIds: string[] = [];

    for (const row of historyRows) {
      if (excludedSet.has(row.question_id)) continue;
      const meta: QuestionHistoryMeta = {
        lastSelectedOption: row.selected_option,
        lastIsCorrect: row.is_correct,
        lastIsFlagged: Boolean(row.is_flagged),
        lastAttemptedAt: row.submitted_at ? row.submitted_at.toISOString() : null,
        attemptCount: Number(row.attempt_count),
      };
      historyMap.set(row.question_id, meta);
      doneIds.push(row.question_id);
      if (row.is_correct === false) wrongIds.push(row.question_id);
      if (row.is_flagged) flaggedIds.push(row.question_id);
    }

    const scopeIds =
      scope === "DONE"
        ? doneIds
        : scope === "WRONG"
          ? wrongIds
          : scope === "FLAGGED"
            ? flaggedIds
            : null;

    if (scopeIds !== null && scopeIds.length === 0) {
      return NextResponse.json({
        items: [],
        totalUnits: 0,
        totalQuestionsMatched: 0,
        page,
        pageSize,
        excludedInProgressCount: excludedInProgressIds.length,
      });
    }

    const singleWhere: Prisma.QuestionWhereInput = {
      groupId: null,
      status: "APPROVED",
      part: partFilter ?? { in: activePartList },
      ...(topic ? { topic } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(excludedInProgressIds.length > 0
        ? { id: { notIn: excludedInProgressIds } }
        : {}),
    };

    if (scopeIds !== null) {
      singleWhere.id = {
        in: scopeIds,
      };
    }

    if (search) {
      singleWhere.OR = [
        { prompt: { contains: search, mode: "insensitive" } },
        { explanation: { contains: search, mode: "insensitive" } },
        { optionA: { contains: search, mode: "insensitive" } },
        { optionB: { contains: search, mode: "insensitive" } },
        { optionC: { contains: search, mode: "insensitive" } },
        { optionD: { contains: search, mode: "insensitive" } },
      ];
    }

    const groupQuestionFilter: Prisma.QuestionWhereInput = {
      status: "APPROVED",
      ...(scopeIds !== null ? { id: { in: scopeIds } } : {}),
      ...(excludedInProgressIds.length > 0
        ? { id: { ...(scopeIds !== null ? { in: scopeIds } : {}), notIn: excludedInProgressIds } }
        : {}),
    };

    const groupWhere: Prisma.QuestionGroupWhereInput = {
      status: "APPROVED",
      part: partFilter ?? { in: activePartList },
      ...(topic ? { topic } : {}),
      ...(difficulty ? { difficulty } : {}),
      questions: { some: groupQuestionFilter },
    };

    if (search) {
      groupWhere.AND = [
        {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { passage: { contains: search, mode: "insensitive" } },
            { passage2: { contains: search, mode: "insensitive" } },
            { passage3: { contains: search, mode: "insensitive" } },
            {
              questions: {
                some: {
                  OR: [
                    { prompt: { contains: search, mode: "insensitive" } },
                    { explanation: { contains: search, mode: "insensitive" } },
                  ],
                },
              },
            },
          ],
        },
      ];
    }

    // Đếm tổng đơn vị (mỗi câu Part 5 = 1 đơn vị, mỗi đoạn văn Part 6/7 = 1 đơn vị nguyên vẹn)
    const [singleCount, groupCount, groupMatchedQuestionCount] = await Promise.all([
      partFilter !== null && partFilter !== 5
        ? Promise.resolve(0)
        : prisma.question.count({ where: singleWhere }),
      partFilter === 5
        ? Promise.resolve(0)
        : prisma.questionGroup.count({ where: groupWhere }),
      partFilter === 5
        ? Promise.resolve(0)
        : prisma.question.count({
            where: {
              ...groupQuestionFilter,
              groupId: { not: null },
              part: partFilter ?? { in: activePartList },
              ...(topic ? { topic } : {}),
              ...(difficulty ? { difficulty } : {}),
              group: search ? groupWhere : undefined,
            },
          }),
    ]);

    const totalUnits = singleCount + groupCount;
    const totalQuestionsMatched = singleCount + groupMatchedQuestionCount;
    const offset = (page - 1) * pageSize;

    const singleSkip = Math.min(offset, singleCount);
    const singleTake =
      partFilter !== null && partFilter !== 5
        ? 0
        : offset >= singleCount
          ? 0
          : Math.min(pageSize, singleCount - offset);

    const remainingSlots = pageSize - singleTake;
    const groupSkip = Math.max(0, offset - singleCount);
    const groupTake =
      partFilter === 5 || remainingSlots <= 0
        ? 0
        : Math.min(remainingSlots, Math.max(0, groupCount - groupSkip));

    const [singles, groups] = await Promise.all([
      singleTake > 0
        ? prisma.question.findMany({
            where: singleWhere,
            orderBy: [{ part: "asc" }, { difficulty: "asc" }, { createdAt: "desc" }],
            skip: singleSkip,
            take: singleTake,
            select: {
              id: true,
              part: true,
              topic: true,
              difficulty: true,
              prompt: true,
              optionA: true,
              optionB: true,
              optionC: true,
              optionD: true,
              correctOption: true,
              explanation: true,
            },
          })
        : Promise.resolve([]),
      groupTake > 0
        ? prisma.questionGroup.findMany({
            where: groupWhere,
            orderBy: [{ part: "asc" }, { difficulty: "asc" }, { createdAt: "desc" }],
            skip: groupSkip,
            take: groupTake,
            select: {
              id: true,
              part: true,
              title: true,
              topic: true,
              difficulty: true,
              passage: true,
              passage2: true,
              passage3: true,
              questions: {
                where: {
                  status: "APPROVED",
                  ...(excludedInProgressIds.length > 0
                    ? { id: { notIn: excludedInProgressIds } }
                    : {}),
                },
                orderBy: { orderInGroup: "asc" },
                select: {
                  id: true,
                  orderInGroup: true,
                  part: true,
                  prompt: true,
                  optionA: true,
                  optionB: true,
                  optionC: true,
                  optionD: true,
                  correctOption: true,
                  explanation: true,
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const items = [
      ...singles.map((q) => {
        const meta = historyMap.get(q.id);
        return {
          kind: "single" as const,
          unitKey: `s-${q.id}`,
          part: q.part,
          topic: q.topic,
          difficulty: q.difficulty,
          groupId: null,
          groupTitle: null,
          passage: null,
          passage2: null,
          passage3: null,
          questions: [
            {
              id: q.id,
              orderInGroup: 1,
              part: q.part,
              prompt: q.prompt,
              optionA: q.optionA,
              optionB: q.optionB,
              optionC: q.optionC,
              optionD: q.optionD,
              correctOption: q.correctOption,
              explanation: q.explanation,
              matchedFilter: true,
              lastSelectedOption: meta?.lastSelectedOption ?? null,
              lastIsCorrect: meta?.lastIsCorrect ?? null,
              lastIsFlagged: meta?.lastIsFlagged ?? false,
              lastAttemptedAt: meta?.lastAttemptedAt ?? null,
              attemptCount: meta?.attemptCount ?? 0,
            },
          ],
        };
      }),
      ...groups.map((g) => {
        const scopeSet = scopeIds ? new Set(scopeIds) : null;
        return {
          kind: "group" as const,
          unitKey: `g-${g.id}`,
          part: g.part,
          topic: g.topic,
          difficulty: g.difficulty,
          groupId: g.id,
          groupTitle: g.title,
          passage: g.passage,
          passage2: g.passage2,
          passage3: g.passage3,
          // Giữ toàn bộ câu hỏi của đoạn văn để học viên đọc hiểu liền mạch;
          // đánh dấu matchedFilter để biết câu nào khớp trực tiếp bộ lọc Sai/Đánh dấu.
          questions: g.questions.map((q) => {
            const meta = historyMap.get(q.id);
            return {
              id: q.id,
              orderInGroup: q.orderInGroup,
              part: q.part,
              prompt: q.prompt,
              optionA: q.optionA,
              optionB: q.optionB,
              optionC: q.optionC,
              optionD: q.optionD,
              correctOption: q.correctOption,
              explanation: q.explanation,
              matchedFilter: scopeSet ? scopeSet.has(q.id) : true,
              lastSelectedOption: meta?.lastSelectedOption ?? null,
              lastIsCorrect: meta?.lastIsCorrect ?? null,
              lastIsFlagged: meta?.lastIsFlagged ?? false,
              lastAttemptedAt: meta?.lastAttemptedAt ?? null,
              attemptCount: meta?.attemptCount ?? 0,
            };
          }),
        };
      }),
    ];

    return NextResponse.json({
      items,
      totalUnits,
      totalQuestionsMatched,
      page,
      pageSize,
      excludedInProgressCount: excludedInProgressIds.length,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Không thể tải dữ liệu ôn tập theo chủ đề." },
      { status: 500 }
    );
  }
}
