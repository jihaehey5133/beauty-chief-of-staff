// Pure deck-building logic (no server code), used by the flashcard page in the browser.

export type LeaderPerson = {
  id: string;
  name: string;
  role: string | null;
  brand: string;
  brandId: string;
  isPublic: boolean;
  photoId: string | null; // the picture's id (stays the same when its temporary link is renewed)
  photoUrl: string | null; // short-lived signed link to the headshot
};

export type Face = { name: string; photoUrl: string | null };

export type Card = {
  id: string;
  front: string;
  back: string;
  isPublic: boolean;
  photoUrl?: string | null; // headshot, shown with the name on a person card
  faces?: Face[]; // everyone who leads the brand, shown on the back of a brand card
};

export type Mode = "name" | "brand" | "mixed"; // which side you see first
export type Scope = "leaders" | "everyone"; // CEOs and founders only, or every person on file
export type TypeFilter = "all" | "public" | "private";

// "Founder", "Co-founder", "CEO", "Co-CEO", "President and CEO", "Chief Executive": yes.
// "Chairman", "President", "Managing director": no (unless you pick "everyone").
const LEADER = /\b(founder|co-founder|ceo|chief executive)\b/i;
export const isLeader = (role: string | null) => !!role && LEADER.test(role);

// Turn people into cards.
//   name -> brand : one card per person ("Hailey Bieber" / "rhode"), so a brand with a founder AND a different
//                   CEO is quizzed on both. The person's headshot, if you uploaded one, shows with the name.
//   brand -> name : one card per brand ("rhode" / each leader's photo and name).
export function buildCards(people: LeaderPerson[], mode: Mode, scope: Scope, type: TypeFilter): Card[] {
  const chosen = people.filter(
    (p) => (scope === "everyone" || isLeader(p.role)) && (type === "all" || p.isPublic === (type === "public")),
  );

  const personCards: Card[] = chosen.map((p) => ({ id: `p:${p.id}`, front: p.name, back: p.brand, isPublic: p.isPublic, photoUrl: p.photoUrl }));

  const byBrand = new Map<string, { brand: string; isPublic: boolean; faces: Face[] }>();
  for (const p of chosen) {
    const e = byBrand.get(p.brandId) ?? { brand: p.brand, isPublic: p.isPublic, faces: [] };
    if (!e.faces.some((f) => f.name === p.name)) e.faces.push({ name: p.name, photoUrl: p.photoUrl });
    byBrand.set(p.brandId, e);
  }
  const brandCards: Card[] = [...byBrand.entries()].map(([id, e]) => ({
    id: `b:${id}`,
    front: e.brand,
    back: e.faces.map((f) => f.name).join(" · "),
    isPublic: e.isPublic,
    faces: e.faces,
  }));

  return mode === "name" ? personCards : mode === "brand" ? brandCards : [...personCards, ...brandCards];
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- a practice session, and keeping it up to date ----------

export type Session = {
  all: Card[]; // the deck being practised (for "study again")
  queue: Card[]; // cards still to learn; head = the card on screen
  total: number;
  known: number;
  missedIds: string[]; // cards you missed at least once this session
  flipped: boolean;
  done: boolean;
  fullDeck: boolean; // false when practising only the missed ones: new people are not added then
};

export type PeopleDiff = { added: number; removed: number; changed: number; photoLinksOnly: boolean };

const personKey = (p: LeaderPerson) => `${p.name}|${p.role}|${p.brand}|${p.brandId}|${p.isPublic}|${p.photoId}`;

// What changed between two loads of the people list (ignores renewed picture links).
export function diffPeople(prev: LeaderPerson[], next: LeaderPerson[]): PeopleDiff {
  const before = new Map(prev.map((p) => [p.id, personKey(p)]));
  const after = new Map(next.map((p) => [p.id, personKey(p)]));
  let added = 0;
  let changed = 0;
  for (const [id, key] of after) {
    if (!before.has(id)) added++;
    else if (before.get(id) !== key) changed++;
  }
  const removed = [...before.keys()].filter((id) => !after.has(id)).length;
  const urlChanged = next.some((p) => prev.find((q) => q.id === p.id)?.photoUrl !== p.photoUrl);
  return { added, removed, changed, photoLinksOnly: added + removed + changed === 0 && urlChanged };
}

// Fold a freshly built deck into a session that is already in progress, keeping your progress:
//  - cards for people or brands that no longer exist drop out
//  - edited names, brands and photos update in place
//  - new cards are slotted in at random places (only when practising the full deck)
export function reconcileSession(s: Session, fresh: Card[]): { session: Session; added: number; removed: number } {
  if (s.done) return { session: s, added: 0, removed: 0 };
  const freshById = new Map(fresh.map((c) => [c.id, c]));
  const oldIds = new Set(s.all.map((c) => c.id));

  const all = s.all.flatMap((c) => (freshById.has(c.id) ? [freshById.get(c.id)!] : []));
  const queue = s.queue.flatMap((c) => (freshById.has(c.id) ? [freshById.get(c.id)!] : []));
  const removed = s.all.length - all.length;

  let added = 0;
  if (s.fullDeck) {
    for (const c of fresh) {
      if (oldIds.has(c.id)) continue;
      added++;
      all.push(c);
      const pos = 1 + Math.floor(Math.random() * Math.max(1, queue.length)); // never replaces the card on screen
      queue.splice(Math.min(pos, queue.length), 0, c);
    }
  }

  const sameHead = s.queue[0]?.id === queue[0]?.id;
  return {
    session: {
      ...s,
      all,
      queue,
      total: all.length,
      known: all.length - queue.length,
      missedIds: s.missedIds.filter((id) => freshById.has(id)),
      flipped: sameHead ? s.flipped : false,
      done: queue.length === 0,
    },
    added,
    removed,
  };
}
