import "server-only";

import type { Difficulty, ExamMode, ExamType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ACTIVE_PARTS,
  FULL_TEST_BLUEPRINT,
  LISTENING_ENABLED,
  MINI_TEST_40_BLUEPRINT,
  MINI_TEST_50_BLUEPRINT,
  MINI_TEST_100_BLUEPRINT,
  isGroupedPart,
  isListeningPart,
} from "@/lib/toeic";

export type ShortfallItem = {
  part: number;
  required: number;
  available: number;
  missing: number;
  note?: string;
};

type SelectedUnit = {
  part: number;
  questionIds: string[];
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Chọn tập nhóm câu hỏi sao cho TỔNG số câu bằng đúng target, không tách nhóm,
 * ưu tiên nhóm chưa làm (seenCount thấp nhất).
 */
function pickGroupsExact(
  groups: { id: string; questionIds: string[]; unseen: boolean }[],
  target: number
): { ok: true; selected: SelectedUnit[]; part: number } | { ok: false; available: number } {
  const totalAvailable = groups.reduce((acc, g) => acc + g.questionIds.length, 0);
  if (totalAvailable < target) {
    return { ok: false, available: totalAvailable };
  }

  // Sắp xếp ưu tiên nhóm chưa làm (unseen = true trước), trong mỗi lớp xáo trộn ngẫu nhiên
  const unseen = shuffleArray(groups.filter((g) => g.unseen));
  const seen = shuffleArray(groups.filter((g) => !g.unseen));
  const ordered = [...unseen, ...seen];

  // Quy hoạch động subset-sum để tìm tổ hợp đạt chính xác target câu
  // Lưu index của nhóm trước đó để truy vết
  const prevGroupIdx = new Array<number>(target + 1).fill(-1);
  const prevSum = new Array<number>(target + 1).fill(-1);
  const reachable = new Array<boolean>(target + 1).fill(false);
  reachable[0] = true;

  for (let i = 0; i < ordered.length; i++) {
    const size = ordered[i].questionIds.length;
    if (size <= 0 || size > target) continue;
    for (let s = target; s >= size; s--) {
      if (!reachable[s] && reachable[s - size]) {
        reachable[s] = true;
        prevGroupIdx[s] = i;
        prevSum[s] = s - size;
      }
    }
    if (reachable[target]) {
      // Dừng sớm vì ordered đã ưu tiên unseen ở đầu -> lấy nhiều nhóm chưa làm nhất có thể
      break;
    }
  }

  if (!reachable[target]) {
    // Có đủ tổng số câu nhưng kích thước nhóm không khớp chính xác target
    return { ok: false, available: totalAvailable };
  }

  const chosen: SelectedUnit[] = [];
  let cursor = target;
  while (cursor > 0) {
    const idx = prevGroupIdx[cursor];
    if (idx < 0) break;
    const g = ordered[idx];
    chosen.push({ part: 0, questionIds: g.questionIds });
    cursor = prevSum[cursor];
  }

  return { ok: true, selected: chosen, part: 0 };
}

function buildBlueprint(input: {
  type: "FULL_TEST" | "MINI_TEST" | "PART_PRACTICE";
  miniSize?: number;
  parts?: number[];
  questionCount?: number;
}): Record<number, number> {
  if (input.type === "FULL_TEST") {
    return { ...FULL_TEST_BLUEPRINT };
  }
  if (input.type === "MINI_TEST") {
    if (input.miniSize === 40) return { ...MINI_TEST_40_BLUEPRINT };
    if (input.miniSize === 50) return { ...MINI_TEST_50_BLUEPRINT };
    return LISTENING_ENABLED
      ? { ...MINI_TEST_100_BLUEPRINT }
      : { ...MINI_TEST_50_BLUEPRINT };
  }

  const allowed = new Set(ACTIVE_PARTS);
  const parts = Array.from(new Set(input.parts ?? []))
    .filter((p) => allowed.has(p))
    .sort((a, b) => a - b);
  if (parts.length === 0) return {};
  const total = input.questionCount ?? 10;
  const blueprint: Record<number, number> = {};
  const base = Math.floor(total / parts.length);
  let remainder = total % parts.length;
  for (const p of parts) {
    blueprint[p] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder--;
  }
  return blueprint;
}

export async function generateAndSaveExam(params: {
  userId: string;
  title?: string;
  type: "FULL_TEST" | "MINI_TEST" | "PART_PRACTICE";
  mode: ExamMode;
  miniSize?: number;
  parts?: number[];
  questionCount?: number;
  difficulty?: Difficulty | null;
  topic?: string | null;
  durationMinutes?: number;
  autoStart?: boolean;
}): Promise<
  | { ok: true; examId: string; attemptId?: string; totalQuestions: number }
  | { ok: false; message: string; shortfalls: ShortfallItem[] }
> {
  const blueprint = buildBlueprint(params);
  const targetParts = Object.keys(blueprint)
    .map(Number)
    .filter((p) => blueprint[p] > 0)
    .sort((a, b) => a - b);

  // Lấy danh sách questionId người dùng đã từng trả lời để ưu tiên câu chưa làm
  const seenAnswers = await prisma.attemptAnswer.findMany({
    where: {
      attempt: { userId: params.userId },
      selectedOption: { not: null },
    },
    select: { questionId: true },
    distinct: ["questionId"],
  });
  const seenSet = new Set(seenAnswers.map((a) => a.questionId));

  if (targetParts.length === 0) {
    return {
      ok: false,
      message: "Vui lòng chọn ít nhất 1 Part đang hoạt động (Part 5, 6 hoặc 7).",
      shortfalls: [],
    };
  }

  const difficultyWhere = params.difficulty ? { difficulty: params.difficulty } : {};
  const topicClean = params.topic?.trim();
  const topicWhere = topicClean ? { topic: topicClean } : {};
  const shortfalls: ShortfallItem[] = [];
  const chosenQuestionIds: { questionId: string; part: number }[] = [];

  // Truy vấn song song tất cả các Part thay vì tuần tự (nhanh gấp 3–5×)
  const partResults = await Promise.all(
    targetParts.map(async (part) => {
      const required = blueprint[part];
      if (isGroupedPart(part)) {
        const groups = await prisma.questionGroup.findMany({
          where: {
            part,
            status: "APPROVED",
            ...difficultyWhere,
            ...topicWhere,
            questions: { some: { status: "APPROVED" } },
          },
          select: {
            id: true,
            questions: {
              where: { status: "APPROVED" },
              orderBy: { orderInGroup: "asc" },
              select: { id: true },
            },
          },
        });
        return { part, required, grouped: true as const, groups };
      }
      const questions = await prisma.question.findMany({
        where: {
          part,
          groupId: null,
          status: "APPROVED",
          ...difficultyWhere,
          ...topicWhere,
        },
        select: { id: true },
      });
      return { part, required, grouped: false as const, questions };
    })
  );

  for (const res of partResults) {
    const { part, required } = res;
    if (res.grouped) {
      const validGroups = res.groups
        .filter((g) => g.questions.length > 0)
        .map((g) => ({
          id: g.id,
          questionIds: g.questions.map((q) => q.id),
          unseen: g.questions.every((q) => !seenSet.has(q.id)),
        }));

      const picked = pickGroupsExact(validGroups, required);
      if (!picked.ok) {
        shortfalls.push({
          part,
          required,
          available: picked.available,
          missing: Math.max(0, required - picked.available),
          note:
            picked.available >= required
              ? "Không thể ghép các nhóm nguyên vẹn để đạt đúng số câu yêu cầu (không tách nhóm)."
              : undefined,
        });
      } else {
        for (const unit of picked.selected) {
          for (const qId of unit.questionIds) {
            chosenQuestionIds.push({ questionId: qId, part });
          }
        }
      }
    } else if (res.questions.length < required) {
      shortfalls.push({
        part,
        required,
        available: res.questions.length,
        missing: required - res.questions.length,
      });
    } else {
      const unseen = shuffleArray(res.questions.filter((q) => !seenSet.has(q.id)));
      const seen = shuffleArray(res.questions.filter((q) => seenSet.has(q.id)));
      const selected = [...unseen, ...seen].slice(0, required);
      for (const q of selected) {
        chosenQuestionIds.push({ questionId: q.id, part });
      }
    }
  }

  if (shortfalls.length > 0) {
    return {
      ok: false,
      message: "Ngân hàng câu hỏi đã duyệt chưa đủ để tạo đề theo cấu hình này.",
      shortfalls,
    };
  }

  const listeningTotal = chosenQuestionIds.filter((q) => isListeningPart(q.part)).length;
  const readingTotal = chosenQuestionIds.length - listeningTotal;

  let listeningMinutes = 0;
  let readingMinutes = 0;
  let durationMinutes = 0;

  if (params.type === "FULL_TEST") {
    listeningMinutes = LISTENING_ENABLED ? 45 : 0;
    readingMinutes = 75;
    durationMinutes = listeningMinutes + readingMinutes;
  } else if (params.type === "MINI_TEST") {
    if (!LISTENING_ENABLED) {
      listeningMinutes = 0;
      readingMinutes = params.miniSize === 40 ? 30 : 38;
      durationMinutes = readingMinutes;
    } else {
      const is50 = params.miniSize === 50;
      listeningMinutes = is50 ? 15 : 23;
      readingMinutes = is50 ? 20 : 37;
      durationMinutes = listeningMinutes + readingMinutes;
    }
  } else {
    listeningMinutes = Math.ceil(listeningTotal * 0.45);
    readingMinutes = Math.ceil(readingTotal * 0.75);
    durationMinutes =
      params.durationMinutes ?? Math.max(5, listeningMinutes + readingMinutes);
  }

  const defaultTitle =
    params.type === "FULL_TEST"
      ? LISTENING_ENABLED
        ? `Full Test 200 câu (${new Date().toLocaleDateString("vi-VN")})`
        : `Đề Reading tổng hợp 100 câu (${new Date().toLocaleDateString("vi-VN")})`
      : params.type === "MINI_TEST"
        ? `Mini Reading ${chosenQuestionIds.length} câu (${new Date().toLocaleDateString("vi-VN")})`
        : `Luyện tập Part ${targetParts.join(", ")} (${chosenQuestionIds.length} câu)`;

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

  const exam = await prisma.$transaction(async (tx) => {
    const createdExam = await tx.exam.create({
      data: {
        userId: params.userId,
        title: params.title?.trim() || defaultTitle,
        type: params.type as ExamType,
        mode: params.mode,
        partFilters: targetParts,
        difficultyFilter: params.difficulty ?? null,
        durationMinutes,
        listeningMinutes,
        readingMinutes,
        totalQuestions: chosenQuestionIds.length,
      },
      select: { id: true, totalQuestions: true },
    });

    await tx.examQuestion.createMany({
      data: chosenQuestionIds.map((item, idx) => ({
        examId: createdExam.id,
        questionId: item.questionId,
        orderIndex: idx,
        questionNumber: idx + 1,
      })),
    });

    let attemptId: string | undefined;
    if (params.autoStart) {
      const att = await tx.attempt.create({
        data: {
          examId: createdExam.id,
          userId: params.userId,
          mode: params.mode,
          status: "IN_PROGRESS",
          startedAt,
          expiresAt,
          totalQuestions: chosenQuestionIds.length,
          listeningTotal,
          readingTotal,
        },
        select: { id: true },
      });
      attemptId = att.id;
    }

    return { ...createdExam, attemptId };
  });

  return {
    ok: true,
    examId: exam.id,
    attemptId: exam.attemptId,
    totalQuestions: exam.totalQuestions,
  };
}

export async function createWrongRetryExam(params: {
  userId: string;
  attemptId?: string;
  title?: string;
  autoStart?: boolean;
}): Promise<
  | { ok: true; examId: string; attemptId?: string; totalQuestions: number }
  | { ok: false; message: string }
> {
  let wrongRows: { questionId: string; question: { part: number } }[] = [];

  if (params.attemptId) {
    wrongRows = await prisma.attemptAnswer.findMany({
      where: {
        isCorrect: false,
        attempt: {
          userId: params.userId,
          status: "SUBMITTED",
          id: params.attemptId,
        },
        question: { status: "APPROVED" },
      },
      select: {
        questionId: true,
        question: { select: { part: true } },
      },
      distinct: ["questionId"],
    });
  } else {
    // Chỉ lấy những câu có kết quả Ở LẦN NỘP GẦN NHẤT là sai
    const latestAnswers = await prisma.attemptAnswer.findMany({
      where: {
        attempt: { userId: params.userId, status: "SUBMITTED" },
        question: { status: "APPROVED" },
      },
      orderBy: { attempt: { submittedAt: "desc" } },
      select: {
        questionId: true,
        isCorrect: true,
        question: { select: { part: true } },
      },
      distinct: ["questionId"],
    });
    wrongRows = latestAnswers.filter((r) => r.isCorrect === false);
  }

  if (wrongRows.length === 0) {
    return {
      ok: false,
      message: "Chưa có câu sai nào để tạo đề luyện lại.",
    };
  }

  wrongRows.sort((a, b) => a.question.part - b.question.part);

  const partFilters = Array.from(new Set(wrongRows.map((r) => r.question.part))).sort(
    (a, b) => a - b
  );
  const listeningTotal = wrongRows.filter((r) => isListeningPart(r.question.part)).length;
  const readingTotal = wrongRows.length - listeningTotal;
  const listeningMinutes = Math.ceil(listeningTotal * 0.6);
  const readingMinutes = Math.ceil(readingTotal * 0.9);
  const durationMinutes = Math.max(5, listeningMinutes + readingMinutes);

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

  const exam = await prisma.exam.create({
    data: {
      userId: params.userId,
      title:
        params.title?.trim() ||
        `Làm lại ${wrongRows.length} câu sai (${new Date().toLocaleDateString("vi-VN")})`,
      type: "WRONG_RETRY",
      mode: "PRACTICE",
      partFilters,
      durationMinutes,
      listeningMinutes,
      readingMinutes,
      totalQuestions: wrongRows.length,
      examQuestions: {
        create: wrongRows.map((item, idx) => ({
          questionId: item.questionId,
          orderIndex: idx,
          questionNumber: idx + 1,
        })),
      },
      ...(params.autoStart
        ? {
            attempts: {
              create: {
                userId: params.userId,
                mode: "PRACTICE",
                status: "IN_PROGRESS",
                startedAt,
                expiresAt,
                totalQuestions: wrongRows.length,
                listeningTotal,
                readingTotal,
              },
            },
          }
        : {}),
    },
    select: {
      id: true,
      totalQuestions: true,
      attempts: params.autoStart ? { select: { id: true }, take: 1 } : false,
    },
  });

  const attemptId =
    params.autoStart && Array.isArray(exam.attempts)
      ? exam.attempts[0]?.id
      : undefined;

  return { ok: true, examId: exam.id, attemptId, totalQuestions: exam.totalQuestions };
}
