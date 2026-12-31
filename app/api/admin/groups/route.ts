import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { questionGroupSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminApi();
    const groups = await prisma.questionGroup.findMany({
      include: { questions: { orderBy: { orderInGroup: "asc" } } },
      orderBy: [{ part: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ groups });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = await request.json();
    const parsed = questionGroupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu nhóm câu hỏi không hợp lệ.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const group = await prisma.questionGroup.create({
      data: {
        part: v.part,
        title: v.title,
        topic: v.topic,
        difficulty: v.difficulty,
        status: v.status,
        audioPath: v.audioPath || null,
        imagePath: v.imagePath || null,
        passage: v.passage || null,
        passage2: v.passage2 || null,
        passage3: v.passage3 || null,
        audioScript: v.audioScript || null,
        createdById: admin.id,
        questions: {
          create: v.questions.map((q, idx) => ({
            orderInGroup: idx + 1,
            part: v.part,
            topic: v.topic,
            difficulty: v.difficulty,
            status: v.status,
            prompt: q.prompt,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            correctOption: q.correctOption,
            explanation: q.explanation,
            createdById: admin.id,
          })),
        },
      },
      include: { questions: { orderBy: { orderInGroup: "asc" } } },
    });

    return NextResponse.json({ ok: true, group }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tạo nhóm câu hỏi." }, { status: 500 });
  }
}
