import { AppShell } from "@/components/layout/app-shell";
import { VocabHub, type DeckSummary } from "@/components/vocab/vocab-hub";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function VocabPage() {
  const profile = await requireUserPage("/vocab");
  const now = new Date();

  const [decks, masteredTotal, dueCount, starredCount] = await Promise.all([
    prisma.vocabDeck.findMany({
      where: {
        OR: [{ sourceType: "SYSTEM" }, { userId: profile.id }],
      },
      orderBy: [{ sourceType: "asc" }, { createdAt: "desc" }],
    }),
    prisma.vocabProgress.count({
      where: { userId: profile.id, mastered: true },
    }),
    prisma.vocabProgress.count({
      where: {
        userId: profile.id,
        nextReviewAt: { not: null, lte: now },
      },
    }),
    prisma.vocabProgress.count({
      where: { userId: profile.id, isStarred: true },
    }),
  ]);

  const toSummary = (d: (typeof decks)[number]): DeckSummary => ({
    id: d.id,
    title: d.title,
    topic: d.topic,
    description: d.description,
    sourceType: d.sourceType,
    fileName: d.fileName,
    wordCount: d.wordCount,
    createdAtIso: d.createdAt.toISOString(),
  });

  const systemDecks = decks.filter((d) => d.sourceType === "SYSTEM").map(toSummary);
  const userDecks = decks.filter((d) => d.sourceType !== "SYSTEM").map(toSummary);
  const totalSystemWords = systemDecks.reduce((sum, d) => sum + d.wordCount, 0);

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <VocabHub
          systemDecks={systemDecks}
          userDecks={userDecks}
          totalSystemWords={totalSystemWords}
          masteredTotal={masteredTotal}
          dueCount={dueCount}
          starredCount={starredCount}
        />
      </div>
    </AppShell>
  );
}
