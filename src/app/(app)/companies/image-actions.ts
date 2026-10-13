"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeUrl } from "@/lib/embeds";
import { fetchRemoteImage, IMAGE_BUCKET } from "@/lib/images";
import { text } from "@/lib/form";

type Target = { kind: "company" | "person"; targetId: string; companyId: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SETUP_HINT = 'Pictures are not set up in your database yet. In Supabase, open SQL Editor and run the "Pictures" SQL at the bottom of supabase/schema.sql, then try again.';

function friendly(message: string): string {
  return /bucket not found|relation .*images|schema cache|does not exist/i.test(message) ? SETUP_HINT : message;
}

async function insertImageRow(t: Target, path: string, caption: string | null): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.from("images").insert({
    company_id: t.kind === "company" ? t.targetId : null,
    person_id: t.kind === "person" ? t.targetId : null,
    path,
    caption,
  });
  revalidatePath(`/companies/${t.companyId}`);
  return error ? friendly(error.message) : null;
}

// The browser has already uploaded the file to storage; this records where it belongs.
export async function registerImage(t: Target & { path: string }): Promise<{ error?: string }> {
  if (!UUID.test(t.targetId) || !UUID.test(t.companyId)) return { error: "Invalid target." };
  if (!new RegExp(`^${t.kind}/${t.targetId}/[0-9a-f-]{36}\\.(jpg|png|webp|gif)$`).test(t.path)) return { error: "Invalid file path." };
  const error = await insertImageRow(t, t.path, null);
  return error ? { error } : {};
}

// Paste-a-link: the server downloads the picture and keeps its own copy.
export async function addImageFromUrl(t: Target & { url: string }): Promise<{ error?: string }> {
  if (!UUID.test(t.targetId) || !UUID.test(t.companyId)) return { error: "Invalid target." };
  const url = normalizeUrl(t.url);
  if (!url) return { error: "That doesn't look like a link." };

  let img;
  try {
    img = await fetchRemoteImage(url);
  } catch {
    return { error: "Couldn't get a picture from that link. Try right-click → Copy image address on the picture itself, or download it and drag the file in." };
  }

  const path = `${t.kind}/${t.targetId}/${crypto.randomUUID()}.${img.ext}`;
  const supabase = await createClient();
  const { error: upErr } = await supabase.storage.from(IMAGE_BUCKET).upload(path, img.bytes, { contentType: img.contentType });
  if (upErr) return { error: friendly(upErr.message) };

  const error = await insertImageRow(t, path, null);
  if (error) {
    await supabase.storage.from(IMAGE_BUCKET).remove([path]);
    return { error };
  }
  return {};
}

export async function updateImageCaption(id: string, companyId: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("images").update({ caption: text(formData, "caption") }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/companies/${companyId}`);
}

export async function deleteImage(id: string, companyId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("images").select("path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("images").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (data?.path) await supabase.storage.from(IMAGE_BUCKET).remove([data.path as string]);
  revalidatePath(`/companies/${companyId}`);
}
