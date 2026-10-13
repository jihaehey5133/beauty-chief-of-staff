import { addTask, toggleTask, deleteTask } from "@/app/(app)/todo/actions";
import { getTasks } from "@/lib/tasks";
import { connection } from "next/server";

// The running to-do list: every task, a progress bar, and an "add" box underneath.
export default async function TodoPanel() {
  await connection(); // read per request (uses your login), never prerendered
  const tasks = await getTasks();
  const doneCount = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <section className="rounded-2xl border border-line bg-surface p-[18px]">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-[28px] font-normal leading-tight text-aubergine">
          To-<em className="italic text-pistachio-ink">dos</em>
        </h2>
        <span className="text-xs text-muted">
          {doneCount} of {tasks.length} done
        </span>
      </div>

      <div className="mb-3 mt-1 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-pistachio" style={{ width: `${pct}%` }} />
      </div>

      <ul>
        {tasks.map((t) => (
          <li key={t.id} className="group flex items-start gap-2.5 rounded-lg px-1.5 py-2">
            <form action={toggleTask.bind(null, t.id, !t.done)}>
              <button
                aria-label={t.done ? "Mark as not done" : "Mark as done"}
                className={`mt-px grid h-5 w-5 place-items-center rounded-md border-[1.5px] text-xs leading-none ${
                  t.done ? "border-pistachio bg-pistachio text-surface" : "border-muted text-transparent hover:border-aubergine"
                }`}
              >
                ✓
              </button>
            </form>
            <span className={`min-w-0 flex-1 break-words text-sm ${t.done ? "text-muted line-through" : ""}`}>{t.title}</span>
            <form action={deleteTask.bind(null, t.id)}>
              <button aria-label="Delete" className="px-1 text-base leading-none text-muted opacity-0 hover:text-drop focus:opacity-100 group-hover:opacity-100 max-md:opacity-100">
                ×
              </button>
            </form>
          </li>
        ))}
      </ul>

      <form action={addTask} className="mt-3 flex gap-2">
        <input
          name="title"
          required
          placeholder="Add to my list..."
          className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2.5 py-2 text-sm text-ink placeholder:text-muted"
        />
        <button className="rounded-lg bg-aubergine px-3.5 py-2 text-[13px] font-semibold text-surface">Add</button>
      </form>
    </section>
  );
}
