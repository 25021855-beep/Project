import { NextRequest, NextResponse } from "next/server";
import type { VocabWordType } from "@prisma/client";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createWordSchema = z.object({
  term: z.string().trim().min(1, "Vui lòng nhập từ vựng.").max(120),
  wordType: z
    .enum([
      "NOUN",
      "VERB",
      "ADJ",
      "ADV",
      "PHRASAL_VERB",
      "COLLOCATION",
      "COMPOUND",
      "PHRASE",
    ])
    .default("NOUN"),
  phonetic: z.string().trim().max(100).optional().default(""),
  meaningVi: z.string().trim().min(1, "Vui lòng nhập nghĩa tiếng Việt.").max(300),
  exampleEn: z.string().trim().max(400).optional().default(""),
  exampleVi: z.string().trim().max(400).optional().default(""),
  wordForms: z.string().trim().max(250).optional().default(""),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id: deckId } = await context.params;
    const body = await request.json();
    const parsed = createWordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu từ vựng không hợp lệ." },
        { status: 400 }
      );
    }

    const deck = await prisma.vocabDeck.findFirst({
      where: {
        id: deckId,
        userId: user.id,
        sourceType: { in: ["PDF", "MANUAL"] },
      },
      select: { id: true, topic: true },
    });

    if (!deck) {
      return NextResponse.json(
        { error: "Không tìm thấy bộ từ cá nhân hoặc bạn không có quyền thêm từ." },
        { status: 404 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const word = await tx.vocabWord.create({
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
          isSystem: false,
        },
      });
      await tx.vocabDeck.update({
        where: { id: deck.id },
        data: { wordCount: { increment: 1 } },
      });
      return word;
    });

    return NextResponse.json({ ok: true, word: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể thêm từ mới." }, { status: 500 });
  }
}
