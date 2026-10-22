"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeUrl } from "@/lib/embeds";
import { text } from "@/lib/form";

const SETUP_HINT = 'The deals table is not in your database yet. In Supabase, open SQL Editor and run the "M&A deals" SQL at the bottom of supabase/schema.sql, then try again.';

function friendly(message: string): string {
  if (/relation .*deals|schema cache|does not exist/i.test(message)) return SETUP_HINT;
  if (/duplicate key|unique/i.test(message)) return "You already have a deal with that buyer, target and date.";
  return message;
}

function num(fd: FormData, key: string): number | null {
  const raw = String(fd.get(key) ?? "").replace(/[$,\s]/g, "");
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function date(fd: FormData, key: string): string | null {
  const v = String(fd.get(key) ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

export type DealResult = { error?: string };

// Create (id = null) or update one deal from the editor form.
export async function saveDeal(id: string | null, formData: FormData): Promise<DealResult> {
  const announced_on = date(formData, "announced_on");
  const target = text(formData, "target");
  const acquiror = text(formData, "acquiror");
  if (!announced_on || !target || !acquiror) return { error: "Date, target and acquiror are required." };

  const sourceRaw = text(formData, "source_url");
  const source_url = sourceRaw ? normalizeUrl(sourceRaw) : null;
  if (sourceRaw && !source_url) return { error: "That link doesn't look right." };

  const metric = String(formData.get("metric_type") ?? "");
  const precision = String(formData.get("date_precision") ?? "day");

  const record = {
    announced_on,
    date_precision: ["day", "month", "year"].includes(precision) ? precision : "day",
    closed_on: date(formData, "closed_on"),
    target,
    acquiror,
    stake: text(formData, "stake"),
    target_description: text(formData, "target_description"),
    rationale: text(formData, "rationale"),
    outcome: text(formData, "outcome"),
    price_usd_m: num(formData, "price_usd_m"),
    price_note: text(formData, "price_note"),
    metric_type: metric === "EBITDA" || metric === "Revenue" ? metric : null,
    metric_usd_m: num(formData, "metric_usd_m"),
    multiple_x: num(formData, "multiple_x"),
    metric_note: text(formData, "metric_note"),
    status: text(formData, "status"),
    confidence: ["High", "Medium", "Low"].includes(String(formData.get("confidence"))) ? String(formData.get("confidence")) : null,
    source_url,
    source_name: text(formData, "source_name"),
    notes: text(formData, "notes"),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("deals").update(record).eq("id", id)
    : await supabase.from("deals").insert({ ...record, origin: "manual" });
  if (error) return { error: friendly(error.message) };
  revalidatePath("/news");
  return {};
}

export async function deleteDeal(id: string): Promise<DealResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("deals").delete().eq("id", id);
  if (error) return { error: friendly(error.message) };
  revalidatePath("/news");
  return {};
}

type NewsDeal = { acquiror: string; target: string; announcedOn: string; priceUsdM: number | null; sourceUrl: string; sourceName: string };

// "Add to table" on a deal the app spotted in the news. You can then edit the details.
export async function addDealFromNews(d: NewsDeal) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.announcedOn) || !d.acquiror || !d.target) return;
  const supabase = await createClient();
  const { error } = await supabase.from("deals").insert({
    announced_on: d.announcedOn,
    date_precision: "day",
    target: d.target.slice(0, 120),
    acquiror: d.acquiror.slice(0, 120),
    price_usd_m: d.priceUsdM,
    price_note: d.priceUsdM !== null ? "From the news headline; verify" : null,
    source_url: /^https?:\/\//i.test(d.sourceUrl) ? d.sourceUrl : null,
    source_name: d.sourceName.slice(0, 120),
    status: "Announced",
    confidence: "Low",
    notes: "Added from a news headline. Check the details.",
    origin: "news",
  });
  if (error && !/duplicate key/i.test(error.message)) throw new Error(friendly(error.message));
  revalidatePath("/news");
}

type SeedDeal = Record<string, unknown>;

export type ImportDealsResult = { ok?: string; error?: string };

// Loads the researched deals (your spreadsheet plus the extra research). Safe to run again:
// deals already in the table are left exactly as you edited them.
export async function importDeals(): Promise<ImportDealsResult> {
  const seed = (await import("@/data/seed-deals.json")).default as { deals: SeedDeal[] };
  const supabase = await createClient();

  const probe = await supabase.from("deals").select("id", { count: "exact", head: true });
  if (probe.error) return { error: friendly(probe.error.message) };

  let added = 0;
  for (let i = 0; i < seed.deals.length; i += 20) {
    const chunk = seed.deals.slice(i, i + 20);
    const { data, error } = await supabase
      .from("deals")
      .upsert(chunk, { onConflict: "acquiror,target,announced_on", ignoreDuplicates: true })
      .select("id");
    if (error) return { error: friendly(error.message) };
    added += data?.length ?? 0;
  }
  revalidatePath("/news");
  const skipped = seed.deals.length - added;
  return { ok: `Added ${added} deals.${skipped > 0 ? ` ${skipped} were already in the table.` : ""}` };
}
