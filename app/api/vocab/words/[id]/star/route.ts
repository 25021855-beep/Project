import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const starSchema = z.object({
  isStarred: z.boolean(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id: wordId } = await context.params;
    const body = await request.json();
    const parsed = starSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    }

    const word = await prisma.vocabWord.findFirst({
      where: {
        id: wordId,
        deck: { OR: [{ sourceType: "SYSTEM" }, { userId: user.id }] },
      },
      select: { id: true },
    });

    if (!word) {
      return NextResponse.json({ error: "Không tìm thấy từ vựng." }, { status: 404 });
    }

    await prisma.vocabProgress.upsert({
      where: { userId_wordId: { userId: user.id, wordId } },
      update: { isStarred: parsed.data.isStarred },
      create: {
        userId: user.id,
        wordId,
        isStarred: parsed.data.isStarred,
      },
    });

    return NextResponse.json({ ok: true, isStarred: parsed.data.isStarred });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể cập nhật dấu sao." }, { status: 500 });
  }
}
