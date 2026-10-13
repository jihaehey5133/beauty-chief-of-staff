import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PageHeader from "@/components/PageHeader";
import TodoPanel from "@/components/TodoPanel";
import { formatLong, greeting } from "@/lib/dates";

function Panel({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-[18px]">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-serif text-[28px] font-normal leading-tight text-aubergine">{title}</h2>
        <Link href={href} className="text-xs text-muted underline">
          Open
        </Link>
      </div>
      {children}
    </section>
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

      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Panel title="News" href="/news">
            <p className="text-sm text-muted">Daily beauty industry news, M&amp;A and public company updates will show up here.</p>
          </Panel>
          <Panel title="Companies" href="/companies">
            <p className="text-sm text-muted">Your brand and founder CRM will show up here.</p>
          </Panel>
        </div>
        <TodoPanel />
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
      <HomeContent />
    </Suspense>
  );
}
