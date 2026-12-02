import { cacheLife, cacheTag } from "next/cache";
import { XMLParser } from "fast-xml-parser";
import { FEEDS, SEARCHES, SCIENCE_SEARCHES, DEAL_SEARCHES, BLOCKED_SOURCES, JUNK_TITLES, type FeedSource } from "@/lib/news-sources";
import { orgBatches } from "@/lib/org-watchlist";

export type NewsItem = {
  title: string;
  url: string;
  source: string;
  publishedAt: string | null; // ISO date
  summary: string;
  sourceTopics: string[];
};

export type NewsResult = { items: NewsItem[]; fetchedAt: string; failed: string[] };

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text", processEntities: true });

// ---------- helpers ----------

function str(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return str(v[0]);
  if (typeof v === "object") return str((v as Record<string, unknown>)["#text"]);
  return "";
}

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function plain(html: string): string {
  return decode(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function linkOf(item: Record<string, unknown>): string {
  const l = item.link;
  if (typeof l === "string") return l;
  if (Array.isArray(l)) {
    const alt = l.find((x) => typeof x === "object" && (x as Record<string, string>)["@_rel"] !== "self") ?? l[0];
    return typeof alt === "string" ? alt : str((alt as Record<string, unknown>)?.["@_href"]);
  }
  if (l && typeof l === "object") return str((l as Record<string, unknown>)["@_href"]) || str(l);
  return str(item.guid);
}

function dateOf(item: Record<string, unknown>): string | null {
  const raw = str(item.pubDate) || str(item.published) || str(item.updated) || str(item["dc:date"]);
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseFeed(xml: string, fallbackSource: string, topics: string[]): NewsItem[] {
  const doc = parser.parse(xml);
  const rawItems = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? doc?.["rdf:RDF"]?.item ?? [];
  const list: Record<string, unknown>[] = Array.isArray(rawItems) ? rawItems : [rawItems];

  return list.flatMap((it) => {
    let title = plain(str(it.title));
    const url = linkOf(it).trim();
    if (!title || !/^https?:\/\//i.test(url)) return [];

    // Google News: "Headline - Publisher", with the publisher also in <source>.
    const source = plain(str(it.source)) || fallbackSource;
    if (it.source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));

    let summary = plain(str(it.description) || str(it.summary) || str(it["content:encoded"]) || str(it.content));
    if (summary.length < 40 || summary.toLowerCase().startsWith(title.toLowerCase().slice(0, 30))) summary = "";
    if (summary.length > 300) summary = summary.slice(0, 297).replace(/\s+\S*$/, "") + "...";

    return [{ title, url, source, publishedAt: dateOf(it), summary, sourceTopics: topics }];
  });
}

async function fetchXml(url: string): Promise<string> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(9000),
    headers: { "user-agent": "Mozilla/5.0 (compatible; ChiefOfStaffBot/1.0)", accept: "application/rss+xml, application/atom+xml, text/xml, */*" },
  });
  if (!res.ok) throw new Error(`status ${res.status}`);
  return res.text();
}

function googleUrl(query: string, days: number): string {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:${days}d`)}&hl=en-US&gl=US&ceid=US:en`;
}

function dedupe(items: NewsItem[]): NewsItem[] {
  const seen = new Map<string, NewsItem>();
  for (const it of items) {
    const key = it.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 70);
    const prev = seen.get(key);
    // keep the version with a summary, or the one straight from the publisher
    if (!prev || (!prev.summary && it.summary)) seen.set(key, it);
  }
  return [...seen.values()];
}

function isWorthShowing(it: NewsItem): boolean {
  const src = it.source.toLowerCase();
  if (BLOCKED_SOURCES.some((b) => src.includes(b))) return false;
  // English-language headlines only (drops Korean/Chinese/etc. duplicates of the same story).
  const letters = it.title.match(/\p{L}/gu) ?? [];
  const latin = it.title.match(/\p{Script=Latin}/gu) ?? [];
  if (letters.length > 0 && latin.length / letters.length < 0.7) return false;
  return !JUNK_TITLES.some((re) => re.test(it.title));
}

async function collect(jobs: { name: string; load: () => Promise<NewsItem[]> }[], maxAgeDays: number, maxItems = 250): Promise<NewsResult> {
  const results = await Promise.allSettled(jobs.map((j) => j.load()));
  const failed: string[] = [];
  const all: NewsItem[] = [];
  results.forEach((r, i) => (r.status === "fulfilled" ? all.push(...r.value) : failed.push(jobs[i].name)));

  const cutoff = Date.now() - maxAgeDays * 86_400_000;
  const items = dedupe(all.filter(isWorthShowing))
    .filter((i) => !i.publishedAt || new Date(i.publishedAt).getTime() >= cutoff)
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, maxItems);
  return { items, fetchedAt: new Date().toISOString(), failed };
}

// ---------- cached entry points ----------

// The default feed: every trade source plus every saved Google News search. Cached for 30 minutes;
// the Refresh button clears it (tag "news").
export async function getNews(): Promise<NewsResult> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 7200 });
  cacheTag("news");

  const jobs = [
    ...FEEDS.map((f: FeedSource) => ({
      name: f.name,
      load: async () => parseFeed(await fetchXml(f.url), f.name, f.topics ?? []).filter((i) => !f.filter || f.filter.test(`${i.title} ${i.summary}`)),
    })),
    ...[...SEARCHES, ...SCIENCE_SEARCHES].map((s) => ({
      name: s.label,
      load: async () => parseFeed(await fetchXml(googleUrl(s.query, s.days)), "Google News", []).slice(0, s.cap ?? 12),
    })),
  ];
  return collect(jobs, 30);
}

// News about the Sobaek watchlist organizations (the outreach tracker and the competitor landscape).
// They go out as batched searches, so roughly a dozen requests cover all ~75 of them. Cached for an hour.
export async function getWatchlistNews(): Promise<NewsResult> {
  "use cache";
  cacheLife({ stale: 600, revalidate: 3600, expire: 14400 });
  cacheTag("news");

  const jobs = orgBatches().map((b) => ({
    name: b.label,
    load: async () => parseFeed(await fetchXml(googleUrl(b.query, b.days)), "Google News", []).slice(0, b.cap),
  }));
  // ~75 organizations across ~45 searches, so the usual 250-item cap would drop the quieter ones.
  return collect(jobs, 60, 900);
}

// Any search you type in the box (Google News).
export async function searchNews(query: string): Promise<NewsResult> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  cacheTag("news");

  const q = query.slice(0, 120);
  return collect([{ name: q, load: async () => parseFeed(await fetchXml(googleUrl(q, 30)), "Google News", []) }], 30);
}

// Headlines that might announce a deal: wider searches plus the trade-press feeds. Cached for an hour.
export async function getDealHeadlines(): Promise<NewsResult> {
  "use cache";
  cacheLife({ stale: 600, revalidate: 3600, expire: 14400 });
  cacheTag("news");

  const jobs = [
    ...FEEDS.map((f: FeedSource) => ({
      name: f.name,
      load: async () => parseFeed(await fetchXml(f.url), f.name, f.topics ?? []).filter((i) => !f.filter || f.filter.test(`${i.title} ${i.summary}`)),
    })),
    ...DEAL_SEARCHES.map((s) => ({ name: s.label, load: async () => parseFeed(await fetchXml(googleUrl(s.query, s.days)), "Google News", []).slice(0, s.cap ?? 20) })),
  ];
  return collect(jobs, 60);
}
