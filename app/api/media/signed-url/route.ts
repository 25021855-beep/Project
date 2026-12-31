import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSignedMediaUrl, isPlaceholderPath, isValidStoragePath } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const path = request.nextUrl.searchParams.get("path")?.trim() || "";

    if (!path) {
      return NextResponse.json({ error: "Thiếu đường dẫn file." }, { status: 400 });
    }

    if (isPlaceholderPath(path)) {
      const signedUrl = await createSignedMediaUrl(path);
      return NextResponse.json({ signedUrl });
    }

    if (!isValidStoragePath(path)) {
      return NextResponse.json({ error: "Đường dẫn file không hợp lệ." }, { status: 400 });
    }

    // ADMIN được xem mọi file; USER chỉ được xin signed URL cho media thuộc câu hỏi trong đề mình đã tạo
    if (user.role !== "ADMIN") {
      const allowed = await prisma.examQuestion.findFirst({
        where: {
          exam: { userId: user.id },
          question: {
            OR: [
              { audioPath: path },
              { imagePath: path },
              { group: { audioPath: path } },
              { group: { imagePath: path } },
            ],
          },
        },
        select: { id: true },
      });

      if (!allowed) {
        return NextResponse.json(
          { error: "Bạn không có quyền truy cập file này." },
          { status: 403 }
        );
      }
    }

    const signedUrl = await createSignedMediaUrl(path, 3600);
    if (!signedUrl) {
      return NextResponse.json(
        { error: "Không thể tạo signed URL. Kiểm tra cấu hình Supabase Storage." },
        { status: 500 }
      );
    }

    return NextResponse.json({ signedUrl });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
