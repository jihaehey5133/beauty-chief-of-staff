import type { NewsItem } from "@/lib/news";
import { JUNK_TITLES } from "@/lib/news-sources";
import type { Deal } from "@/lib/deals";

// A headline that looks like a deal announcement, read apart into buyer, target and (if stated) price.
// These are GUESSES from a headline: the page labels them "unconfirmed" until you add them.
export type DealCandidate = {
  acquiror: string;
  target: string;
  announcedOn: string; // YYYY-MM-DD (the article's date)
  priceUsdM: number | null;
  sourceUrl: string;
  sourceName: string;
  headline: string;
};

const BEAUTY = /beauty|skin|cosmetic|makeup|make-up|fragrance|perfume|\bhair|sunscreen|sun ?care|personal care|salon|nail|serum|haircare|wellness|dermat|aesthetic|injectable|med ?spa|botox|dermal filler|plastic surg/i;

// Shopping / consumer headlines that merely contain the word "buy".
const NOT_A_DEAL = /advent calendar|beauty box|prime day|black friday|cyber monday|gift|\bworth £|reduced|discount|best .* to buy|reasons to buy|should you buy|worth buying|is it too late|stock|shares|price target|analyst|portfolio|earnings/i;

// "Y acquired by X", "Y sold to X"  -> the TARGET is on the left. Checked first.
const TARGET_FIRST = /^(.{2,80}?)\s+(?:acquired|bought|purchased|snapped up|sold|to be acquired|taken over)\s+(?:by|to)\s+(.{2,70})$/i;
// "X sold Y to Z" -> buyer is the last name.
const SELLER_FIRST = /^(.{2,60}?)\s+sold\s+(.{2,60}?)\s+to\s+(.{2,100})$/i;
// "X to acquire Y", "X buys Y", "X completes acquisition of Y" -> the BUYER is on the left.
const BUYER_FIRST = /^(.{2,70}?)\s+(?:(?:set|poised|plans|moves|looks|ready|nears (?:a )?deal|signs (?:an )?agreement|signs (?:a )?deal) to (?:acquire|buy|purchase)|to acquire|acquires|to buy|buys|bought|snaps up|to snap up|takes over|to take over|agrees to (?:buy|acquire)|has acquired|completes (?:the )?acquisition of|to purchase|purchases)\s+(.{2,90})$/i;

// Where a name stops and the rest of the headline starts ("... for $1.5 billion", "... from Blackstone").
const TAIL = /\s+(?:(?:for|in a|in an|in|from|as|with|at|amid|after|to boost|to expand|to grow|to bolster|to strengthen|to build|to add|to enter|to bring|to deepen|to widen|to offer)\b|[—–:,|-]).*$/i;
// Descriptors in front of the real name: "California-based", "US firm", "century-old skincare brand".
const NATIONALITY = "(?:u\\.?s\\.?|american|korean|french|swiss|german|british|uk|japanese|indian|chinese|italian|spanish|canadian|australian|dutch|swedish|brazilian|london|paris|new york|los angeles)";
const GENERIC = "(?:brand|company|startup|maker|label|business|house|line|firm|specialist|retailer|group|player|developer|producer|manufacturer|distributor|platform|giant|operator|chain|pioneer|leader|veteran)";
// A buyer described like "S.Korea's seafood giant Dongwon": drop the lowercase description, keep "Dongwon".
// Needs lowercase words before the generic word, so real names like "Dongwon Group" are left alone.
const BUYER_DESCRIPTOR = new RegExp(`^(?:[\\w'’.-]+['’]s\\s+)?(?:[a-z-]+\\s+){1,3}${GENERIC}\\s+(?=[A-Z])`);
const LEADING_FILLER = new RegExp(`^(?:the\\s+)?(?:[\\w'’.&+-]+-(?:based|founded|headquartered|born)\\s+)?(?:${NATIONALITY}\\s+)?(?:(?:[\\w'’.&+-]+\\s+){0,3}?${GENERIC}\\s+)?(?=[A-Z0-9])`, "i");
const GENERIC_ONLY = new RegExp(`^(?:${NATIONALITY}\\s+)?(?:[a-z'’-]+\\s+){0,3}${GENERIC}$`, "i");
// "a majority stake in X", "51% stake in X": the target is what comes after "in".
const STAKE_PREFIX = /^(?:a\s+)?(?:\d+(?:\.\d+)?%|majority|minority|controlling|significant)?\s*stake in\s+/i;

// isTarget: only targets get their descriptors stripped ("Korea skincare firm Seraderm" -> "Seraderm");
// a buyer's own name (like "Dongwon Group") must be left alone.
function clean(name: string, isTarget: boolean): string {
  let s = name.replace(STAKE_PREFIX, "");
  s = s.replace(TAIL, "").replace(/[“”"]/g, "").replace(/\s*\([^)]*\)/g, "").replace(/\s+&\s+more$/i, "").trim();
  s = s.replace(/^(?:the|a|an)\s+/i, "");
  if (!isTarget) {
    const b = BUYER_DESCRIPTOR.exec(s);
    if (b && s.length - b[0].length >= 2) s = s.slice(b[0].length);
  }
  if (isTarget) {
    const m = LEADING_FILLER.exec(s);
    if (m && m[0].length > 0 && s.length - m[0].length >= 2) s = s.slice(m[0].length);
    // "Rhode Brand" -> "Rhode"
    const tail = s.replace(/\s+(?:brand|company|startup|label)$/i, "");
    if (tail.length >= 2) s = tail;
  }
  return s.replace(/[.,;:]+$/, "").trim();
}

// Drop a leading label like "EXCLUSIVE:", "Switzerland:", "Beauty Updates:".
function stripLabel(t: string): string {
  const m = /^([^:|]{2,28}):\s+(.+)$/.exec(t);
  return m && m[1].split(/\s+/).length <= 3 ? m[2] : t;
}

function priceOf(title: string): number | null {
  const m = /\$\s?([\d][\d.,]*)\s?(billion|bn|b|million|mn|m)\b/i.exec(title);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  return /^b/i.test(m[2]) ? n * 1000 : n;
}

const BAD_START = /^(?:best|top|shoppers?|why|how|is|are|should|where|when|what|who|\d+\s|beauty (?:buffs|fans|lovers)|these|this|here)/i;

// A plausible company or brand name: starts with a capital/digit, short, not a sentence.
function looksLikeName(s: string): boolean {
  if (s.length < 2 || s.length > 50 || !/^[A-Za-z0-9]/.test(s) || BAD_START.test(s)) return false;
  if (GENERIC_ONLY.test(s)) return false;
  const words = s.split(/\s+/);
  if (words.length > 6) return false;
  const caps = words.filter((w) => /^[A-Z0-9&]/.test(w)).length;
  return caps / words.length >= 0.5;
}

export function parseDealHeadline(title: string): { acquiror: string; target: string; priceUsdM: number | null } | null {
  const t = stripLabel(title.replace(/\s+/g, " ").trim());
  if (NOT_A_DEAL.test(t)) return null;

  let acquiror: string | null = null;
  let target: string | null = null;

  const a = TARGET_FIRST.exec(t);
  const s = SELLER_FIRST.exec(t);
  const b = BUYER_FIRST.exec(t);
  if (a) {
    target = clean(a[1], true);
    acquiror = clean(a[2], false);
  } else if (s) {
    target = clean(s[2], true);
    acquiror = clean(s[3], false);
  } else if (b) {
    acquiror = clean(b[1], false);
    target = clean(b[2], true);
  }
  if (!acquiror || !target || !looksLikeName(acquiror) || !looksLikeName(target)) return null;
  if (/…|\.\.\.|\bstake$/i.test(target)) return null; // cut-off headline, or a stake with no name
  if (/^(?:skincare|skin care|beauty|haircare|hair care|makeup|cosmetics|fragrance|perfume|brand|company|firm|startup|business|personal care|wellness)$/i.test(target)) return null; // no real name
  if (acquiror.toLowerCase() === target.toLowerCase()) return null;
  return { acquiror, target, priceUsdM: priceOf(t) };
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Headlines that look like new deals and are NOT already in the table. One row per target
// (many outlets report the same deal), newest first.
export function findDealCandidates(items: NewsItem[], existing: Pick<Deal, "target" | "source_url">[]): DealCandidate[] {
  const knownTargets = existing.map((d) => norm(d.target)).filter((t) => t.length >= 3);
  const knownUrls = new Set(existing.map((d) => d.source_url).filter(Boolean));
  const byTarget = new Map<string, DealCandidate>();

  for (const it of items) {
    if (!it.publishedAt || !BEAUTY.test(`${it.title} ${it.summary}`)) continue;
    if (JUNK_TITLES.some((re) => re.test(it.title))) continue;
    const parsed = parseDealHeadline(it.title);
    if (!parsed || knownUrls.has(it.url)) continue;

    const tn = norm(parsed.target);
    if (knownTargets.some((k) => tn === k || tn.includes(k) || k.includes(tn))) continue;

    const cand: DealCandidate = {
      ...parsed,
      announcedOn: it.publishedAt.slice(0, 10),
      sourceUrl: it.url,
      sourceName: it.source,
      headline: it.title,
    };
    const prev = byTarget.get(tn);
    // keep the one that states a price, otherwise the earliest report
    if (!prev || (prev.priceUsdM === null && cand.priceUsdM !== null) || (prev.priceUsdM === null === (cand.priceUsdM === null) && cand.announcedOn < prev.announcedOn)) {
      byTarget.set(tn, cand);
    }
  }
  // The same deal sometimes appears with a longer or shorter target name: merge those.
  const list = [...byTarget.entries()].sort((x, y) => x[0].length - y[0].length);
  const kept: [string, DealCandidate][] = [];
  for (const [key, cand] of list) {
    const dup = kept.find(([k, c]) => key.startsWith(k) && norm(c.acquiror) === norm(cand.acquiror));
    if (dup) {
      if (dup[1].priceUsdM === null && cand.priceUsdM !== null) dup[1].priceUsdM = cand.priceUsdM;
    } else kept.push([key, cand]);
  }
  return kept.map(([, c]) => c).sort((a, b) => b.announcedOn.localeCompare(a.announcedOn));
}
