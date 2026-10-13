import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import TodoPanel from "@/components/TodoPanel";
import { Panel } from "@/components/ui";
import { formatLong, greeting } from "@/lib/dates";

function OpenLink({ href }: { href: string }) {
  return (
    <Link href={href} className="text-xs text-muted underline">
      Open
    </Link>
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
          <Panel title="News" action={<OpenLink href="/news" />}>
            <p className="text-sm text-muted">Daily beauty industry news, M&amp;A and public company updates will show up here.</p>
          </Panel>
          <Panel title="Companies" action={<OpenLink href="/companies" />}>
            <p className="text-sm text-muted">Your beauty brands and the people who lead them.</p>
          </Panel>
          <Panel title="Library" action={<OpenLink href="/library" />}>
            <p className="text-sm text-muted">Videos, podcasts and articles you want to remember, with your takeaways.</p>
          </Panel>
        </div>
        <TodoPanel />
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
