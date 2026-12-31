import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireUserApi } from "@/lib/auth";
import { generateAndSaveExam } from "@/lib/exam-generator";
import { generateExamSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = await request.json();
    const parsed = generateExamSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Cấu hình tạo đề không hợp lệ.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = await generateAndSaveExam({
      userId: user.id,
      ...parsed.data,
      autoStart: Boolean(body?.autoStart),
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.message,
          shortfalls: result.shortfalls,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tạo đề thi." }, { status: 500 });
  }
}
