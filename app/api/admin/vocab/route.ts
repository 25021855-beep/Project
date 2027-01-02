import { NextRequest, NextResponse } from "next/server";
import type { Prisma, VocabWordType } from "@prisma/client";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parsePositiveInt } from "@/lib/utils";

const VALID_WORD_TYPES = new Set<string>([
  "NOUN",
  "VERB",
  "ADJ",
  "ADV",
  "PHRASAL_VERB",
  "COLLOCATION",
  "COMPOUND",
  "PHRASE",
]);

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi();
    const sp = request.nextUrl.searchParams;
    const deckId = sp.get("deckId")?.trim() || "";
    const wordType = sp.get("wordType")?.trim() || "";
    const search = sp.get("search")?.trim() || "";
    const page = parsePositiveInt(sp.get("page"), 1, 1, 10_000);
    const pageSize = parsePositiveInt(sp.get("pageSize"), 20, 10, 50);

    const where: Prisma.VocabWordWhereInput = { isSystem: true };
    if (deckId) where.deckId = deckId;
    if (wordType && VALID_WORD_TYPES.has(wordType)) {
      where.wordType = wordType as VocabWordType;
    }
    if (search) {
      where.OR = [
        { term: { contains: search, mode: "insensitive" } },
        { meaningVi: { contains: search, mode: "insensitive" } },
        { topic: { contains: search, mode: "insensitive" } },
      ];
    }

    const [decks, total, words] = await Promise.all([
      prisma.vocabDeck.findMany({
        where: { sourceType: "SYSTEM" },
        orderBy: { topic: "asc" },
        select: { id: true, title: true, topic: true, wordCount: true },
      }),
      prisma.vocabWord.count({ where }),
      prisma.vocabWord.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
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
        },
      }),
    ]);

    return NextResponse.json({ decks, words, total, page, pageSize });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tải kho từ vựng." }, { status: 500 });
  }
}
