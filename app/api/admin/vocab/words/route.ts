import { NextRequest, NextResponse } from "next/server";
import type { VocabWordType } from "@prisma/client";
import { z } from "zod";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSystemWordSchema = z.object({
  deckId: z.string().min(1),
  term: z.string().trim().min(1).max(120),
  wordType: z.enum([
    "NOUN",
    "VERB",
    "ADJ",
    "ADV",
    "PHRASAL_VERB",
    "COLLOCATION",
    "COMPOUND",
    "PHRASE",
  ]),
  phonetic: z.string().trim().max(100).optional().default(""),
  meaningVi: z.string().trim().min(1).max(300),
  exampleEn: z.string().trim().max(400).optional().default(""),
  exampleVi: z.string().trim().max(400).optional().default(""),
  wordForms: z.string().trim().max(250).optional().default(""),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdminApi();
    const body = await request.json();
    const parsed = createSystemWordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const deck = await prisma.vocabDeck.findFirst({
      where: { id: parsed.data.deckId, sourceType: "SYSTEM" },
      select: { id: true, topic: true },
    });
    if (!deck) {
      return NextResponse.json({ error: "Không tìm thấy chủ đề hệ thống." }, { status: 404 });
    }

    const word = await prisma.$transaction(async (tx) => {
      const created = await tx.vocabWord.create({
        data: {
          deckId: deck.id,
          term: parsed.data.term,
          wordType: parsed.data.wordType as VocabWordType,
          phonetic: parsed.data.phonetic,
          meaningVi: parsed.data.meaningVi,
          exampleEn: parsed.data.exampleEn,
          exampleVi: parsed.data.exampleVi,
          wordForms: parsed.data.wordForms,
          topic: deck.topic,
          isSystem: true,
        },
      });
      await tx.vocabDeck.update({
        where: { id: deck.id },
        data: { wordCount: { increment: 1 } },
      });
      return created;
    });

    return NextResponse.json({ ok: true, word }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể thêm từ hệ thống." }, { status: 500 });
  }
}
