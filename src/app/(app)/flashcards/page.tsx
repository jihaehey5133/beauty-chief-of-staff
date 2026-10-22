import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import FlashcardDeck from "@/components/FlashcardDeck";
import { getLeaderPeople } from "@/lib/flashcards";

async function FlashcardsContent() {
  await connection(); // reads your people and brands, so never prerendered
  const people = await getLeaderPeople();

  if (people.length === 0) {
    return (
      <p className="max-w-xl rounded-xl border border-dashed border-line p-6 text-sm text-muted">
        No people yet. Add founders and CEOs on a company page, or load the starter data on the{" "}
        <Link href="/companies" className="underline">
          Companies
        </Link>{" "}
        page, and the cards appear here.
      </p>
    );
  }
  return <FlashcardDeck people={people} />;
}

export default function FlashcardsPage() {
  return (
    <div className="mx-auto max-w-[900px]">
      <PageHeader eyebrow="Practice" title="Flashcards" />
      <Suspense fallback={<PanelSkeleton rows={4} />}>
        <FlashcardsContent />
      </Suspense>
    </div>
  );
}
