import { NextRequest, NextResponse } from "next/server";
import type { ExamMode } from "@prisma/client";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isListeningPart } from "@/lib/toeic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id: examId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const forceNew = Boolean(body?.forceNew);
    const requestedMode: ExamMode | undefined =
      body?.mode === "PRACTICE" || body?.mode === "EXAM" ? body.mode : undefined;

    const exam = await prisma.exam.findFirst({
      where: { id: examId, userId: user.id },
      include: {
        examQuestions: {
          include: {
            question: { select: { part: true } },
          },
          orderBy: { orderIndex: "asc" },
        },
      },
    });

    if (!exam) {
      return NextResponse.json({ error: "Không tìm thấy đề thi." }, { status: 404 });
    }

    if (!forceNew) {
      const existing = await prisma.attempt.findFirst({
        where: {
          examId: exam.id,
          userId: user.id,
          status: "IN_PROGRESS",
          expiresAt: { gt: new Date() },
        },
        orderBy: { startedAt: "desc" },
        select: { id: true },
      });
      if (existing) {
        return NextResponse.json({ ok: true, attemptId: existing.id, resumed: true });
      }
    }

    const listeningTotal = exam.examQuestions.filter((eq) =>
      isListeningPart(eq.question.part)
    ).length;
    const readingTotal = exam.examQuestions.length - listeningTotal;
    const startedAt = new Date();
    const expiresAt = new Date(
      startedAt.getTime() + exam.durationMinutes * 60 * 1000
    );

    const attempt = await prisma.attempt.create({
      data: {
        examId: exam.id,
        userId: user.id,
        mode: requestedMode ?? exam.mode,
        status: "IN_PROGRESS",
        startedAt,
        expiresAt,
        totalQuestions: exam.examQuestions.length,
        listeningTotal,
        readingTotal,
      },
      select: { id: true },
    });

    return NextResponse.json(
      { ok: true, attemptId: attempt.id, resumed: false },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể bắt đầu làm bài." }, { status: 500 });
  }
}
