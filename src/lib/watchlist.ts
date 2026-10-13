import { createClient } from "@/lib/supabase/server";

export type WatchItem = { id: string; name: string; done: boolean };

// Brands I've heard about and want to look into. If the table has not been created in
// Supabase yet, return `missing: true` so the page can say so instead of crashing.
export async function getWatchlist(): Promise<{ items: WatchItem[]; missing: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("watchlist").select("id, name, done").order("created_at", { ascending: true });
  if (error) return { items: [], missing: true };
  return { items: (data ?? []) as WatchItem[], missing: false };
}
