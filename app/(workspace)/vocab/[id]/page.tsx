import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { DeckDetailClient } from "@/components/vocab/deck-detail-client";
import type { VocabWordClient } from "@/components/vocab/flashcard-mode";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function VocabDeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireUserPage(`/vocab/${id}`);

  const deck = await prisma.vocabDeck.findFirst({
    where: {
      id,
      OR: [{ sourceType: "SYSTEM" }, { userId: profile.id }],
    },
  });

  if (!deck) {
    notFound();
  }

  const words = await prisma.vocabWord.findMany({
    where: { deckId: deck.id },
    orderBy: { createdAt: "desc" },
    take: 1000,
    include: {
      progress: {
        where: { userId: profile.id },
        take: 1,
      },
    },
  });

  const initialWords: VocabWordClient[] = words.map((w) => {
    const p = w.progress[0];
    return {
      id: w.id,
      deckId: w.deckId,
      term: w.term,
      wordType: w.wordType,
      phonetic: w.phonetic,
      meaningVi: w.meaningVi,
      exampleEn: w.exampleEn,
      exampleVi: w.exampleVi,
      wordForms: w.wordForms,
      topic: w.topic,
      isSystem: w.isSystem,
      mastered: Boolean(p?.mastered),
      isStarred: Boolean(p?.isStarred),
      correctCount: p?.correctCount ?? 0,
      wrongCount: p?.wrongCount ?? 0,
      repetitions: p?.repetitions ?? 0,
      intervalDays: p?.intervalDays ?? 0,
      nextReviewAt: p?.nextReviewAt ? p.nextReviewAt.toISOString() : null,
    };
  });

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <DeckDetailClient
          deck={{
            id: deck.id,
            title: deck.title,
            topic: deck.topic,
            description: deck.description,
            sourceType: deck.sourceType,
            fileName: deck.fileName,
            wordCount: deck.wordCount,
          }}
          initialWords={initialWords}
          canEdit={deck.sourceType !== "SYSTEM" && deck.userId === profile.id}
        />
      </div>
    </AppShell>
  );
}
