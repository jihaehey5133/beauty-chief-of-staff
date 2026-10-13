import { Suspense } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Stats from "@/components/Stats";
import Bucket from "@/components/Bucket";
import AddTaskForm from "@/components/AddTaskForm";
import { getTasks, getCompanyOptions, bucketize } from "@/lib/tasks";
import { todayStr, formatLong, greeting } from "@/lib/dates";

function Panel({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-[18px]">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-serif text-[28px] font-normal leading-tight text-aubergine">{title}</h2>
        {href && (
          <Link href={href} className="text-xs text-muted underline">
            Open
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

async function HomeContent() {
  const [tasks, companies] = await Promise.all([getTasks(), getCompanyOptions()]);
  const b = bucketize(tasks, todayStr());
  const soon = b.overdue.length + b.today.length + b.week.length;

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
      <Stats
        items={[
          { value: b.overdue.length, label: "Overdue", tone: b.overdue.length ? "text-drop" : undefined },
          { value: b.today.length, label: "Due today" },
          { value: b.week.length, label: "This week" },
          { value: b.nodate.length + b.later.length, label: "Someday" },
        ]}
      />

      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <h2 className="mb-4 font-serif text-[28px] font-normal leading-tight text-aubergine">Coming up</h2>
          {soon === 0 && (
            <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">Nothing due in the next 7 days.</p>
          )}
          <Bucket label="Overdue" accent="overdue" tasks={b.overdue} />
          <Bucket label="Today" accent="today" tasks={b.today} />
          <Bucket label="Next 7 days" accent="week" tasks={b.week} />
          <Link href="/todo" className="text-xs text-muted underline">
            See the full to-do list
          </Link>
        </div>

        <div className="space-y-4">
          <Panel title="Quick add">
            <AddTaskForm companies={companies} />
          </Panel>
          <Panel title="News" href="/news">
            <p className="text-sm text-muted">Daily beauty industry news will show up here.</p>
          </Panel>
          <Panel title="Companies" href="/companies">
            <p className="text-sm text-muted">Your brand and founder CRM will show up here.</p>
          </Panel>
        </div>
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
