import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { questionGroupSchema, questionStatusSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const group = await prisma.questionGroup.findUnique({
      where: { id },
      include: { questions: { orderBy: { orderInGroup: "asc" } } },
    });
    if (!group) {
      return NextResponse.json({ error: "Không tìm thấy nhóm câu hỏi." }, { status: 404 });
    }
    return NextResponse.json({ group });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = await request.json();

    if (Object.keys(body).length === 1 && "status" in body) {
      const statusParsed = questionStatusSchema.safeParse(body.status);
      if (!statusParsed.success) {
        return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
      }
      const group = await prisma.$transaction(async (tx) => {
        const g = await tx.questionGroup.update({
          where: { id },
          data: { status: statusParsed.data },
        });
        await tx.question.updateMany({
          where: { groupId: id },
          data: { status: statusParsed.data },
        });
        return g;
      });
      return NextResponse.json({ ok: true, group });
    }

    const parsed = questionGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu nhóm câu hỏi không hợp lệ.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.questionGroup.findUnique({
        where: { id },
        include: { questions: true },
      });
      if (!existing) {
        throw new Error("NOT_FOUND");
      }

      const incomingIds = new Set(v.questions.map((q) => q.id).filter(Boolean) as string[]);
      const toDelete = existing.questions
        .filter((q) => !incomingIds.has(q.id))
        .map((q) => q.id);

      if (toDelete.length > 0) {
        await tx.question.deleteMany({ where: { id: { in: toDelete } } });
      }

      await tx.questionGroup.update({
        where: { id },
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
        },
      });

      for (let i = 0; i < v.questions.length; i++) {
        const q = v.questions[i];
        if (q.id && existing.questions.some((eq) => eq.id === q.id)) {
          await tx.question.update({
            where: { id: q.id },
            data: {
              orderInGroup: i + 1,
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
            },
          });
        } else {
          await tx.question.create({
            data: {
              groupId: id,
              orderInGroup: i + 1,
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
            },
          });
        }
      }

      return tx.questionGroup.findUnique({
        where: { id },
        include: { questions: { orderBy: { orderInGroup: "asc" } } },
      });
    });

    return NextResponse.json({ ok: true, group: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (
      (err instanceof Error && err.message === "NOT_FOUND") ||
      (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025")
    ) {
      return NextResponse.json({ error: "Không tìm thấy nhóm câu hỏi." }, { status: 404 });
    }
    return NextResponse.json({ error: "Không thể cập nhật nhóm câu hỏi." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    await prisma.questionGroup.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "Không tìm thấy nhóm câu hỏi." }, { status: 404 });
    }
    return NextResponse.json({ error: "Không thể xóa nhóm câu hỏi." }, { status: 500 });
  }
}
