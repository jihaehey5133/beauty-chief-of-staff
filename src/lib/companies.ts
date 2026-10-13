import { createClient } from "@/lib/supabase/server";

export type Person = {
  id: string;
  name: string;
  role: string | null;
  company_id: string | null;
  background: string | null;
  why_they_matter: string | null;
};

export type Company = {
  id: string;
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
};

export type CompanyWithPeople = Company & { people: Pick<Person, "id" | "name" | "role">[] };

export type Note = { id: string; body: string; created_at: string };

export async function getCompanies(): Promise<CompanyWithPeople[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("companies").select("*, people(id, name, role)").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as CompanyWithPeople[];
}

export async function getCompany(id: string): Promise<Company | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  return (data as Company | null) ?? null;
}

export async function getPeople(companyId: string): Promise<Person[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("people").select("*").eq("company_id", companyId).order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as Person[];
}

export async function getCompanyNotes(companyId: string): Promise<Note[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .select("id, body, created_at")
    .eq("company_id", companyId)
    .is("person_id", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Note[];
}
