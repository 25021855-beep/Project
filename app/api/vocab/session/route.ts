import { NextRequest, NextResponse } from "next/server";
import { Prisma, type VocabWordType } from "@prisma/client";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_VOCAB_SESSION_WORDS, MAX_VOCAB_SESSION_WORDS } from "@/lib/vocab";

const VALID_TYPES = new Set<string>([
  "NOUN",
  "VERB",
  "ADJ",
  "ADV",
  "PHRASAL_VERB",
  "COLLOCATION",
  "COMPOUND",
  "PHRASE",
]);

type SessionRow = {
  id: string;
  deck_id: string;
  term: string;
  word_type: VocabWordType;
  phonetic: string;
  meaning_vi: string;
  example_en: string;
  example_vi: string;
  word_forms: string;
  topic: string;
  is_system: boolean;
  mastered: boolean | null;
  is_starred: boolean | null;
  correct_count: number | null;
  wrong_count: number | null;
  repetitions: number | null;
  interval_days: number | null;
  next_review_at: Date | null;
};

export async function GET(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const sp = request.nextUrl.searchParams;
    const deckId = sp.get("deckId")?.trim() || "";
    const topic = sp.get("topic")?.trim() || "";
    const wordType = sp.get("wordType")?.trim() || "";
    const onlyUnmastered = sp.get("onlyUnmastered") === "1";
    const onlyDue = sp.get("onlyDue") === "1";
    const onlyStarred = sp.get("onlyStarred") === "1";
    const source = sp.get("source") || "all"; // all | system | pdf | manual
    const rawLimit = Number(sp.get("limit") || DEFAULT_VOCAB_SESSION_WORDS);
    const limit = Math.min(
      MAX_VOCAB_SESSION_WORDS,
      Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : DEFAULT_VOCAB_SESSION_WORDS)
    );

    const conditions: Prisma.Sql[] = [];

    if (deckId) {
      conditions.push(Prisma.sql`w."deck_id" = ${deckId}`);
      conditions.push(
        Prisma.sql`(d."source_type" = 'SYSTEM' OR d."user_id" = ${user.id}::uuid)`
      );
    } else if (source === "system") {
      conditions.push(Prisma.sql`w."is_system" = true`);
    } else if (source === "pdf") {
      conditions.push(
        Prisma.sql`(d."user_id" = ${user.id}::uuid AND d."source_type" = 'PDF')`
      );
    } else if (source === "manual") {
      conditions.push(
        Prisma.sql`(d."user_id" = ${user.id}::uuid AND d."source_type" = 'MANUAL')`
      );
    } else {
      conditions.push(
        Prisma.sql`(d."source_type" = 'SYSTEM' OR d."user_id" = ${user.id}::uuid)`
      );
    }

    if (topic) {
      conditions.push(Prisma.sql`w."topic" = ${topic}`);
    }
    if (wordType && VALID_TYPES.has(wordType)) {
      conditions.push(Prisma.sql`w."word_type"::text = ${wordType}`);
    }
    if (onlyUnmastered) {
      conditions.push(Prisma.sql`COALESCE(vp."mastered", false) = false`);
    }
    if (onlyStarred) {
      conditions.push(Prisma.sql`COALESCE(vp."is_starred", false) = true`);
    }
    if (onlyDue) {
      conditions.push(
        Prisma.sql`vp."next_review_at" IS NOT NULL AND vp."next_review_at" <= NOW()`
      );
    }

    const whereSql =
      conditions.length > 0
        ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
        : Prisma.empty;

    // ORDER BY RANDOM() bao phủ đồng đều toàn bộ 15.000 từ (thay vì lặp 400 từ đầu)
    const rows = await prisma.$queryRaw<SessionRow[]>(Prisma.sql`
      SELECT
        w."id",
        w."deck_id",
        w."term",
        w."word_type",
        w."phonetic",
        w."meaning_vi",
        w."example_en",
        w."example_vi",
        w."word_forms",
        w."topic",
        w."is_system",
        vp."mastered",
        vp."is_starred",
        vp."correct_count",
        vp."wrong_count",
        vp."repetitions",
        vp."interval_days",
        vp."next_review_at"
      FROM "vocab_words" w
      JOIN "vocab_decks" d ON d."id" = w."deck_id"
      LEFT JOIN "vocab_progress" vp
        ON vp."word_id" = w."id" AND vp."user_id" = ${user.id}::uuid
      ${whereSql}
      ORDER BY RANDOM()
      LIMIT ${limit}
    `);

    const words = rows.map((w) => ({
      id: w.id,
      deckId: w.deck_id,
      term: w.term,
      wordType: w.word_type,
      phonetic: w.phonetic,
      meaningVi: w.meaning_vi,
      exampleEn: w.example_en,
      exampleVi: w.example_vi,
      wordForms: w.word_forms,
      topic: w.topic,
      isSystem: w.is_system,
      mastered: Boolean(w.mastered),
      isStarred: Boolean(w.is_starred),
      correctCount: w.correct_count ?? 0,
      wrongCount: w.wrong_count ?? 0,
      repetitions: w.repetitions ?? 0,
      intervalDays: w.interval_days ?? 0,
      nextReviewAt: w.next_review_at ? w.next_review_at.toISOString() : null,
    }));

    return NextResponse.json({
      words,
      limit,
      returned: words.length,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Không thể tải danh sách từ vựng." },
      { status: 500 }
    );
  }
}
