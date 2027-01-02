import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isListeningPart } from "@/lib/toeic";
import { estimateToeicScores } from "@/lib/toeic-score";
import { saveAnswersSchema } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const rawBody = await request.json().catch(() => ({}));
    const optionalAnswers = saveAnswersSchema.safeParse(rawBody);

    const attempt = await prisma.attempt.findFirst({
      where: { id, userId: user.id },
      include: {
        exam: {
          include: {
            examQuestions: {
              include: {
                question: {
                  select: {
                    id: true,
                    part: true,
                    correctOption: true,
                  },
                },
              },
              orderBy: { orderIndex: "asc" },
            },
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Không tìm thấy lượt làm bài." }, { status: 404 });
    }

    if (attempt.status === "SUBMITTED") {
      return NextResponse.json({
        ok: true,
        alreadySubmitted: true,
        attemptId: attempt.id,
      });
    }

    const answerMap = new Map<string, { selectedOption: string | null; isFlagged: boolean }>();
    for (const existing of attempt.answers) {
      answerMap.set(existing.questionId, {
        selectedOption: existing.selectedOption,
        isFlagged: existing.isFlagged,
      });
    }

    // Đồng bộ lần cuối các thay đổi chưa kịp lưu
    if (optionalAnswers.success) {
      const validIds = new Set(attempt.exam.examQuestions.map((eq) => eq.questionId));
      for (const a of optionalAnswers.data.answers) {
        if (!validIds.has(a.questionId)) continue;
        const prev = answerMap.get(a.questionId) ?? {
          selectedOption: null,
          isFlagged: false,
        };
        answerMap.set(a.questionId, {
          selectedOption:
            a.selectedOption !== undefined ? a.selectedOption : prev.selectedOption,
          isFlagged: a.isFlagged !== undefined ? a.isFlagged : prev.isFlagged,
        });
      }
    }

    let listeningCorrect = 0;
    let listeningTotal = 0;
    let readingCorrect = 0;
    let readingTotal = 0;
    const now = new Date();

    const gradedRows = attempt.exam.examQuestions.map((eq) => {
      const q = eq.question;
      const entry = answerMap.get(q.id);
      const selected = entry?.selectedOption ?? null;
      const isCorrect = selected !== null && selected === q.correctOption;

      if (isListeningPart(q.part)) {
        listeningTotal++;
        if (isCorrect) listeningCorrect++;
      } else {
        readingTotal++;
        if (isCorrect) readingCorrect++;
      }

      return {
        questionId: q.id,
        selectedOption: selected,
        isFlagged: entry?.isFlagged ?? false,
        isCorrect,
      };
    });

    const totalCorrect = listeningCorrect + readingCorrect;
    const scores = estimateToeicScores({
      listeningCorrect,
      listeningTotal,
      readingCorrect,
      readingTotal,
    });

    // Bulk UPSERT toàn bộ câu đã chấm trong 1 câu SQL + 1 UPDATE attempt (giảm từ ~200s xuống ~1s cho Full Test!)
    const valueTuples = gradedRows.map(
      (row) => Prisma.sql`(
        ${crypto.randomUUID()},
        ${attempt.id},
        ${row.questionId},
        ${row.selectedOption}::varchar(1),
        ${row.isFlagged}::boolean,
        ${row.isCorrect}::boolean,
        ${row.selectedOption ? now : null}::timestamp
      )`
    );

    const alreadySubmitted = await prisma.$transaction(async (tx) => {
      // Khóa trạng thái nguyên tử để tránh nộp trùng khi đồng hồ 00:00 và người dùng bấm cùng lúc
      const locked = await tx.attempt.updateMany({
        where: { id: attempt.id, status: "IN_PROGRESS" },
        data: {
          status: "SUBMITTED",
          submittedAt: now,
          lastSavedAt: now,
          totalCorrect,
          totalQuestions: gradedRows.length,
          listeningCorrect,
          listeningTotal,
          readingCorrect,
          readingTotal,
          listeningScore: scores.listeningScore,
          readingScore: scores.readingScore,
          estimatedTotalScore: scores.estimatedTotalScore,
        },
      });
      if (locked.count === 0) {
        return true;
      }

      if (valueTuples.length > 0) {
        await tx.$executeRaw(Prisma.sql`
          INSERT INTO "attempt_answers" ("id", "attempt_id", "question_id", "selected_option", "is_flagged", "is_correct", "answered_at")
          VALUES ${Prisma.join(valueTuples)}
          ON CONFLICT ("attempt_id", "question_id") DO UPDATE SET
            "selected_option" = EXCLUDED."selected_option",
            "is_flagged" = EXCLUDED."is_flagged",
            "is_correct" = EXCLUDED."is_correct"
        `);
      }
      return false;
    });

    if (alreadySubmitted) {
      return NextResponse.json({
        ok: true,
        alreadySubmitted: true,
        attemptId: attempt.id,
      });
    }

    return NextResponse.json({
      ok: true,
      attemptId: attempt.id,
      totalCorrect,
      totalQuestions: gradedRows.length,
      ...scores,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể nộp bài lúc này." }, { status: 500 });
  }
}
