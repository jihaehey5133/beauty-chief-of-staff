import { Suspense } from "react";
import PageHeader from "@/components/PageHeader";
import Stats from "@/components/Stats";
import Bucket from "@/components/Bucket";
import AddTaskForm from "@/components/AddTaskForm";
import { getTasks, getCompanyOptions, bucketize } from "@/lib/tasks";
import { todayStr, formatLong } from "@/lib/dates";

async function TodoContent() {
  const [tasks, companies] = await Promise.all([getTasks(), getCompanyOptions()]);
  const b = bucketize(tasks, todayStr());
  const open = tasks.length - b.done.length;

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader eyebrow="Your list" title="To-do" meta={<strong className="block text-[15px] text-ink">{formatLong()}</strong>} />
      <Stats
        items={[
          { value: b.overdue.length, label: "Overdue", tone: b.overdue.length ? "text-drop" : undefined },
          { value: b.today.length, label: "Today" },
          { value: b.week.length, label: "Next 7 days" },
          { value: open, label: "Open in total" },
        ]}
      />

      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          {open === 0 && (
            <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">Nothing to do. Add your first to-do on the right.</p>
          )}
          <Bucket label="Overdue" accent="overdue" tasks={b.overdue} />
          <Bucket label="Today" accent="today" tasks={b.today} />
          <Bucket label="Next 7 days" accent="week" tasks={b.week} />
          <Bucket label="Later" accent="later" tasks={b.later} />
          <Bucket label="No date" accent="nodate" tasks={b.nodate} />
          <Bucket label="Done" accent="done" tasks={b.done} />
        </div>
        <aside className="h-fit rounded-2xl border border-line bg-surface p-[18px]">
          <h2 className="mb-3 font-serif text-[28px] font-normal leading-tight text-aubergine">Add a to-do</h2>
          <AddTaskForm companies={companies} />
        </aside>
      </div>
    </div>
  );
}

export default function TodoPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
      <TodoContent />
    </Suspense>
  );
}
