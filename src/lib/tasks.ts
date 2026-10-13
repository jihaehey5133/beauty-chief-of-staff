import { createClient } from "@/lib/supabase/server";

export type Task = {
  id: string;
  title: string;
  done: boolean;
};

// Oldest first, so new tasks land at the bottom next to the "add" box.
// Done tasks stay in place until they are deleted.
export async function getTasks(): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, done")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}
