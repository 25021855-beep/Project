import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const renameExamSchema = z.object({
  title: z.string().trim().min(2, "Tên đề tối thiểu 2 ký tự.").max(150, "Tên đề tối đa 150 ký tự."),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = renameExamSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Tên đề không hợp lệ." },
        { status: 400 }
      );
    }

    const updated = await prisma.exam.updateMany({
      where: { id, userId: user.id },
      data: { title: parsed.data.title },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy đề thi hoặc bạn không có quyền sửa." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, title: parsed.data.title });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể đổi tên đề thi." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;

    const deleted = await prisma.exam.deleteMany({
      where: { id, userId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy đề thi hoặc bạn không có quyền xóa." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể xóa đề thi." }, { status: 500 });
  }
}
