import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const progressSchema = z.object({
  updates: z
    .array(
      z.object({
        wordId: z.string().min(1),
        mastered: z.boolean().optional(),
        correctDelta: z.number().int().min(0).max(20).optional(),
        wrongDelta: z.number().int().min(0).max(20).optional(),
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
        correctDelta: (prev?.correctDelta ?? 0) + (u.correctDelta ?? 0),
        wrongDelta: (prev?.wrongDelta ?? 0) + (u.wrongDelta ?? 0),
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

    const now = new Date();
    const tuples = allowedIds.map((wordId) => {
      const item = map.get(wordId)!;
      const hasMastered = item.mastered !== undefined;
      const masteredVal = item.mastered ?? false;
      const correctDelta = item.correctDelta ?? 0;
      const wrongDelta = item.wrongDelta ?? 0;
      return Prisma.sql`(
        ${crypto.randomUUID()},
        ${user.id}::uuid,
        ${wordId},
        ${masteredVal}::boolean,
        ${correctDelta}::int,
        ${wrongDelta}::int,
        ${now}::timestamp,
        ${hasMastered}::boolean
      )`;
    });

    await prisma.$executeRaw(Prisma.sql`
      WITH incoming (id, user_id, word_id, mastered, correct_delta, wrong_delta, last_reviewed_at, has_mastered) AS (
        VALUES ${Prisma.join(tuples)}
      )
      INSERT INTO "vocab_progress" ("id", "user_id", "word_id", "mastered", "correct_count", "wrong_count", "last_reviewed_at")
      SELECT id, user_id, word_id, mastered, correct_delta, wrong_delta, last_reviewed_at FROM incoming
      ON CONFLICT ("user_id", "word_id") DO UPDATE SET
        "mastered" = CASE WHEN EXISTS (
          SELECT 1 FROM incoming i WHERE i.word_id = "vocab_progress"."word_id" AND i.has_mastered = true
        ) THEN EXCLUDED."mastered" ELSE "vocab_progress"."mastered" END,
        "correct_count" = "vocab_progress"."correct_count" + EXCLUDED."correct_count",
        "wrong_count" = "vocab_progress"."wrong_count" + EXCLUDED."wrong_count",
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
