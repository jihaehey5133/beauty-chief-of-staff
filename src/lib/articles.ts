import { createClient } from "@/lib/supabase/server";
import type { CompanyRef } from "@/lib/news-match";

export type SavedArticle = {
  id: string;
  title: string;
  url: string;
  source: string | null;
  published_at: string | null;
  summary: string | null;
  companies: { id: string; name: string }[];
};

type Row = {
  id: string;
  title: string;
  url: string;
  source: string | null;
  published_at: string | null;
  summary: string | null;
  article_companies: { companies: { id: string; name: string } | null }[];
};

// Articles you saved from the News page, newest first, with the companies they mention.
export async function getSavedArticles(): Promise<SavedArticle[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("articles")
    .select("id, title, url, source, published_at, summary, article_companies(companies(id, name))")
    .order("created_at", { ascending: false });
  if (error) return [];
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    title: r.title,
    url: r.url,
    source: r.source,
    published_at: r.published_at,
    summary: r.summary,
    companies: r.article_companies.flatMap((ac) => (ac.companies ? [ac.companies] : [])),
  }));
}

// Saved articles that mention one company (shown on its page).
export async function getArticlesForCompany(companyId: string): Promise<Pick<SavedArticle, "id" | "title" | "url" | "source" | "published_at">[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("article_companies")
    .select("articles(id, title, url, source, published_at)")
    .eq("company_id", companyId);
  if (error) return [];
  type Item = { id: string; title: string; url: string; source: string | null; published_at: string | null };
  return ((data ?? []) as unknown as { articles: Item | null }[])
    .flatMap((r) => (r.articles ? [r.articles] : []))
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
}

// Every company, for matching articles to them.
export async function getCompanyRefs(): Promise<CompanyRef[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("id, name, is_public");
  return (data ?? []) as CompanyRef[];
}
