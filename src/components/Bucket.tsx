import TaskRow, { type Accent } from "@/components/TaskRow";
import type { Task } from "@/lib/tasks";

const labelColor: Record<Accent, string> = {
  overdue: "text-drop",
  today: "text-urgent",
  week: "text-important",
  later: "text-muted",
  nodate: "text-muted",
  done: "text-pistachio-ink",
};

const dotColor: Record<Accent, string> = {
  overdue: "bg-drop",
  today: "bg-urgent",
  week: "bg-important",
  later: "bg-lavender",
  nodate: "bg-line",
  done: "bg-pistachio",
};

// A labelled group of tasks, e.g. "Today" with its cards underneath.
export default function Bucket({ label, accent, tasks }: { label: string; accent: Accent; tasks: Task[] }) {
  if (tasks.length === 0) return null;
  return (
    <section className="mb-6">
      <h3 className={`mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] ${labelColor[accent]}`}>
        <span className={`h-[9px] w-[9px] rounded-full ${dotColor[accent]}`} />
        {label} · {tasks.length}
      </h3>
      {tasks.map((t) => (
        <TaskRow key={t.id} task={t} accent={accent} />
      ))}
    </section>
  );
}
