import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import { Panel } from "@/components/ui";
import { formatLong, greeting, nowMs, timeAgo } from "@/lib/dates";
import { getNews } from "@/lib/news";

function OpenLink({ href }: { href: string }) {
  return (
    <Link href={href} className="text-xs text-muted underline">
      Open
    </Link>
  );
}

// Top few headlines. Loads on its own so a slow news site never holds up the rest of the page.
async function LatestNews() {
  await connection();
  const { items } = await getNews();
  const now = nowMs();
  if (items.length === 0) return <p className="text-sm text-muted">No headlines right now.</p>;
  return (
    <ul className="space-y-3">
      {items.slice(0, 6).map((i) => (
        <li key={i.url}>
          <a href={i.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium leading-snug text-ink hover:text-aubergine hover:underline">
            {i.title}
          </a>
          <div className="text-xs text-muted">
            {i.source}
            {i.publishedAt && ` · ${timeAgo(i.publishedAt, now)}`}
          </div>
        </li>
      ))}
    </ul>
  );
}

async function HomeContent() {
  await connection(); // the greeting depends on the current time, so render per request
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader
        eyebrow="Beauty chief of staff"
        title={
          <>
            {greeting()}, <em className="italic">Jihae</em>
          </>
        }
        meta={<strong className="block text-[15px] text-ink">{formatLong()}</strong>}
      />

      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="News" action={<OpenLink href="/news" />}>
          <Suspense fallback={<p className="text-sm text-muted">Loading headlines...</p>}>
            <LatestNews />
          </Suspense>
        </Panel>
        <div className="space-y-4">
          <Panel title="Companies" action={<OpenLink href="/companies" />}>
            <p className="text-sm text-muted">Your beauty brands and the people who lead them.</p>
          </Panel>
          <Panel title="Watchlist" action={<OpenLink href="/news?view=watch" />}>
            <p className="text-sm text-muted">The organizations you take calls with, and what has been written about them lately.</p>
          </Panel>
          <Panel title="Notes" action={<OpenLink href="/notes" />}>
            <p className="text-sm text-muted">Your research notebook, in sections and pages.</p>
          </Panel>
          <Panel title="Library" action={<OpenLink href="/library" />}>
            <p className="text-sm text-muted">Videos, podcasts and articles you want to remember, with your takeaways.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
