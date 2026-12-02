import type { NewsItem } from "@/lib/news";
import { AESTHETICS_RE, BIOTECH_SKIN_RE, type Topic } from "@/lib/news-sources";
import { matchOrgs, type Org } from "@/lib/org-watchlist";

export type CompanyRef = { id: string; name: string; is_public: boolean };

// Lower-case, accents removed, punctuation turned into single spaces: "L'Oréal" -> "l oreal", "Dr.Jart+" -> "dr jart".
function tokens(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// "Estée Lauder Companies" should also be found as "Estée Lauder".
const SUFFIXES = /\b(companies|company|inc|corp|corporation|co|group|holdings|beauty|cosmetics|since \d{4})\b/g;
function coreName(name: string): string {
  const core = tokens(name.replace(/\(.*?\)/g, "")).replace(SUFFIXES, " ").replace(/^the /, "").replace(/\s+/g, " ").trim();
  return core || tokens(name);
}

// Brand names that are also everyday words: only count them with the exact capitalisation AND beauty context.
const AMBIGUOUS: Record<string, RegExp> = {
  fresh: /\bFresh\b/,
  ordinary: /\bThe Ordinary\b/,
  rhode: /\b[Rr]hode\b(?! Island)/,
};
const BEAUTY_CONTEXT = /beauty|skin|cosmetic|makeup|sephora|fragrance|hair|sunscreen|serum|moisturi/i;

export type Matcher = { company: CompanyRef; test: (title: string, text: string) => boolean };

export function buildMatchers(companies: CompanyRef[]): Matcher[] {
  return companies.flatMap((company) => {
    const core = coreName(company.name);
    if (core.length < 4) return [];
    const ambiguous = AMBIGUOUS[core];
    if (ambiguous) {
      return [{ company, test: (_title: string, text: string) => ambiguous.test(text) && BEAUTY_CONTEXT.test(text) }];
    }
    const needle = ` ${core} `;
    return [{ company, test: (_title: string, text: string) => ` ${tokens(text)} `.includes(needle) }];
  });
}

const MA = /\b(acqui\w*|merger|merges?|merged|buyout|takeover|divest\w*|to buy|buys|bought|to sell|sale of|minority stake|majority stake|stake in|snaps up|sells? (?:its|a|the) )/i;
const SUN = /sunscreen|sun ?care|\bSPF\b|sunblock/i;
const BIG_PUBLIC = /est[ée]e lauder|l['’]or[ée]al|e\.l\.f|shiseido|kenvue|amorepacific/i;

// `orgs` are Sobaek watchlist organizations named in the story (the outreach tracker and competitor
// landscape). They are separate from `companies`, which are the beauty CRM.
export type TaggedItem = NewsItem & { topics: Topic[]; companies: CompanyRef[]; orgs: Org[] };

export function tagItems(items: NewsItem[], companies: CompanyRef[]): TaggedItem[] {
  const matchers = buildMatchers(companies);
  return items.map((item) => {
    const text = `${item.title} ${item.summary}`;
    const matched = matchers.filter((m) => m.test(item.title, text)).map((m) => m.company);
    // Tags only count companies named in the HEADLINE, so a passing mention doesn't count.
    const inTitle = matchers.filter((m) => m.test(item.title, item.title)).map((m) => m.company);

    // Watchlist organizations: a name in the headline is a real hit; a name only in the summary is a mention.
    const orgHits = matchOrgs(item.title, item.summary);
    const orgs = orgHits.map((h) => h.org);

    const topics = new Set<Topic>();
    if (orgHits.some((h) => h.inTitle)) topics.add("Watchlist");
    if (BIOTECH_SKIN_RE.test(text)) topics.add("Biotech skincare");
    if (MA.test(item.title)) topics.add("M&A");
    if (SUN.test(text)) topics.add("Sunscreen");
    if (AESTHETICS_RE.test(text) || item.sourceTopics.includes("Aesthetics")) topics.add("Aesthetics");
    if (BIG_PUBLIC.test(item.title) || inTitle.some((c) => c.is_public)) topics.add("Public companies");
    if (item.sourceTopics.includes("Indie brands") || inTitle.some((c) => !c.is_public)) topics.add("Indie brands");
    return { ...item, topics: [...topics], companies: matched, orgs };
  });
}
