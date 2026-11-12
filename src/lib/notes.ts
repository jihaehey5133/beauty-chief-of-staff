import { createClient } from "@/lib/supabase/server";

export { displayName } from "@/lib/display-name";

export type NoteSection = { id: string; name: string; position: number };

export type NotePage = {
  id: string;
  title: string;
  body: string | null;
  section_id: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

// All sections, in order, and every page WITHOUT its body (bodies can be large; the open page loads its own).
// `missing` is true when the notebook tables have not been created in Supabase yet (run the "Round 2" SQL).
export async function getNotebook(): Promise<{ sections: NoteSection[]; pages: Omit<NotePage, "body">[]; missing: boolean }> {
  const supabase = await createClient();
  const secs = await supabase.from("note_sections").select("id, name, position").order("position").order("created_at");
  if (secs.error) {
    if (/note_sections|schema cache/.test(secs.error.message)) return { sections: [], pages: [], missing: true };
    throw new Error(secs.error.message);
  }
  const pages = await supabase
    .from("research_notes")
    .select("id, title, section_id, created_by, updated_by, created_at, updated_at")
    .order("created_at");
  if (pages.error) {
    if (/section_id|research_notes|schema cache/.test(pages.error.message)) return { sections: [], pages: [], missing: true };
    throw new Error(pages.error.message);
  }
  return { sections: (secs.data ?? []) as NoteSection[], pages: (pages.data ?? []) as Omit<NotePage, "body">[], missing: false };
}

export async function getPage(id: string): Promise<NotePage | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("research_notes").select("*").eq("id", id).maybeSingle();
  return (data as NotePage | null) ?? null;
}
