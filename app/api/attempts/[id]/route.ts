import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSignedMediaUrlsBatch } from "@/lib/storage";

/**
 * Lấy dữ liệu phiên làm bài.
 * BẢO MẬT: Nếu status !== SUBMITTED, TUYỆT ĐỐI KHÔNG select hoặc trả về
 * correctOption, explanation, audioScript, isCorrect.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;

    const attempt = await prisma.attempt.findFirst({
      where: { id, userId: user.id },
      select: {
        id: true,
        examId: true,
        mode: true,
        status: true,
        startedAt: true,
        expiresAt: true,
        submittedAt: true,
        lastSavedAt: true,
        totalQuestions: true,
        totalCorrect: true,
        listeningCorrect: true,
        listeningTotal: true,
        readingCorrect: true,
        readingTotal: true,
        listeningScore: true,
        readingScore: true,
        estimatedTotalScore: true,
        exam: {
          select: {
            id: true,
            title: true,
            type: true,
            durationMinutes: true,
            examQuestions: {
              orderBy: { orderIndex: "asc" },
              select: {
                questionNumber: true,
                questionId: true,
                question: {
                  select: {
                    id: true,
                    part: true,
                    groupId: true,
                    orderInGroup: true,
                    prompt: true,
                    optionA: true,
                    optionB: true,
                    optionC: true,
                    optionD: true,
                    audioPath: true,
                    imagePath: true,
                    group: {
                      select: {
                        id: true,
                        title: true,
                        part: true,
                        audioPath: true,
                        imagePath: true,
                        passage: true,
                        passage2: true,
                        passage3: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        answers: {
          select: {
            questionId: true,
            selectedOption: true,
            isFlagged: true,
          },
        },
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Không tìm thấy lượt làm bài." }, { status: 404 });
    }

    const allPaths = attempt.exam.examQuestions.flatMap((eq) => [
      eq.question.group?.audioPath ?? eq.question.audioPath,
      eq.question.group?.imagePath ?? eq.question.imagePath,
    ]);
    const signedMap = await resolveSignedMediaUrlsBatch(allPaths, 3600);

    const items = attempt.exam.examQuestions.map((eq) => {
      const q = eq.question;
      const audioPath = q.group?.audioPath ?? q.audioPath;
      const imagePath = q.group?.imagePath ?? q.imagePath;

      return {
        questionNumber: eq.questionNumber,
        id: q.id,
        part: q.part,
        groupId: q.groupId,
        groupTitle: q.group?.title ?? null,
        prompt: q.prompt,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        audioUrl: audioPath ? signedMap.get(audioPath) ?? null : null,
        imageUrl: imagePath ? signedMap.get(imagePath) ?? null : null,
        passage: q.group?.passage ?? null,
        passage2: q.group?.passage2 ?? null,
        passage3: q.group?.passage3 ?? null,
      };
    });

    const answersMap: Record<
      string,
      { selectedOption: "A" | "B" | "C" | "D" | null; isFlagged: boolean }
    > = {};
    for (const ans of attempt.answers) {
      answersMap[ans.questionId] = {
        selectedOption: ans.selectedOption as "A" | "B" | "C" | "D" | null,
        isFlagged: ans.isFlagged,
      };
    }

    return NextResponse.json({
      attempt: {
        id: attempt.id,
        examId: attempt.examId,
        examTitle: attempt.exam.title,
        examType: attempt.exam.type,
        mode: attempt.mode,
        status: attempt.status,
        durationMinutes: attempt.exam.durationMinutes,
        startedAt: attempt.startedAt.toISOString(),
        expiresAt: attempt.expiresAt.toISOString(),
        submittedAt: attempt.submittedAt?.toISOString() ?? null,
        lastSavedAt: attempt.lastSavedAt?.toISOString() ?? null,
        serverNow: new Date().toISOString(),
        totalQuestions: attempt.totalQuestions,
      },
      questions: items,
      answers: answersMap,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Lỗi tải bài làm." }, { status: 500 });
  }
}
