import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeNextSrs } from "@/lib/vocab-srs";

const progressSchema = z.object({
  updates: z
    .array(
      z.object({
        wordId: z.string().min(1),
        mastered: z.boolean().optional(),
        isStarred: z.boolean().optional(),
        correctDelta: z.number().int().min(0).max(20).optional(),
        wrongDelta: z.number().int().min(0).max(20).optional(),
        quality: z.number().int().min(0).max(5).optional(),
      })
    )
    .min(1)
    .max(200),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = await request.json();
    const parsed = progressSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu tiến độ không hợp lệ." },
        { status: 400 }
      );
    }

    // Dedupe theo wordId & xác minh word thuộc hệ thống hoặc của user
    const map = new Map<string, (typeof parsed.data.updates)[number]>();
    for (const u of parsed.data.updates) {
      const prev = map.get(u.wordId);
      map.set(u.wordId, {
        wordId: u.wordId,
        mastered: u.mastered !== undefined ? u.mastered : prev?.mastered,
        isStarred: u.isStarred !== undefined ? u.isStarred : prev?.isStarred,
        correctDelta: (prev?.correctDelta ?? 0) + (u.correctDelta ?? 0),
        wrongDelta: (prev?.wrongDelta ?? 0) + (u.wrongDelta ?? 0),
        quality: u.quality !== undefined ? u.quality : prev?.quality,
      });
    }

    const allowedWords = await prisma.vocabWord.findMany({
      where: {
        id: { in: Array.from(map.keys()) },
        deck: { OR: [{ sourceType: "SYSTEM" }, { userId: user.id }] },
      },
      select: { id: true },
    });

    const allowedIds = allowedWords.map((w) => w.id);
    if (allowedIds.length === 0) {
      return NextResponse.json({ ok: true, updatedCount: 0 });
    }

    // Đọc trạng thái SRS hiện tại để tính toán lịch ôn tập SM-2 chính xác
    const existingRows = await prisma.vocabProgress.findMany({
      where: { userId: user.id, wordId: { in: allowedIds } },
      select: {
        wordId: true,
        repetitions: true,
        intervalDays: true,
        easeFactor: true,
        nextReviewAt: true,
      },
    });
    const existingMap = new Map(existingRows.map((r) => [r.wordId, r]));

    const now = new Date();
    const tuples = allowedIds.map((wordId) => {
      const item = map.get(wordId)!;
      const existing = existingMap.get(wordId);
      const hasMastered = item.mastered !== undefined;
      const masteredVal = item.mastered ?? false;
      const hasStarred = item.isStarred !== undefined;
      const starredVal = item.isStarred ?? false;
      const correctDelta = item.correctDelta ?? 0;
      const wrongDelta = item.wrongDelta ?? 0;

      let shouldUpdateSrs = false;
      let nextReps = existing?.repetitions ?? 0;
      let nextInterval = existing?.intervalDays ?? 0;
      let nextEase = existing?.easeFactor ?? 2.5;
      let nextReviewAt: Date | null = existing?.nextReviewAt ?? null;

      let derivedQuality: number | null =
        item.quality !== undefined ? item.quality : null;
      if (derivedQuality === null && (hasMastered || correctDelta > 0 || wrongDelta > 0)) {
        if (item.mastered === true) {
          derivedQuality = 4;
        } else if (item.mastered === false) {
          derivedQuality = 1;
        } else if (wrongDelta > 0 && correctDelta === 0) {
          derivedQuality = 1;
        } else if (correctDelta > 0) {
          derivedQuality = wrongDelta > 0 ? 3 : 4;
        }
      }

      if (derivedQuality !== null) {
        shouldUpdateSrs = true;
        const srs = computeNextSrs(
          {
            repetitions: existing?.repetitions ?? 0,
            intervalDays: existing?.intervalDays ?? 0,
            easeFactor: existing?.easeFactor ?? 2.5,
          },
          derivedQuality,
          now
        );
        nextReps = srs.repetitions;
        nextInterval = srs.intervalDays;
        nextEase = srs.easeFactor;
        nextReviewAt = srs.nextReviewAt;
      }

      return Prisma.sql`(
        ${crypto.randomUUID()},
        ${user.id}::uuid,
        ${wordId},
        ${masteredVal}::boolean,
        ${hasMastered}::boolean,
        ${starredVal}::boolean,
        ${hasStarred}::boolean,
        ${correctDelta}::int,
        ${wrongDelta}::int,
        ${nextReps}::int,
        ${nextInterval}::int,
        ${nextEase}::double precision,
        ${nextReviewAt}::timestamp,
        ${shouldUpdateSrs}::boolean,
        ${now}::timestamp
      )`;
    });

    await prisma.$executeRaw(Prisma.sql`
      WITH incoming (
        id, user_id, word_id, mastered, has_mastered,
        is_starred, has_starred, correct_delta, wrong_delta,
        repetitions, interval_days, ease_factor, next_review_at,
        update_srs, last_reviewed_at
      ) AS (
        VALUES ${Prisma.join(tuples)}
      )
      INSERT INTO "vocab_progress" (
        "id", "user_id", "word_id", "mastered", "is_starred",
        "correct_count", "wrong_count", "repetitions", "interval_days",
        "ease_factor", "next_review_at", "last_reviewed_at"
      )
      SELECT
        id, user_id, word_id, mastered, is_starred,
        correct_delta, wrong_delta, repetitions, interval_days,
        ease_factor, next_review_at, last_reviewed_at
      FROM incoming
      ON CONFLICT ("user_id", "word_id") DO UPDATE SET
        "mastered" = CASE WHEN EXISTS (
          SELECT 1 FROM incoming i WHERE i.word_id = "vocab_progress"."word_id" AND i.has_mastered = true
        ) THEN EXCLUDED."mastered" ELSE "vocab_progress"."mastered" END,
        "is_starred" = CASE WHEN EXISTS (
          SELECT 1 FROM incoming i WHERE i.word_id = "vocab_progress"."word_id" AND i.has_starred = true
        ) THEN EXCLUDED."is_starred" ELSE "vocab_progress"."is_starred" END,
        "correct_count" = "vocab_progress"."correct_count" + EXCLUDED."correct_count",
        "wrong_count" = "vocab_progress"."wrong_count" + EXCLUDED."wrong_count",
        "repetitions" = CASE WHEN EXISTS (
          SELECT 1 FROM incoming i WHERE i.word_id = "vocab_progress"."word_id" AND i.update_srs = true
        ) THEN EXCLUDED."repetitions" ELSE "vocab_progress"."repetitions" END,
        "interval_days" = CASE WHEN EXISTS (
          SELECT 1 FROM incoming i WHERE i.word_id = "vocab_progress"."word_id" AND i.update_srs = true
        ) THEN EXCLUDED."interval_days" ELSE "vocab_progress"."interval_days" END,
        "ease_factor" = CASE WHEN EXISTS (
          SELECT 1 FROM incoming i WHERE i.word_id = "vocab_progress"."word_id" AND i.update_srs = true
        ) THEN EXCLUDED."ease_factor" ELSE "vocab_progress"."ease_factor" END,
        "next_review_at" = CASE WHEN EXISTS (
          SELECT 1 FROM incoming i WHERE i.word_id = "vocab_progress"."word_id" AND i.update_srs = true
        ) THEN EXCLUDED."next_review_at" ELSE "vocab_progress"."next_review_at" END,
        "last_reviewed_at" = EXCLUDED."last_reviewed_at"
    `);

    return NextResponse.json({ ok: true, updatedCount: allowedIds.length });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể lưu tiến độ từ vựng." }, { status: 500 });
  }
}
