"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  buildCards,
  diffPeople,
  isLeader,
  reconcileSession,
  shuffle,
  type Card,
  type LeaderPerson,
  type Mode,
  type Scope,
  type Session,
  type TypeFilter,
} from "@/lib/flashcards-core";
import { buttonCls } from "@/components/ui";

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

// A headshot. If its temporary link has expired the picture quietly disappears (Refresh renews it).
function Face({ url, className }: { url: string; className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" referrerPolicy="no-referrer" className={className} onError={(e) => (e.currentTarget.style.display = "none")} />
  );
}

// Practice who leads which brand: flip a card, then say whether you knew it.
// Cards you miss come back a few cards later until you get them.
// The deck keeps itself in step with the Companies page (people, headshots, added and deleted brands).
export default function FlashcardDeck({ people }: { people: LeaderPerson[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("name");
  const [scope, setScope] = useState<Scope>("leaders");
  const [type, setType] = useState<TypeFilter>("all");
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshing, startRefresh] = useTransition();

  const cards = useMemo(() => buildCards(people, mode, scope, type), [people, mode, scope, type]);
  const leaderCount = people.filter((p) => isLeader(p.role)).length;
  const brandCount = new Set(people.map((p) => p.brandId)).size;
  const photoCount = people.filter((p) => p.photoUrl).length;

  // ---------- refresh mode ----------
  const lastRefresh = useRef(0);
  const manualRefresh = useRef(false); // true when YOU pressed Refresh (so we always confirm); automatic refreshes stay quiet
  const refresh = useCallback(
    (manual = false) => {
      lastRefresh.current = Date.now();
      if (manual) manualRefresh.current = true;
      startRefresh(() => router.refresh());
    },
    [router],
  );

  // Come back to this tab -> re-read everything (at most every 15 seconds). Also every 30 minutes,
  // because the headshot links expire after an hour.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastRefresh.current > 15_000) refresh(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    const timer = window.setInterval(() => refresh(false), 30 * 60_000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.clearInterval(timer);
    };
  }, [refresh]);

  // When fresh people arrive, fold them into the session in progress (keeping your progress) and say what changed.
  const prevPeople = useRef(people);
  const sessionRef = useRef<Session | null>(null);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);
  useEffect(() => {
    if (prevPeople.current === people) return;
    const diff = diffPeople(prevPeople.current, people);
    prevPeople.current = people;
    lastRefresh.current = Date.now();
    const manual = manualRefresh.current;
    manualRefresh.current = false;

    if (sessionRef.current) setSession(reconcileSession(sessionRef.current, buildCards(people, mode, scope, type)).session);

    const parts = [
      diff.added > 0 && `${diff.added} new ${diff.added === 1 ? "person" : "people"}`,
      diff.removed > 0 && `${diff.removed} removed`,
      diff.changed > 0 && `${diff.changed} updated`,
    ].filter(Boolean);
    if (parts.length > 0) setNotice(`Deck refreshed: ${parts.join(", ")}.`);
    else if (manual) setNotice("Deck refreshed: everything is already up to date.");
  }, [people, mode, scope, type]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 8000);
    return () => window.clearTimeout(t);
  }, [notice]);

  // ---------- practice ----------
  const start = useCallback((deck: Card[], fullDeck: boolean) => {
    setSession({ all: deck, queue: shuffle(deck), total: deck.length, known: 0, missedIds: [], flipped: false, done: false, fullDeck });
  }, []);

  const flip = useCallback(() => setSession((s) => (s && !s.done ? { ...s, flipped: !s.flipped } : s)), []);

  const got = useCallback(() => {
    setSession((s) => {
      if (!s || s.done) return s;
      const queue = s.queue.slice(1);
      return { ...s, queue, known: s.known + 1, flipped: false, done: queue.length === 0 };
    });
  }, []);

  const missed = useCallback(() => {
    setSession((s) => {
      if (!s || s.done) return s;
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

  const refreshBar = (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <button type="button" onClick={() => refresh(true)} disabled={refreshing} className="font-medium underline hover:text-ink disabled:opacity-60">
        {refreshing ? "Refreshing..." : "Refresh deck"}
      </button>
      <span>Picks up people, headshots and brands you add or delete on the Companies page. It also refreshes when you come back to this tab.</span>
    </div>
  );
  const noticeBar = notice && (
    <p role="status" className="mb-3 rounded-lg border border-pistachio bg-todo-bg px-3 py-2 text-sm text-pistachio-ink">
      {notice}
    </p>
  );

  // ---------- deck setup ----------
  if (!session) {
    return (
      <div className="max-w-xl">
        {noticeBar}
        <div className="space-y-6 rounded-2xl border border-line bg-surface p-6">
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
            <button type="button" disabled={cards.length === 0} onClick={() => start(cards, true)} className={buttonCls}>
              {cards.length === 0 ? "No cards for this choice" : `Start (${cards.length} cards)`}
            </button>
            <p className="mt-3 text-xs text-muted">
              Each person is their own card, so a brand with a founder and a different CEO shows up for both. {photoCount} {photoCount === 1 ? "person has" : "people have"} a headshot, which shows with their name. &quot;Brand → Names&quot; shows the brand and asks for everyone who leads it. Space flips a card, ← means missed, → means got it (from either side of the card).
            </p>
          </div>
        </div>
        {refreshBar}
      </div>
    );
  }

  // ---------- finished ----------
  if (session.done) {
    const missedCards = session.all.filter((c) => session.missedIds.includes(c.id));
    const firstTry = session.total - missedCards.length;
    return (
      <div className="max-w-xl">
        {noticeBar}
        <div className="space-y-5 rounded-2xl border border-line bg-surface p-6">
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
                  <li key={c.id} className="flex items-center gap-2.5">
                    {c.photoUrl && <Face url={c.photoUrl} className="h-8 w-8 rounded-lg object-cover" />}
                    <span>
                      <span className="font-medium">{c.front}</span> <span className="text-muted">→</span> {c.back}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {missedCards.length > 0 && (
              <button type="button" onClick={() => start(missedCards, false)} className={buttonCls}>
                Practice the {missedCards.length} I missed
              </button>
            )}
            <button
              type="button"
              onClick={() => start(session.all, session.fullDeck)}
              className={missedCards.length > 0 ? "text-sm text-muted underline hover:text-ink" : buttonCls}
            >
              Study the whole deck again
            </button>
            <button type="button" onClick={() => setSession(null)} className="text-sm text-muted underline hover:text-ink">
              Change deck
            </button>
          </div>
        </div>
        {refreshBar}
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
      {noticeBar}
      <div className="mb-3 flex items-center justify-between text-xs text-muted">
        <span>
          {session.known} of {session.total} learned · {session.queue.length} to go
        </span>
        <span className="flex gap-3">
          <button type="button" onClick={() => refresh(true)} disabled={refreshing} className="underline hover:text-ink disabled:opacity-60">
            {refreshing ? "Refreshing..." : "Refresh deck"}
          </button>
          <button type="button" onClick={() => setSession(null)} className="underline hover:text-ink">
            End session
          </button>
        </span>
      </div>
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-pistachio" style={{ width: `${(session.known / session.total) * 100}%` }} />
      </div>

      <button
        type="button"
        onClick={flip}
        aria-label="Flip card"
        className={`grid min-h-[320px] w-full place-items-center rounded-3xl border p-8 text-center ${
          session.flipped ? "border-pistachio bg-todo-bg" : "border-line bg-surface hover:border-muted"
        }`}
      >
        <div className="w-full">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{session.flipped ? backLabel : frontLabel}</div>

          {!session.flipped ? (
            <>
              {card.photoUrl && <Face url={card.photoUrl} className="mx-auto mb-4 h-36 w-36 rounded-2xl object-cover" />}
              <div className="font-serif text-[44px] leading-tight text-aubergine">{card.front}</div>
              <div className="mt-6 text-xs text-muted">Click or press Space to flip</div>
            </>
          ) : isBrandCard && card.faces ? (
            <ul className="space-y-3">
              {card.faces.map((f) => (
                <li key={f.name} className="flex items-center justify-center gap-3">
                  {f.photoUrl && <Face url={f.photoUrl} className="h-14 w-14 rounded-xl object-cover" />}
                  <span className="font-serif text-3xl leading-tight text-pistachio-ink">{f.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="font-serif text-[44px] leading-tight text-pistachio-ink">{card.back}</div>
          )}
        </div>
      </button>

      <div className="mt-4 flex h-11 items-center justify-center gap-3">
        <button type="button" onClick={missed} className="rounded-lg border border-line bg-surface px-5 py-2 text-sm font-semibold text-ink hover:border-drop hover:text-drop">
          ← Missed it
        </button>
        <button type="button" onClick={flip} className="rounded-lg border border-line bg-surface px-5 py-2 text-sm font-semibold text-ink hover:border-muted">
          Flip
        </button>
        <button type="button" onClick={got} className={buttonCls}>
          Got it →
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-muted">Space flips · ← missed · → got it. The arrows work from either side of the card.</p>
    </div>
  );
}
