"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { text } from "@/lib/form";
import { hasContent, sanitizeRich } from "@/lib/sanitize";
import { IMAGE_BUCKET } from "@/lib/images";

// Delete the picture FILES belonging to these people/companies (the table rows go away with the cascade).
async function removeStoredPictures(companyId: string | null, personIds: string[]) {
  try {
    const supabase = await createClient();
    const filters: string[] = [];
    if (companyId) filters.push(`company_id.eq.${companyId}`);
    if (personIds.length) filters.push(`person_id.in.(${personIds.join(",")})`);
    if (filters.length === 0) return;
    const { data } = await supabase.from("images").select("path").or(filters.join(","));
    const paths = (data ?? []).map((r) => r.path as string);
    if (paths.length) await supabase.storage.from(IMAGE_BUCKET).remove(paths);
  } catch {
    // pictures not set up yet: nothing to clean
  }
}

function companyFields(fd: FormData) {
  const year = Number(fd.get("founded_year"));
  return {
    name: text(fd, "name") ?? "Untitled company",
    category: text(fd, "category"),
    is_public: fd.get("is_public") === "true",
    ticker: text(fd, "ticker"),
    products: text(fd, "products"),
    founded_year: Number.isInteger(year) && year > 0 ? year : null,
    hq: text(fd, "hq"),
    funding_stage: text(fd, "funding_stage"),
    status: text(fd, "status"),
    notes: text(fd, "notes"),
    website: text(fd, "website"),
  };
}

export async function addCompany(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("companies").insert(companyFields(formData)).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
  redirect(`/companies/${data.id}`);
}

export async function updateCompany(id: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("companies").update(companyFields(formData)).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
  revalidatePath(`/companies/${id}`);
}

export async function deleteCompany(id: string) {
  const supabase = await createClient();
  const { data: people } = await supabase.from("people").select("id").eq("company_id", id);
  await removeStoredPictures(id, (people ?? []).map((p) => p.id as string));
  const { error } = await supabase.from("companies").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
  redirect("/companies");
}

function personFields(fd: FormData) {
  return {
    name: text(fd, "name") ?? "Unnamed",
    role: text(fd, "role"),
    background: text(fd, "background"),
    why_they_matter: text(fd, "why_they_matter"),
  };
}

export async function addPerson(companyId: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("people").insert({ ...personFields(formData), company_id: companyId });
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
  revalidatePath(`/companies/${companyId}`);
}

export async function updatePerson(id: string, companyId: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("people").update(personFields(formData)).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
  revalidatePath(`/companies/${companyId}`);
}

export async function deletePerson(id: string, companyId: string) {
  await removeStoredPictures(null, [id]);
  const supabase = await createClient();
  const { error } = await supabase.from("people").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/companies");
  revalidatePath(`/companies/${companyId}`);
}

// Notes are stored as cleaned-up HTML (bullets, colors, etc.). Older plain-text notes still display fine.
export async function addNote(companyId: string, html: string) {
  const body = sanitizeRich(html);
  if (!hasContent(body)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("notes").insert({ body, company_id: companyId });
  if (error) throw new Error(error.message);
  revalidatePath(`/companies/${companyId}`);
}

export async function updateNote(id: string, companyId: string, html: string) {
  const body = sanitizeRich(html);
  if (!hasContent(body)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("notes").update({ body }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/companies/${companyId}`);
}

export async function deleteNote(id: string, companyId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/companies/${companyId}`);
}

// Save one of the long documents (primer / financials). Stored as cleaned-up HTML.
export async function saveDocument(companyId: string, field: "primer_html" | "financials_html", html: string) {
  if (field !== "primer_html" && field !== "financials_html") throw new Error("Unknown document.");
  const clean = sanitizeRich(html);
  const supabase = await createClient();
  const { error } = await supabase
    .from("companies")
    .update({ [field]: hasContent(clean) ? clean : null })
    .eq("id", companyId);
  if (error) throw new Error(error.message);
  revalidatePath(`/companies/${companyId}`);
}
