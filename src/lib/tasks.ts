import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";

export type Task = {
  id: string;
  title: string;
  due_date: string | null;
  done: boolean;
  company_id: string | null;
  company_name: string | null;
};

export async function getTasks(): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, due_date, done, company_id, companies(name)")
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  return (data ?? []).map((t) => {
    const company = t.companies as unknown as { name: string } | null;
    return {
      id: t.id,
      title: t.title,
      due_date: t.due_date,
      done: t.done,
      company_id: t.company_id,
      company_name: company?.name ?? null,
    };
  });
}

export async function getCompanyOptions(): Promise<{ id: string; name: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("id, name").order("name");
  return data ?? [];
}

export type Buckets = {
  overdue: Task[];
  today: Task[];
  week: Task[];
  later: Task[];
  nodate: Task[];
  done: Task[];
};

// Sort open tasks into "when do I need to deal with this" groups.
export function bucketize(tasks: Task[], today: string): Buckets {
  const weekEnd = addDays(today, 7);
  const b: Buckets = { overdue: [], today: [], week: [], later: [], nodate: [], done: [] };
  for (const t of tasks) {
    if (t.done) b.done.push(t);
    else if (!t.due_date) b.nodate.push(t);
    else if (t.due_date < today) b.overdue.push(t);
    else if (t.due_date === today) b.today.push(t);
    else if (t.due_date <= weekEnd) b.week.push(t);
    else b.later.push(t);
  }
  return b;
}
