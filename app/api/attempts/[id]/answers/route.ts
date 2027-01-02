import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveAnswersSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = saveAnswersSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu lưu bài không hợp lệ." },
        { status: 400 }
      );
    }

    const attempt = await prisma.attempt.findFirst({
      where: { id, userId: user.id },
      select: {
        id: true,
        status: true,
        expiresAt: true,
        exam: {
          select: {
            examQuestions: {
              select: { questionId: true },
            },
          },
        },
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Không tìm thấy lượt làm bài." }, { status: 404 });
    }

    if (attempt.status === "SUBMITTED") {
      return NextResponse.json(
        { error: "Bài làm đã được nộp, không thể chỉnh sửa." },
        { status: 409 }
      );
    }

    // Ân hạn 30 giây phòng độ trễ mạng khi tự động nộp
    const graceMs = 30 * 1000;
    if (Date.now() > attempt.expiresAt.getTime() + graceMs) {
      return NextResponse.json(
        { error: "Đã hết thời gian làm bài.", expired: true },
        { status: 409 }
      );
    }

    const validQuestionIds = new Set(
      attempt.exam.examQuestions.map((eq) => eq.questionId)
    );
    const dedupedMap = new Map<string, (typeof parsed.data.answers)[number]>();
    for (const a of parsed.data.answers) {
      if (validQuestionIds.has(a.questionId)) {
        const prev = dedupedMap.get(a.questionId);
        dedupedMap.set(a.questionId, { ...prev, ...a });
      }
    }
    const filtered = Array.from(dedupedMap.values());

    const now = new Date();

    const saved = await prisma.$transaction(async (tx) => {
      // Khóa nguyên tử trạng thái IN_PROGRESS để tránh autosave ghi đè sau khi submit đã chốt điểm
      const lock = await tx.attempt.updateMany({
        where: { id: attempt.id, userId: user.id, status: "IN_PROGRESS" },
        data: { lastSavedAt: now },
      });
      if (lock.count === 0) {
        return false;
      }

      if (filtered.length > 0) {
        const valueTuples = filtered.map((ans) => {
          const hasOpt = ans.selectedOption !== undefined;
          const optVal = ans.selectedOption ?? null;
          const hasFlag = ans.isFlagged !== undefined;
          const flagVal = ans.isFlagged ?? false;
          const answeredAt = optVal ? now : null;
          return Prisma.sql`(
            ${crypto.randomUUID()},
            ${attempt.id},
            ${ans.questionId},
            ${optVal}::varchar(1),
            ${flagVal}::boolean,
            ${answeredAt}::timestamp,
            ${hasOpt}::boolean,
            ${hasFlag}::boolean
          )`;
        });

        // Bulk UPSERT trong 1 câu SQL duy nhất
        await tx.$executeRaw(Prisma.sql`
          WITH incoming (id, attempt_id, question_id, selected_option, is_flagged, answered_at, has_opt, has_flag) AS (
            VALUES ${Prisma.join(valueTuples)}
          )
          INSERT INTO "attempt_answers" ("id", "attempt_id", "question_id", "selected_option", "is_flagged", "answered_at")
          SELECT id, attempt_id, question_id, selected_option, is_flagged, answered_at FROM incoming
          ON CONFLICT ("attempt_id", "question_id") DO UPDATE SET
            "selected_option" = CASE WHEN EXCLUDED."selected_option" IS NOT NULL OR EXISTS (
              SELECT 1 FROM incoming i WHERE i.question_id = "attempt_answers"."question_id" AND i.has_opt = true
            ) THEN EXCLUDED."selected_option" ELSE "attempt_answers"."selected_option" END,
            "answered_at" = CASE WHEN EXISTS (
              SELECT 1 FROM incoming i WHERE i.question_id = "attempt_answers"."question_id" AND i.has_opt = true
            ) THEN EXCLUDED."answered_at" ELSE "attempt_answers"."answered_at" END,
            "is_flagged" = CASE WHEN EXISTS (
              SELECT 1 FROM incoming i WHERE i.question_id = "attempt_answers"."question_id" AND i.has_flag = true
            ) THEN EXCLUDED."is_flagged" ELSE "attempt_answers"."is_flagged" END
        `);
      }

      return true;
    });

    if (!saved) {
      return NextResponse.json(
        { error: "Bài làm đã được nộp, không thể chỉnh sửa." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      savedAt: now.toISOString(),
      savedQuestionIds: filtered.map((a) => a.questionId),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tự động lưu bài." }, { status: 500 });
  }
}
