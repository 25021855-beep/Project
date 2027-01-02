import { NextRequest, NextResponse } from "next/server";
import type { VocabWordType } from "@prisma/client";
import { z } from "zod";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchSystemWordSchema = z.object({
  term: z.string().trim().min(1).max(120).optional(),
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
    .optional(),
  phonetic: z.string().trim().max(100).optional(),
  meaningVi: z.string().trim().min(1).max(300).optional(),
  exampleEn: z.string().trim().max(400).optional(),
  exampleVi: z.string().trim().max(400).optional(),
  wordForms: z.string().trim().max(250).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSystemWordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const existing = await prisma.vocabWord.findFirst({
      where: { id, isSystem: true },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy từ hệ thống." }, { status: 404 });
    }

    const updated = await prisma.vocabWord.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.wordType ? { wordType: parsed.data.wordType as VocabWordType } : {}),
      },
    });
    return NextResponse.json({ ok: true, word: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể cập nhật từ hệ thống." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;

    const existing = await prisma.vocabWord.findFirst({
      where: { id, isSystem: true },
      select: { id: true, deckId: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy từ hệ thống." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.vocabWord.delete({ where: { id: existing.id } });
      await tx.vocabDeck.update({
        where: { id: existing.deckId },
        data: { wordCount: { decrement: 1 } },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể xóa từ hệ thống." }, { status: 500 });
  }
}
