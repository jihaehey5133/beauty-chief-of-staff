"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { detectEmbed, normalizeUrl } from "@/lib/embeds";
import { fetchMetadata } from "@/lib/metadata";
import { text } from "@/lib/form";
import { todayStr } from "@/lib/dates";
import { hasContent, sanitizeRich } from "@/lib/sanitize";

export async function addLibraryItem(_prev: { error?: string } | undefined, formData: FormData) {
  const url = normalizeUrl(String(formData.get("url") ?? ""));
  if (!url) return { error: "That doesn't look like a link." };

  const { kind } = detectEmbed(url);
  const meta = await fetchMetadata(url, kind);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("library_items")
    .insert({ url, kind, ...meta, listened_on: todayStr() }) // the date defaults to today
    .select("id")
    .single();
  if (error) return { error: error.message };

  revalidatePath("/library");
  redirect(`/library/${data.id}`);
}

export async function updateLibraryItem(id: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("library_items")
    .update({
      title: text(formData, "title") ?? "Untitled",
      description: text(formData, "description"),
      topic: text(formData, "topic"),
      listened_on: text(formData, "listened_on") ?? todayStr(),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/library");
  revalidatePath(`/library/${id}`);
}

export async function saveTakeaways(id: string, html: string) {
  const clean = sanitizeRich(html);
  const supabase = await createClient();
  const { error } = await supabase
    .from("library_items")
    .update({ takeaways: hasContent(clean) ? clean : null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/library");
  revalidatePath(`/library/${id}`);
}

export async function deleteLibraryItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("library_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/library");
  redirect("/library");
}
