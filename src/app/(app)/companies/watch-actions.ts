"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { text } from "@/lib/form";

export async function addWatch(formData: FormData) {
  const name = text(formData, "name");
  if (!name) return;
  const supabase = await createClient();
  const { error } = await supabase.from("watchlist").insert({ name });
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
}

export async function toggleWatch(id: string, done: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("watchlist").update({ done }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
}

export async function deleteWatch(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("watchlist").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
}

// Turn a watchlist entry into a real company (and take it off the list).
export async function promoteWatch(id: string, name: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("companies").insert({ name }).select("id").single();
  if (error) throw new Error(error.message);
  await supabase.from("watchlist").delete().eq("id", id);
  revalidatePath("/companies");
  redirect(`/companies/${data.id}`);
}
