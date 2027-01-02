import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createDeckSchema = z.object({
  title: z.string().trim().min(2, "Tên bộ từ tối thiểu 2 ký tự.").max(150),
  topic: z.string().trim().min(1).max(100).optional().default("Từ vựng tự tạo"),
  description: z.string().trim().max(400).optional().default(""),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = await request.json();
    const parsed = createDeckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Thông tin bộ từ không hợp lệ." },
        { status: 400 }
      );
    }

    const deck = await prisma.vocabDeck.create({
      data: {
        userId: user.id,
        title: parsed.data.title,
        topic: parsed.data.topic,
        description: parsed.data.description,
        sourceType: "MANUAL",
        wordCount: 0,
      },
    });

    return NextResponse.json({ ok: true, deck }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tạo bộ từ mới." }, { status: 500 });
  }
}
