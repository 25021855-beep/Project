import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireUserApi } from "@/lib/auth";
import { createWrongRetryExam } from "@/lib/exam-generator";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = await request.json().catch(() => ({}));
    const attemptId =
      typeof body?.attemptId === "string" && body.attemptId.trim()
        ? body.attemptId.trim()
        : undefined;

    const result = await createWrongRetryExam({
      userId: user.id,
      attemptId,
      title: typeof body?.title === "string" ? body.title : undefined,
      autoStart: Boolean(body?.autoStart),
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tạo đề làm lại câu sai." }, { status: 500 });
  }
}
