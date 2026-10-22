import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import NewsCard from "@/components/NewsCard";
import { getNews, searchNews } from "@/lib/news";
import { tagItems } from "@/lib/news-match";
import { TOPICS, type Topic } from "@/lib/news-sources";
import { getCompanyRefs, getSavedArticles } from "@/lib/articles";
import { sanitizeRich } from "@/lib/sanitize";
import { timeAgo, formatMedium, nowMs } from "@/lib/dates";
import { unsaveArticle, refreshNews } from "./actions";
import maOverview from "@/data/ma-overview.json";

const MAX_SHOWN = 80;

type Params = { view?: string; topic?: string; q?: string };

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

function updatedAt(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

async function NewsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection(); // headlines are time-sensitive and use your login, so never prerender
  const sp = await searchParams;
  const view = sp.view === "saved" || sp.view === "ma" ? sp.view : "latest";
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
      <Chip href="/news?view=ma" active={view === "ma"}>
        M&amp;A overview
      </Chip>
    </div>
  );

  // ---- M&A overview: your reference document ----
  if (view === "ma") {
    return (
      <>
        {nav}
        <div className="rich rounded-2xl border border-line bg-surface p-6" dangerouslySetInnerHTML={{ __html: sanitizeRich(maOverview.html) }} />
      </>
    );
  }

  // ---- Saved articles ----
  if (view === "saved") {
    return (
      <>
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
      </>
    );
  }

  // ---- Latest headlines (or your own search) ----
  const result = q ? await searchNews(q) : await getNews();
  const tagged = tagItems(result.items, companies);
  const savedUrls = new Set(saved.map((s) => s.url));
  const counts = Object.fromEntries(TOPICS.map((t) => [t, tagged.filter((i) => i.topics.includes(t)).length]));
  const filtered = topic ? tagged.filter((i) => i.topics.includes(topic)) : tagged;
  const shown = filtered.slice(0, MAX_SHOWN);

  return (
    <>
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

      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No headlines found{topic ? ` under ${topic}` : ""}. Try All, or a different search.</p>
      ) : (
        <div className="space-y-3">
          {shown.map((item) => (
            <NewsCard key={item.url} item={item} saved={savedUrls.has(item.url)} now={now} />
          ))}
        </div>
      )}
      {filtered.length > MAX_SHOWN && <p className="mt-4 text-xs text-muted">Showing the newest {MAX_SHOWN} of {filtered.length}. Use a filter or search to narrow it down.</p>}
    </>
  );
}

export default function NewsPage(props: PageProps<"/news">) {
  return (
    <div className="mx-auto max-w-[900px]">
      <PageHeader eyebrow="Industry" title="News" />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <NewsContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
