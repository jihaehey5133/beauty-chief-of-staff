import { createClient } from "@/lib/supabase/server";
import type { LeaderPerson } from "@/lib/flashcards-core";

// Everyone who is linked to a company, with that company's name.
export async function getLeaderPeople(): Promise<LeaderPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("people")
    .select("id, name, role, company_id, companies(id, name, is_public)")
    .not("company_id", "is", null);
  if (error) return [];
  type Row = { id: string; name: string; role: string | null; companies: { id: string; name: string; is_public: boolean } | null };
  return ((data ?? []) as unknown as Row[]).flatMap((r) =>
    r.companies ? [{ id: r.id, name: r.name, role: r.role, brand: r.companies.name, brandId: r.companies.id, isPublic: r.companies.is_public }] : [],
  );
}
