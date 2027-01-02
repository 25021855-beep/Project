import { NextRequest, NextResponse } from "next/server";
import type { Prisma, VocabWordType } from "@prisma/client";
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

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const sp = request.nextUrl.searchParams;
    const deckId = sp.get("deckId")?.trim() || "";
    const topic = sp.get("topic")?.trim() || "";
    const wordType = sp.get("wordType")?.trim() || "";
    const onlyUnmastered = sp.get("onlyUnmastered") === "1";
    const source = sp.get("source") || "all"; // all | system | pdf
    const rawLimit = Number(sp.get("limit") || DEFAULT_VOCAB_SESSION_WORDS);
    const limit = Math.min(
      MAX_VOCAB_SESSION_WORDS,
      Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : DEFAULT_VOCAB_SESSION_WORDS)
    );

    const where: Prisma.VocabWordWhereInput = {};

    if (deckId) {
      // Đảm bảo chỉ đọc được deck hệ thống hoặc deck thuộc chính user
      where.deckId = deckId;
      where.deck = {
        OR: [{ sourceType: "SYSTEM" }, { userId: user.id }],
      };
    } else if (source === "system") {
      where.isSystem = true;
    } else if (source === "pdf") {
      where.deck = { userId: user.id, sourceType: "PDF" };
    } else {
      where.deck = {
        OR: [{ sourceType: "SYSTEM" }, { userId: user.id }],
      };
    }

    if (topic) {
      where.topic = topic;
    }
    if (wordType && VALID_TYPES.has(wordType)) {
      where.wordType = wordType as VocabWordType;
    }
    if (onlyUnmastered) {
      where.NOT = {
        progress: { some: { userId: user.id, mastered: true } },
      };
    }

    // Lấy pool tối đa 800 ứng viên để random đa dạng mà vẫn siêu nhanh (~180ms trên Singapore)
    const pool = await prisma.vocabWord.findMany({
      where,
      take: Math.max(limit * 4, 400),
      select: {
        id: true,
        deckId: true,
        term: true,
        wordType: true,
        phonetic: true,
        meaningVi: true,
        exampleEn: true,
        exampleVi: true,
        wordForms: true,
        topic: true,
        isSystem: true,
        progress: {
          where: { userId: user.id },
          select: {
            mastered: true,
            correctCount: true,
            wrongCount: true,
          },
          take: 1,
        },
      },
    });

    const selected = shuffle(pool).slice(0, limit).map((w) => {
      const p = w.progress[0];
      return {
        id: w.id,
        deckId: w.deckId,
        term: w.term,
        wordType: w.wordType,
        phonetic: w.phonetic,
        meaningVi: w.meaningVi,
        exampleEn: w.exampleEn,
        exampleVi: w.exampleVi,
        wordForms: w.wordForms,
        topic: w.topic,
        isSystem: w.isSystem,
        mastered: Boolean(p?.mastered),
        correctCount: p?.correctCount ?? 0,
        wrongCount: p?.wrongCount ?? 0,
      };
    });

    return NextResponse.json({
      words: selected,
      totalAvailableInSample: pool.length,
      limit,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tải danh sách từ vựng." }, { status: 500 });
  }
}
