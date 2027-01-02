import { NextRequest, NextResponse } from "next/server";
import type { Prisma, VocabWordType } from "@prisma/client";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi();
    const sp = request.nextUrl.searchParams;
    const deckId = sp.get("deckId")?.trim() || "";
    const wordType = sp.get("wordType")?.trim() || "";
    const search = sp.get("search")?.trim() || "";
    const page = Math.max(1, Number(sp.get("page") || 1));
    const pageSize = Math.min(50, Math.max(10, Number(sp.get("pageSize") || 20)));

    const where: Prisma.VocabWordWhereInput = { isSystem: true };
    if (deckId) where.deckId = deckId;
    if (wordType) where.wordType = wordType as VocabWordType;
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
