import { createClient } from "@/lib/supabase/server";
import type { Kind } from "@/lib/embeds";

export type LibraryItem = {
  id: string;
  url: string;
  kind: Kind;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  site_name: string | null;
  listened_on: string | null;
  takeaways: string | null;
  created_at: string;
};

// Newest first, by the date you listened/read it (falling back to the day you added it).
export async function getLibraryItems(): Promise<LibraryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("library_items").select("*");
  if (error) throw new Error(error.message);
  const items = (data ?? []) as LibraryItem[];
  const key = (i: LibraryItem) => i.listened_on ?? i.created_at.slice(0, 10);
  return items.sort((a, b) => (key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : b.created_at.localeCompare(a.created_at)));
}

export async function getLibraryItem(id: string): Promise<LibraryItem | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("library_items").select("*").eq("id", id).maybeSingle();
  return (data as LibraryItem | null) ?? null;
}
