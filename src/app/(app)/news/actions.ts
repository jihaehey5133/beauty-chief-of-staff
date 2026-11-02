"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { buildMatchers, type CompanyRef } from "@/lib/news-match";

type SaveInput = { title: string; url: string; source: string; publishedAt: string | null; summary: string };

// Save an article and link it to every company in your CRM that it mentions.
export async function saveArticle(input: SaveInput) {
  if (!/^https?:\/\//i.test(input.url)) return;
  const supabase = await createClient();

  const { data: article, error } = await supabase
    .from("articles")
    .upsert(
      {
        title: input.title.slice(0, 500),
        url: input.url,
        source: input.source.slice(0, 120),
        published_at: input.publishedAt,
        summary: input.summary.slice(0, 600) || null,
      },
      { onConflict: "url" },
    )
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const { data: companies } = await supabase.from("companies").select("id, name, is_public");
  const text = `${input.title} ${input.summary}`;
  const matched = buildMatchers((companies ?? []) as CompanyRef[])
    .filter((m) => m.test(input.title, text))
    .map((m) => ({ article_id: article.id, company_id: m.company.id }));
  if (matched.length > 0) {
    await supabase.from("article_companies").upsert(matched, { onConflict: "article_id,company_id", ignoreDuplicates: true });
  }

  revalidatePath("/news");
  revalidatePath("/companies", "layout");
}

export async function unsaveArticle(url: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("articles").delete().eq("url", url); // links are removed with it
  if (error) throw new Error(error.message);
  revalidatePath("/news");
  revalidatePath("/companies", "layout");
}

// Used by the Save / Saved button: reports problems as a message next to the button instead of crashing the page.
export async function toggleSaved(input: SaveInput, saved: boolean): Promise<{ error?: string }> {
  try {
    if (saved) await unsaveArticle(input.url);
    else await saveArticle(input);
    return {};
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return { error: /permission denied|row-level security|JWT|not authenticated/i.test(msg) ? "Your login looks expired. Log in again and retry." : msg };
  }
}

// "Refresh": throw away the 30-minute cache so the next view fetches fresh headlines.
export async function refreshNews() {
  updateTag("news");
  revalidatePath("/news");
}
