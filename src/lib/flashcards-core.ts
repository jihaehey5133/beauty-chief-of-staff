// Pure deck-building logic (no server code), used by the flashcard page in the browser.

export type LeaderPerson = {
  id: string;
  name: string;
  role: string | null;
  brand: string;
  brandId: string;
  isPublic: boolean;
};

export type Card = {
  id: string;
  front: string;
  back: string;
  isPublic: boolean;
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
//                   CEO is quizzed on both.
//   brand -> name : one card per brand ("rhode" / "Hailey Bieber · Nick Vlahos").
export function buildCards(people: LeaderPerson[], mode: Mode, scope: Scope, type: TypeFilter): Card[] {
  const chosen = people.filter(
    (p) => (scope === "everyone" || isLeader(p.role)) && (type === "all" || p.isPublic === (type === "public")),
  );

  const personCards: Card[] = chosen.map((p) => ({ id: `p:${p.id}`, front: p.name, back: p.brand, isPublic: p.isPublic }));

  const byBrand = new Map<string, { brand: string; isPublic: boolean; names: string[] }>();
  for (const p of chosen) {
    const e = byBrand.get(p.brandId) ?? { brand: p.brand, isPublic: p.isPublic, names: [] };
    if (!e.names.includes(p.name)) e.names.push(p.name);
    byBrand.set(p.brandId, e);
  }
  const brandCards: Card[] = [...byBrand.entries()].map(([id, e]) => ({ id: `b:${id}`, front: e.brand, back: e.names.join(" · "), isPublic: e.isPublic }));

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
