import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { questionStatusSchema, singleQuestionSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const question = await prisma.question.findUnique({ where: { id } });
    if (!question) {
      return NextResponse.json({ error: "Không tìm thấy câu hỏi." }, { status: 404 });
    }
    return NextResponse.json({ question });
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
    await requireAdminApi();
    const { id } = await context.params;
    const body = await request.json();

    // Cho phép cập nhật nhanh trạng thái nháp / đã duyệt
    if (Object.keys(body).length === 1 && "status" in body) {
      const statusParsed = questionStatusSchema.safeParse(body.status);
      if (!statusParsed.success) {
        return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
      }
      const updated = await prisma.question.update({
        where: { id },
        data: { status: statusParsed.data },
      });
      return NextResponse.json({ ok: true, question: updated });
    }

    const parsed = singleQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const updated = await prisma.question.update({
      where: { id },
      data: {
        part: v.part,
        topic: v.topic,
        difficulty: v.difficulty,
        status: v.status,
        prompt: v.prompt,
        optionA: v.optionA,
        optionB: v.optionB,
        optionC: v.optionC,
        optionD: v.part === 2 ? null : v.optionD || null,
        correctOption: v.correctOption,
        explanation: v.explanation,
        audioPath: v.audioPath || null,
        imagePath: v.imagePath || null,
        audioScript: v.audioScript || null,
      },
    });

    return NextResponse.json({ ok: true, question: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "Không tìm thấy câu hỏi." }, { status: 404 });
    }
    return NextResponse.json({ error: "Không thể cập nhật câu hỏi." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    await prisma.question.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "Không tìm thấy câu hỏi." }, { status: 404 });
    }
    return NextResponse.json({ error: "Không thể xóa câu hỏi." }, { status: 500 });
  }
}
