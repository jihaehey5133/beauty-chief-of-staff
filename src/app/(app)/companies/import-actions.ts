"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRich } from "@/lib/sanitize";

type SeedPerson = { name: string; role: string | null; background: string | null; why_they_matter: string | null };
type SeedCompany = {
  name: string;
  category: string | null;
  is_public: boolean;
  ticker: string | null;
  products: string | null;
  founded_year: number | null;
  hq: string | null;
  funding_stage: string | null;
  status: string | null;
  notes: string | null;
  website: string | null;
  primer_html: string | null;
  financials_html: string | null;
  people: SeedPerson[];
};

export type ImportResult = { ok?: string; error?: string };

// "Estée Lauder" and "Estee Lauder Companies" should count as the same company.
function norm(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+ ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sameCompany(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  return x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `);
}

// Loads the 35 starter companies (5 public giants + 30 indie/prestige skincare brands) with their
// key people and long-form primers. Safe to run again: companies you already have are skipped
// (their primer is filled in only if it is still empty).
export async function importStarterData(): Promise<ImportResult> {
  const seed = (await import("@/data/seed-companies.json")).default as { companies: SeedCompany[] };
  const supabase = await createClient();

  const { data: existing, error: readError } = await supabase.from("companies").select("id, name, primer_html, financials_html");
  if (readError) {
    if (/primer_html|financials_html/.test(readError.message)) {
      return {
        error:
          'Your database is missing the new columns. In Supabase, open SQL Editor and run the "Company primers + watchlist" SQL (it is at the bottom of supabase/schema.sql), then try again.',
      };
    }
    return { error: readError.message };
  }

  const have = existing ?? [];
  const toInsert: SeedCompany[] = [];
  let filled = 0;

  for (const c of seed.companies) {
    const match = have.find((h) => sameCompany(h.name, c.name));
    if (!match) {
      toInsert.push(c);
      continue;
    }
    const patch: Record<string, string> = {};
    if (!match.primer_html && c.primer_html) patch.primer_html = sanitizeRich(c.primer_html);
    if (!match.financials_html && c.financials_html) patch.financials_html = sanitizeRich(c.financials_html);
    if (Object.keys(patch).length > 0) {
      const { error } = await supabase.from("companies").update(patch).eq("id", match.id);
      if (error) return { error: error.message };
      filled++;
    }
  }

  let added = 0;
  let people = 0;
  for (let i = 0; i < toInsert.length; i += 8) {
    const chunk = toInsert.slice(i, i + 8);
    const rows = chunk.map((c) => {
      // People go in their own table (below), so the key must not be sent with the company at all.
      const row: Partial<SeedCompany> = { ...c };
      delete row.people;
      return {
        ...row,
        primer_html: c.primer_html ? sanitizeRich(c.primer_html) : null,
        financials_html: c.financials_html ? sanitizeRich(c.financials_html) : null,
      };
    });
    const { data: inserted, error } = await supabase.from("companies").insert(rows).select("id, name");
    if (error) return { error: error.message };
    added += inserted.length;

    const peopleRows = chunk.flatMap((c) => {
      const id = inserted.find((r) => r.name === c.name)?.id;
      return id ? c.people.map((p) => ({ ...p, company_id: id })) : [];
    });
    if (peopleRows.length > 0) {
      const { error: pErr } = await supabase.from("people").insert(peopleRows);
      if (pErr) return { error: pErr.message };
      people += peopleRows.length;
    }
  }

  revalidatePath("/companies");
  const skipped = seed.companies.length - toInsert.length;
  return {
    ok: `Added ${added} companies and ${people} people. ${skipped > 0 ? `${skipped} were already there (${filled} got their primer filled in).` : ""}`.trim(),
  };
}
