import { addTask } from "@/app/(app)/todo/actions";

const field = "w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-sm text-ink placeholder:text-muted";

export default function AddTaskForm({ companies }: { companies: { id: string; name: string }[] }) {
  return (
    <form action={addTask} className="space-y-2">
      <input name="title" required placeholder="New to-do" className={field} />
      <div className="flex gap-2">
        <input name="due_date" type="date" className={field} aria-label="Due date" />
        {companies.length > 0 && (
          <select name="company_id" defaultValue="" className={field} aria-label="Company">
            <option value="">No company</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <button className="rounded-lg bg-aubergine px-3.5 py-2 text-[13px] font-semibold text-surface">Add</button>
    </form>
  );
}
