import { notFound, redirect } from "next/navigation";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSignedMediaUrlsBatch } from "@/lib/storage";
import { AttemptWorkspace } from "@/components/attempt/attempt-workspace";

export const dynamic = "force-dynamic";

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireUserPage(`/attempts/${id}`);

  // BẢO MẬT: Không bao giờ select correctOption, explanation, audioScript ở trang làm bài!
  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: profile.id },
    select: {
      id: true,
      mode: true,
      status: true,
      expiresAt: true,
      lastSavedAt: true,
      totalQuestions: true,
      exam: {
        select: {
          title: true,
          examQuestions: {
            orderBy: { orderIndex: "asc" },
            select: {
              questionNumber: true,
              question: {
                select: {
                  id: true,
                  part: true,
                  groupId: true,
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
    notFound();
  }

  if (attempt.status === "SUBMITTED") {
    redirect(`/attempts/${attempt.id}/result`);
  }

  const allPaths = attempt.exam.examQuestions.flatMap((eq) => [
    eq.question.group?.audioPath ?? eq.question.audioPath,
    eq.question.group?.imagePath ?? eq.question.imagePath,
  ]);
  const signedMap = await resolveSignedMediaUrlsBatch(allPaths, 3600);

  const questions = attempt.exam.examQuestions.map((eq) => {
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

  const initialAnswers: Record<
    string,
    { selectedOption: "A" | "B" | "C" | "D" | null; isFlagged: boolean }
  > = {};
  for (const ans of attempt.answers) {
    initialAnswers[ans.questionId] = {
      selectedOption: ans.selectedOption as "A" | "B" | "C" | "D" | null,
      isFlagged: ans.isFlagged,
    };
  }

  return (
    <AttemptWorkspace
      attempt={{
        id: attempt.id,
        examTitle: attempt.exam.title,
        mode: attempt.mode,
        expiresAt: attempt.expiresAt.toISOString(),
        lastSavedAt: attempt.lastSavedAt?.toISOString() ?? null,
        serverNow: new Date().toISOString(),
        totalQuestions: attempt.totalQuestions,
      }}
      questions={questions}
      initialAnswers={initialAnswers}
    />
  );
}
