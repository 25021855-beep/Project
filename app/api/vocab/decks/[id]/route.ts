import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
