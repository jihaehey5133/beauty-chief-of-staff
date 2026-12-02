import LoadMoreOnScroll from "@/components/LoadMoreOnScroll";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import NewsCard from "@/components/NewsCard";
import DealsTable from "@/components/DealsTable";
import DealEditor from "@/components/DealEditor";
import ImportDeals from "@/components/ImportDeals";
import OrgWatchlist from "@/components/OrgWatchlist";
import { getNews, searchNews, getDealHeadlines } from "@/lib/news";
import { tagItems } from "@/lib/news-match";
import { TOPICS, type Topic } from "@/lib/news-sources";
import { getCompanyRefs, getSavedArticles } from "@/lib/articles";
import { getDeals, sortDeals, fmtMoney, type SortKey } from "@/lib/deals";
import { findDealCandidates } from "@/lib/deal-news";
import { sanitizeRich } from "@/lib/sanitize";
import { timeAgo, formatMedium, nowMs } from "@/lib/dates";
import { unsaveArticle, refreshNews } from "./actions";
import maOverview from "@/data/ma-overview.json";

// The Watchlist view fans out to roughly 45 Google News searches on a cold cache, so give it room.
export const maxDuration = 60;

const SORT_KEYS: SortKey[] = ["date", "target", "acquiror", "price", "multiple"];

type Params = {
  view?: string;
  topic?: string;
  q?: string;
  acq?: string | string[];
  year?: string;
  sort?: string;
  dir?: string;
  news?: string;
  import?: string;
  org?: string; // Watchlist view: the organization to open
  cat?: string; // Watchlist view: the category filter
};

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        active ? "border-aubergine bg-aubergine text-surface" : "border-line bg-surface text-ink hover:border-muted"
      }`}
    >
      {children}
    </Link>
  );
}

function link(p: { view?: string; topic?: string; q?: string }) {
  const sp = new URLSearchParams();
  if (p.view) sp.set("view", p.view);
  if (p.topic) sp.set("topic", p.topic);
  if (p.q) sp.set("q", p.q);
  const s = sp.toString();
  return s ? `/news?${s}` : "/news";
}

type DealState = { acq: string[]; year?: string; q: string; sort: SortKey; dir: "asc" | "desc"; news: boolean };

function dealLink(s: DealState, change: Partial<DealState>): string {
  const n = { ...s, ...change };
  const sp = new URLSearchParams({ view: "deals" });
  n.acq.forEach((a) => sp.append("acq", a));
  if (n.year) sp.set("year", n.year);
  if (n.q) sp.set("q", n.q);
  if (n.sort !== "date" || n.dir !== "desc") {
    sp.set("sort", n.sort);
    sp.set("dir", n.dir);
  }
  if (!n.news) sp.set("news", "0");
  return `/news?${sp.toString()}`;
}

function updatedAt(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

async function NewsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection(); // headlines are time-sensitive and use your login, so never prerender
  const sp = await searchParams;
  const view = sp.view === "saved" || sp.view === "deals" || sp.view === "playbook" || sp.view === "watch" ? sp.view : "latest";
  const topic = (TOPICS as readonly string[]).includes(sp.topic ?? "") ? (sp.topic as Topic) : undefined;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const now = nowMs();

  const [saved, companies] = await Promise.all([getSavedArticles(), getCompanyRefs()]);

  const nav = (
    <div className="mb-5 flex flex-wrap gap-2">
      <Chip href="/news" active={view === "latest"}>
        Latest
      </Chip>
      <Chip href="/news?view=saved" active={view === "saved"}>
        Saved ({saved.length})
      </Chip>
      <Chip href="/news?view=deals" active={view === "deals" || view === "playbook"}>
        M&amp;A deals
      </Chip>
      <Chip href="/news?view=watch" active={view === "watch"}>
        Watchlist
      </Chip>
    </div>
  );

  // ---- Sobaek watchlist: the outreach tracker and competitor landscape, for call prep ----
  if (view === "watch") {
    return (
      <div className="max-w-[1100px]">
        {nav}
        <OrgWatchlist orgId={sp.org} category={sp.cat} savedUrls={new Set(saved.map((s) => s.url))} now={now} />
      </div>
    );
  }

  // ---- M&A playbook: your original write-up (read-only) ----
  if (view === "playbook") {
    return (
      <div className="max-w-[900px]">
        {nav}
        <Link href="/news?view=deals" className="mb-4 inline-block text-xs text-muted underline">
          ← Back to the deals table
        </Link>
        <div className="rich rounded-2xl border border-line bg-surface p-6" dangerouslySetInnerHTML={{ __html: sanitizeRich(maOverview.html) }} />
      </div>
    );
  }

  // ---- M&A deals table ----
  if (view === "deals") {
    const [{ deals, missing }, headlines] = await Promise.all([getDeals(), getDealHeadlines()]);

    if (missing) {
      return (
        <>
          {nav}
          <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">
            The deals table isn&apos;t in your database yet. In Supabase, open the SQL Editor and run the &quot;M&amp;A deals&quot; SQL from <code>supabase/schema.sql</code>, then refresh this page.
          </p>
        </>
      );
    }

    const acqList = Array.isArray(sp.acq) ? sp.acq : sp.acq ? [sp.acq] : [];
    const state: DealState = {
      acq: acqList.filter((a) => deals.some((d) => d.acquiror === a)),
      year: /^\d{4}$/.test(sp.year ?? "") ? sp.year : undefined,
      q,
      sort: SORT_KEYS.includes(sp.sort as SortKey) ? (sp.sort as SortKey) : "date",
      dir: sp.dir === "asc" ? "asc" : "desc",
      news: sp.news !== "0",
    };

    const counts = new Map<string, number>();
    deals.forEach((d) => counts.set(d.acquiror, (counts.get(d.acquiror) ?? 0) + 1));
    const acquirors = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
    const chipAcquirors = [...new Set([...state.acq, ...acquirors.slice(0, 14)])];
    const years = [...new Set(deals.map((d) => d.announced_on.slice(0, 4)))].sort().reverse();

    const needle = q.toLowerCase();
    const rows = sortDeals(
      deals.filter(
        (d) =>
          (state.acq.length === 0 || state.acq.includes(d.acquiror)) &&
          (!state.year || d.announced_on.startsWith(state.year)) &&
          (!needle || [d.target, d.acquiror, d.target_description, d.rationale, d.outcome].some((f) => f?.toLowerCase().includes(needle))),
      ),
      state.sort,
      state.dir,
    );

    const firstWords = state.acq.map((a) => a.toLowerCase().split(/[\s&]+/)[0]);
    const candidates = state.news
      ? findDealCandidates(headlines.items, deals)
          .filter(
            (c) =>
              (!state.year || c.announcedOn.startsWith(state.year)) &&
              (!needle || `${c.acquiror} ${c.target} ${c.headline}`.toLowerCase().includes(needle)) &&
              (firstWords.length === 0 || firstWords.some((w) => c.acquiror.toLowerCase().includes(w))),
          )
          .slice(0, 12)
      : [];

    const disclosed = rows.reduce((sum, d) => sum + (d.price_usd_m ?? 0), 0);
    const anyFilter = state.acq.length > 0 || state.year || q;

    return (
      <>
        {nav}
        {deals.length === 0 && <ImportDeals />}

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Acquiror</span>
          {chipAcquirors.map((a) => (
            <Chip
              key={a}
              href={dealLink(state, { acq: state.acq.includes(a) ? state.acq.filter((x) => x !== a) : [...state.acq, a] })}
              active={state.acq.includes(a)}
            >
              {a} ({counts.get(a) ?? 0})
            </Chip>
          ))}
          {state.acq.length > 0 && (
            <Link href={dealLink(state, { acq: [] })} className="text-xs text-muted underline">
              Show all
            </Link>
          )}
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Year</span>
          <Chip href={dealLink(state, { year: undefined })} active={!state.year}>
            All
          </Chip>
          {years.map((y) => (
            <Chip key={y} href={dealLink(state, { year: y })} active={state.year === y}>
              {y}
            </Chip>
          ))}
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Chip href={dealLink(state, { news: !state.news })} active={state.news}>
            Spotted in the news ({state.news ? candidates.length : "off"})
          </Chip>
          <form action="/news" className="ml-auto flex gap-2">
            <input type="hidden" name="view" value="deals" />
            {state.acq.map((a) => (
              <input key={a} type="hidden" name="acq" value={a} />
            ))}
            {state.year && <input type="hidden" name="year" value={state.year} />}
            {!state.news && <input type="hidden" name="news" value="0" />}
            <input name="q" defaultValue={q} placeholder="Search target, buyer or rationale..." className="w-64 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink placeholder:text-muted" />
          </form>
          <DealEditor deal={null} acquirors={acquirors} />
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            {rows.length} deal{rows.length === 1 ? "" : "s"}
            {anyFilter ? ` (of ${deals.length})` : ""} · disclosed value {fmtMoney(disclosed || null)}. Hover a price to see where it comes from. Blank = not disclosed.
            {headlines.failed.length > 0 && <> Couldn&apos;t reach: {headlines.failed.join(", ")}.</>}
          </span>
          <form action={refreshNews}>
            <button className="underline hover:text-ink">Refresh news</button>
          </form>
        </div>

        {rows.length === 0 && candidates.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No deals match those filters.</p>
        ) : (
          <DealsTable
            deals={rows}
            candidates={candidates}
            acquirors={acquirors}
            sort={state.sort}
            dir={state.dir}
            hrefFor={(c) => dealLink(state, { sort: c.sort, dir: c.dir })}
          />
        )}

        <p className="mt-4 max-w-[900px] text-xs text-muted">
          Prices are in US$ at announcement. Target EBITDA / revenue is its most recent figure at announcement; the multiple is price ÷ that figure. Rows marked &quot;New · unconfirmed&quot; are guesses read from news headlines: click Add to table to keep one, then edit it. New headlines are checked every hour.{" "}
          <Link href="/news?view=playbook" className="underline">
            Read the Estée Lauder &amp; L&apos;Oréal M&amp;A playbook
          </Link>
          .
        </p>
      </>
    );
  }

  // ---- Saved articles ----
  if (view === "saved") {
    return (
      <div className="max-w-[900px]">
        {nav}
        {saved.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">
            Nothing saved yet. Click <strong>Save</strong> on any headline and it shows up here, and on the page of every company it mentions.
          </p>
        ) : (
          <div className="space-y-3">
            {saved.map((a) => (
              <article key={a.id} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 text-xs text-muted">
                      <span className="font-semibold uppercase tracking-[0.08em]">{a.source}</span>
                      {a.published_at && <span> · {formatMedium(a.published_at.slice(0, 10))}</span>}
                    </div>
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-serif text-xl leading-snug text-aubergine hover:underline">
                      {a.title}
                    </a>
                    {a.summary && <p className="mt-1 line-clamp-3 text-sm text-muted">{a.summary}</p>}
                    {a.companies.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        {a.companies.map((c) => (
                          <Link key={c.id} href={`/companies/${c.id}`} className="font-semibold text-pistachio-ink hover:underline">
                            {c.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                  <form action={unsaveArticle.bind(null, a.url)}>
                    <button className="whitespace-nowrap text-xs text-muted underline hover:text-drop">Remove</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ---- Latest headlines (or your own search) ----
  const result = q ? await searchNews(q) : await getNews();
  const tagged = tagItems(result.items, companies);
  const savedUrls = new Set(saved.map((s) => s.url));
  const counts = Object.fromEntries(TOPICS.map((t) => [t, tagged.filter((i) => i.topics.includes(t)).length]));
  const filtered = topic ? tagged.filter((i) => i.topics.includes(topic)) : tagged;

  return (
    <div className="max-w-[900px]">
      {nav}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip href={link({ q })} active={!topic}>
          All ({tagged.length})
        </Chip>
        {TOPICS.map((t) => (
          <Chip key={t} href={link({ topic: t, q })} active={topic === t}>
            {t} ({counts[t]})
          </Chip>
        ))}
        <form action="/news" className="ml-auto flex gap-2">
          {topic && <input type="hidden" name="topic" value={topic} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search any company or topic..."
            className="w-60 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink placeholder:text-muted"
          />
        </form>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          {q ? (
            <>
              Searching Google News for <strong className="text-ink">&quot;{q}&quot;</strong>.{" "}
              <Link href={link({ topic })} className="underline">
                Clear search
              </Link>
            </>
          ) : (
            <>Trade press and your tracked companies. Updated {updatedAt(result.fetchedAt)} ({timeAgo(result.fetchedAt, now)}).</>
          )}
          {result.failed.length > 0 && <> Couldn&apos;t reach: {result.failed.join(", ")}.</>}
        </span>
        <form action={refreshNews}>
          <button className="underline hover:text-ink">Refresh</button>
        </form>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No headlines found{topic ? ` under ${topic}` : ""}. Try All, or a different search.</p>
      ) : (
        <LoadMoreOnScroll>
          {filtered.map((item) => (
            <NewsCard key={item.url} item={item} saved={savedUrls.has(item.url)} now={now} />
          ))}
        </LoadMoreOnScroll>
      )}
    </div>
  );
}

export default function NewsPage(props: PageProps<"/news">) {
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader eyebrow="Industry" title="News" />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <NewsContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
