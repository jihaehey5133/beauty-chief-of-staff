import { createClient } from "@/lib/supabase/server";

export type Deal = {
  id: string;
  announced_on: string; // YYYY-MM-DD
  date_precision: "day" | "month" | "year";
  closed_on: string | null;
  target: string;
  acquiror: string;
  stake: string | null;
  target_description: string | null;
  rationale: string | null;
  outcome: string | null;
  price_usd_m: number | null;
  price_note: string | null;
  metric_type: "EBITDA" | "Revenue" | null;
  metric_usd_m: number | null;
  multiple_x: number | null;
  metric_note: string | null;
  status: string | null;
  source_url: string | null;
  source_name: string | null;
  confidence: string | null;
  notes: string | null;
  origin: "research" | "news" | "manual";
};

// Postgres returns numeric columns as strings or numbers depending on the driver: normalise.
function n(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}

// If the table has not been created in Supabase yet, say so (`missing`) instead of crashing.
export async function getDeals(): Promise<{ deals: Deal[]; missing: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("deals").select("*").order("announced_on", { ascending: false });
  if (error) return { deals: [], missing: true };
  const deals = (data ?? []).map((r) => ({
    ...(r as Deal),
    price_usd_m: n(r.price_usd_m),
    metric_usd_m: n(r.metric_usd_m),
    multiple_x: n(r.multiple_x),
  }));
  return { deals, missing: false };
}

// ---------- display helpers ----------

// $1,450M -> "$1.45B"; $350M -> "$350M"
export function fmtMoney(m: number | null): string {
  if (m === null) return "â€”";
  if (m >= 1000) return `$${(m / 1000).toFixed(m >= 10000 ? 1 : 2).replace(/\.?0+$/, "")}B`;
  return `$${Math.round(m).toLocaleString("en-US")}M`;
}

// The multiple shown: the stored one, or price / metric when both are known.
export function multipleOf(d: Pick<Deal, "multiple_x" | "price_usd_m" | "metric_usd_m">): number | null {
  if (d.multiple_x !== null) return d.multiple_x;
  if (d.price_usd_m !== null && d.metric_usd_m !== null && d.metric_usd_m > 0) return d.price_usd_m / d.metric_usd_m;
  return null;
}

// m/d/yyyy for exact dates, mm/yyyy when only the month is known, yyyy when only the year is.
export function fmtDealDate(date: string, precision: Deal["date_precision"]): string {
  const [y, m, d] = date.split("-").map(Number);
  if (precision === "year") return String(y);
  if (precision === "month") return `${m}/${y}`;
  return `${m}/${d}/${y}`;
}

export type SortKey = "date" | "target" | "acquiror" | "price" | "multiple";

export function sortDeals(deals: Deal[], key: SortKey, dir: "asc" | "desc"): Deal[] {
  const sign = dir === "asc" ? 1 : -1;
  const val = (d: Deal): string | number | null => {
    switch (key) {
      case "date":
        return d.announced_on;
      case "target":
        return d.target.toLowerCase();
      case "acquiror":
        return d.acquiror.toLowerCase();
      case "price":
        return d.price_usd_m;
      case "multiple":
        return multipleOf(d);
    }
  };
  return [...deals].sort((a, b) => {
    const x = val(a);
    const y = val(b);
    if (x === null && y === null) return 0;
    if (x === null) return 1; // blanks always last
    if (y === null) return -1;
    return x < y ? -sign : x > y ? sign : b.announced_on.localeCompare(a.announced_on);
  });
}
