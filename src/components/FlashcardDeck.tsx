"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { buildCards, isLeader, shuffle, type Card, type LeaderPerson, type Mode, type Scope, type TypeFilter } from "@/lib/flashcards-core";
import { buttonCls } from "@/components/ui";

type Session = {
  all: Card[]; // the whole deck (for "study again")
  queue: Card[]; // cards still to learn; head = the card on screen
  total: number;
  known: number;
  missedIds: string[]; // cards you missed at least once this session
  flipped: boolean;
  done: boolean;
};

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
        active ? "border-aubergine bg-aubergine text-surface" : "border-line bg-surface text-ink hover:border-muted"
      }`}
    >
      {children}
    </button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

// Practice who leads which brand: flip a card, then say whether you knew it.
// Cards you miss come back a few cards later until you get them.
export default function FlashcardDeck({ people }: { people: LeaderPerson[] }) {
  const [mode, setMode] = useState<Mode>("name");
  const [scope, setScope] = useState<Scope>("leaders");
  const [type, setType] = useState<TypeFilter>("all");
  const [session, setSession] = useState<Session | null>(null);

  const cards = useMemo(() => buildCards(people, mode, scope, type), [people, mode, scope, type]);
  const leaderCount = people.filter((p) => isLeader(p.role)).length;
  const brandCount = new Set(people.map((p) => p.brandId)).size;

  const start = useCallback((deck: Card[]) => {
    setSession({ all: deck, queue: shuffle(deck), total: deck.length, known: 0, missedIds: [], flipped: false, done: false });
  }, []);

  const flip = useCallback(() => setSession((s) => (s && !s.done ? { ...s, flipped: !s.flipped } : s)), []);

  const got = useCallback(() => {
    setSession((s) => {
      if (!s || s.done || !s.flipped) return s;
      const queue = s.queue.slice(1);
      return { ...s, queue, known: s.known + 1, flipped: false, done: queue.length === 0 };
    });
  }, []);

  const missed = useCallback(() => {
    setSession((s) => {
      if (!s || s.done || !s.flipped) return s;
      const [head, ...rest] = s.queue;
      const pos = Math.min(3, rest.length); // come back after a few other cards
      const queue = [...rest.slice(0, pos), head, ...rest.slice(pos)];
      return { ...s, queue, flipped: false, missedIds: s.missedIds.includes(head.id) ? s.missedIds : [...s.missedIds, head.id] };
    });
  }, []);

  // Keyboard: Space / Enter flips, Left arrow = missed, Right arrow = got it.
  useEffect(() => {
    if (!session || session.done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        flip();
      } else if (e.key === "ArrowRight") got();
      else if (e.key === "ArrowLeft") missed();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session, flip, got, missed]);

  // ---------- deck setup ----------
  if (!session) {
    return (
      <div className="max-w-xl space-y-6 rounded-2xl border border-line bg-surface p-6">
        <Row label="What you see first">
          <Chip active={mode === "name"} onClick={() => setMode("name")}>
            Name → Brand
          </Chip>
          <Chip active={mode === "brand"} onClick={() => setMode("brand")}>
            Brand → Names
          </Chip>
          <Chip active={mode === "mixed"} onClick={() => setMode("mixed")}>
            Mixed
          </Chip>
        </Row>
        <Row label="Who">
          <Chip active={scope === "leaders"} onClick={() => setScope("leaders")}>
            CEOs &amp; founders ({leaderCount})
          </Chip>
          <Chip active={scope === "everyone"} onClick={() => setScope("everyone")}>
            Everyone on file ({people.length})
          </Chip>
        </Row>
        <Row label="Brands">
          <Chip active={type === "all"} onClick={() => setType("all")}>
            All ({brandCount})
          </Chip>
          <Chip active={type === "public"} onClick={() => setType("public")}>
            Public
          </Chip>
          <Chip active={type === "private"} onClick={() => setType("private")}>
            Private
          </Chip>
        </Row>

        <div>
          <button type="button" disabled={cards.length === 0} onClick={() => start(cards)} className={buttonCls}>
            {cards.length === 0 ? "No cards for this choice" : `Start (${cards.length} cards)`}
          </button>
          <p className="mt-3 text-xs text-muted">
            Each person is their own card, so a brand with a founder and a different CEO shows up for both. &quot;Brand → Names&quot; shows the brand and asks for everyone who leads it. Space flips a card, ← means missed, → means got it.
          </p>
        </div>
      </div>
    );
  }

  // ---------- finished ----------
  if (session.done) {
    const missedCards = session.all.filter((c) => session.missedIds.includes(c.id));
    const firstTry = session.total - missedCards.length;
    return (
      <div className="max-w-xl space-y-5 rounded-2xl border border-line bg-surface p-6">
        <div>
          <div className="font-serif text-5xl leading-none text-aubergine">
            {firstTry}
            <span className="text-3xl text-muted"> / {session.total}</span>
          </div>
          <div className="mt-1 text-sm text-muted">right on the first try</div>
        </div>

        {missedCards.length > 0 && (
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Ones that tripped you up</div>
            <ul className="space-y-1.5 text-sm">
              {missedCards.map((c) => (
                <li key={c.id}>
                  <span className="font-medium">{c.front}</span> <span className="text-muted">→</span> {c.back}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {missedCards.length > 0 && (
            <button type="button" onClick={() => start(missedCards)} className={buttonCls}>
              Practice the {missedCards.length} I missed
            </button>
          )}
          <button type="button" onClick={() => start(session.all)} className={missedCards.length > 0 ? "text-sm text-muted underline hover:text-ink" : buttonCls}>
            Study the whole deck again
          </button>
          <button type="button" onClick={() => setSession(null)} className="text-sm text-muted underline hover:text-ink">
            Change deck
          </button>
        </div>
      </div>
    );
  }

  // ---------- a card ----------
  const card = session.queue[0];
  const isBrandCard = card.id.startsWith("b:");
  const frontLabel = isBrandCard ? "Brand" : "Name";
  const backLabel = isBrandCard ? "Founder / CEO" : "Brand";

  return (
    <div className="max-w-xl">
      <div className="mb-3 flex items-center justify-between text-xs text-muted">
        <span>
          {session.known} of {session.total} learned · {session.queue.length} to go
        </span>
        <button type="button" onClick={() => setSession(null)} className="underline hover:text-ink">
          End session
        </button>
      </div>
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-pistachio" style={{ width: `${(session.known / session.total) * 100}%` }} />
      </div>

      <button
        type="button"
        onClick={flip}
        aria-label="Flip card"
        className={`grid min-h-[300px] w-full place-items-center rounded-3xl border p-8 text-center ${
          session.flipped ? "border-pistachio bg-todo-bg" : "border-line bg-surface hover:border-muted"
        }`}
      >
        <div>
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{session.flipped ? backLabel : frontLabel}</div>
          <div className={`font-serif text-[44px] leading-tight ${session.flipped ? "text-pistachio-ink" : "text-aubergine"}`}>
            {session.flipped ? card.back : card.front}
          </div>
          {!session.flipped && <div className="mt-6 text-xs text-muted">Click or press Space to flip</div>}
        </div>
      </button>

      <div className="mt-4 flex h-11 items-center justify-center gap-3">
        {session.flipped ? (
          <>
            <button type="button" onClick={missed} className="rounded-lg border border-line bg-surface px-5 py-2 text-sm font-semibold text-ink hover:border-drop hover:text-drop">
              ← Missed it
            </button>
            <button type="button" onClick={got} className={buttonCls}>
              Got it →
            </button>
          </>
        ) : (
          <button type="button" onClick={flip} className={buttonCls}>
            Show answer
          </button>
        )}
      </div>
    </div>
  );
}
