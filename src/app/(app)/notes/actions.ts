"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { text } from "@/lib/form";
import { hasContent, sanitizeRich } from "@/lib/sanitize";

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, email: data.user?.email ?? null };
}

const here = (s?: string | null, p?: string | null) => `/notes${s ? `?s=${s}${p ? `&p=${p}` : ""}` : ""}`;

// ---------- sections ----------

export async function createSection(formData: FormData) {
  const name = text(formData, "name");
  if (!name) return;
  const { supabase } = await me();
  const { data: last } = await supabase.from("note_sections").select("position").order("position", { ascending: false }).limit(1);
  const position = (last?.[0]?.position ?? -1) + 1;
  const { data, error } = await supabase.from("note_sections").insert({ name: name.slice(0, 60), position }).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/notes");
  redirect(here(data.id));
}

export async function renameSection(id: string, formData: FormData) {
  const name = text(formData, "name");
  if (!name) return;
  const { supabase } = await me();
  const { error } = await supabase.from("note_sections").update({ name: name.slice(0, 60) }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/notes");
}

// Deletes the section AND all the pages in it.
export async function deleteSection(id: string) {
  const { supabase } = await me();
  const { error } = await supabase.from("note_sections").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/notes");
  redirect("/notes");
}

// ---------- pages ----------

export async function createPage(sectionId: string) {
  const { supabase, email } = await me();
  const { data, error } = await supabase
    .from("research_notes")
    .insert({ title: "Untitled page", section_id: sectionId, created_by: email, updated_by: email })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/notes");
  redirect(`${here(sectionId, data.id)}&edit=1`);
}

// Saves title, section and body together. Reports problems as a message instead of crashing the page.
export async function savePage(id: string, formData: FormData): Promise<{ error?: string; by?: string; at?: string }> {
  const clean = sanitizeRich(String(formData.get("body") ?? ""));
  const { supabase, email } = await me();
  const now = new Date().toISOString();
  const sectionId = text(formData, "section_id");
  const { error } = await supabase
    .from("research_notes")
    .update({
      title: text(formData, "title") ?? "Untitled page",
      ...(sectionId ? { section_id: sectionId } : {}),
      body: hasContent(clean) ? clean : null,
      updated_by: email,
      updated_at: now,
    })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/notes");
  return { by: email ?? undefined, at: now };
}

export async function deletePage(id: string, sectionId: string | null) {
  const { supabase } = await me();
  const { error } = await supabase.from("research_notes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/notes");
  redirect(here(sectionId));
}
