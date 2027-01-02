import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchDeckSchema = z.object({
  title: z.string().trim().min(2, "Tên bộ từ tối thiểu 2 ký tự.").max(150).optional(),
  topic: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(400).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchDeckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const updated = await prisma.vocabDeck.updateMany({
      where: {
        id,
        userId: user.id,
        sourceType: { in: ["PDF", "MANUAL"] },
      },
      data: parsed.data,
    });

    if (updated.count === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy bộ từ hoặc bạn không có quyền chỉnh sửa." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể cập nhật bộ từ." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;

    // Chỉ cho phép xóa bộ từ cá nhân (PDF/MANUAL) của chính người dùng — không bao giờ xóa bộ SYSTEM
    const deleted = await prisma.vocabDeck.deleteMany({
      where: {
        id,
        userId: user.id,
        sourceType: { in: ["PDF", "MANUAL"] },
      },
    });

    if (deleted.count === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy bộ từ hoặc bạn không có quyền xóa." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể xóa bộ từ." }, { status: 500 });
  }
}
