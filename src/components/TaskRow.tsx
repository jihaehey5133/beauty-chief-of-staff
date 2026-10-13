import { toggleTask, deleteTask } from "@/app/(app)/todo/actions";
import { formatShort } from "@/lib/dates";
import type { Task } from "@/lib/tasks";

// Colored stripe on the left of each card, by urgency.
const accents = {
  overdue: "bg-drop",
  today: "bg-urgent",
  week: "bg-important",
  later: "bg-lavender",
  nodate: "bg-line",
  done: "bg-pistachio",
} as const;

export type Accent = keyof typeof accents;

export default function TaskRow({ task, accent }: { task: Task; accent: Accent }) {
  return (
    <div className="mb-2 grid grid-cols-[4px_minmax(0,1fr)_auto] items-center gap-x-3 overflow-hidden rounded-[10px] border border-line bg-surface">
      <div className={`self-stretch ${accents[accent]}`} />
      <div className="flex items-center gap-3 py-3">
        <form action={toggleTask.bind(null, task.id, !task.done)}>
          <button
            aria-label={task.done ? "Mark as not done" : "Mark as done"}
            className={`grid h-5 w-5 place-items-center rounded-md border-[1.5px] text-xs leading-none ${
              task.done ? "border-pistachio-ink bg-pistachio-ink text-surface" : "border-muted text-transparent hover:border-aubergine"
            }`}
          >
            ✓
          </button>
        </form>
        <div className="min-w-0">
          <div className={`text-sm ${task.done ? "text-muted line-through" : ""}`}>{task.title}</div>
          {(task.company_name || task.due_date) && (
            <div className="text-xs text-muted">
              {task.company_name}
              {task.company_name && task.due_date && " · "}
              {task.due_date && `Due ${formatShort(task.due_date)}`}
            </div>
          )}
        </div>
      </div>
      <form action={deleteTask.bind(null, task.id)} className="pr-3">
        <button className="text-xs text-muted underline hover:text-drop">Delete</button>
      </form>
    </div>
  );
}
