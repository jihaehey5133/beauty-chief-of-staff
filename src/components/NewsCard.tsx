import Link from "next/link";
import { saveArticle, unsaveArticle } from "@/app/(app)/news/actions";
import { timeAgo } from "@/lib/dates";
import type { TaggedItem } from "@/lib/news-match";

const topicCls = "rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-muted";

// One headline: source and time, the title (opens the original article), a short summary,
// tags, the companies it mentions, and a Save / Saved button.
export default function NewsCard({ item, saved, now }: { item: TaggedItem; saved: boolean; now: number }) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span className="font-semibold uppercase tracking-[0.08em]">{item.source}</span>
            {item.publishedAt && <span>· {timeAgo(item.publishedAt, now)}</span>}
            {item.topics.map((t) => (
              <span key={t} className={topicCls}>
                {t}
              </span>
            ))}
          </div>
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-serif text-xl leading-snug text-aubergine hover:underline">
            {item.title}
          </a>
          {item.summary && <p className="mt-1 line-clamp-3 text-sm text-muted">{item.summary}</p>}
          {item.companies.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {item.companies.map((c) => (
                <Link key={c.id} href={`/companies/${c.id}`} className="font-semibold text-pistachio-ink hover:underline">
                  {c.name}
                </Link>
              ))}
            </div>
          )}
        </div>
        {saved ? (
          <form action={unsaveArticle.bind(null, item.url)}>
            <button className="whitespace-nowrap rounded-lg border border-pistachio bg-todo-bg px-3 py-1.5 text-xs font-semibold text-pistachio-ink" title="Click to remove from saved">
              Saved ✓
            </button>
          </form>
        ) : (
          <form action={saveArticle.bind(null, { title: item.title, url: item.url, source: item.source, publishedAt: item.publishedAt, summary: item.summary })}>
            <button className="whitespace-nowrap rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-aubergine">Save</button>
          </form>
        )}
      </div>
    </article>
  );
}
