import { Suspense } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import SubmitButton from "@/components/SubmitButton";
import WatchlistPanel from "@/components/WatchlistPanel";
import ImportStarter from "@/components/ImportStarter";
import ImportAesthetics from "@/components/ImportAesthetics";
import { sameCompany } from "@/lib/company-names";
import aesthetics from "@/data/seed-aesthetics.json";
import { Field, inputCls } from "@/components/ui";
import { getCompanies } from "@/lib/companies";
import { connection } from "next/server";
import { addCompany } from "./actions";

type Type = "public" | "private";

function AddCompany() {
  return (
    <details className="group mb-5 rounded-2xl border border-line bg-surface p-4">
      <summary className="cursor-pointer text-sm font-semibold text-aubergine">+ Add a company</summary>
      <form action={addCompany} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" required className={inputCls} />
        </Field>
        <Field label="Category">
          <input name="category" placeholder="Sunscreen, skincare, makeup..." className={inputCls} />
        </Field>
        <Field label="Public or private">
          <select name="is_public" defaultValue="false" className={inputCls}>
            <option value="false">Private</option>
            <option value="true">Public</option>
          </select>
        </Field>
        <Field label="Ticker">
          <input name="ticker" placeholder="ELF" className={inputCls} />
        </Field>
        <Field label="HQ">
          <input name="hq" className={inputCls} />
        </Field>
        <Field label="Funding stage / owner">
          <input name="funding_stage" placeholder="Bootstrapped, Seed, Series A..." className={inputCls} />
        </Field>
        <Field label="Website">
          <input name="website" className={inputCls} />
        </Field>
        <div className="flex items-end">
          <SubmitButton pendingText="Adding...">Add company</SubmitButton>
        </div>
      </form>
    </details>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        active ? "border-aubergine bg-aubergine text-surface" : "border-line bg-surface text-ink hover:border-muted"
      }`}
    >
      {children}
    </Link>
  );
}

function href(type: Type | undefined, q: string | undefined) {
  const p = new URLSearchParams();
  if (type) p.set("type", type);
  if (q) p.set("q", q);
  const s = p.toString();
  return s ? `/companies?${s}` : "/companies";
}

async function CompaniesTable({ searchParams }: { searchParams: Promise<{ type?: string; q?: string; import?: string }> }) {
  await connection(); // read per request (uses your login), never prerendered
  const sp = await searchParams;
  const type: Type | undefined = sp.type === "public" || sp.type === "private" ? sp.type : undefined;
  const q = (sp.q ?? "").trim();
  const showImport = sp.import === "1"; // /companies?import=1 brings the starter-data box back

  const all = await getCompanies();
  const needle = q.toLowerCase();
  const missingAesthetics = aesthetics.companies.filter((a) => !all.some((c) => sameCompany(c.name, a.name))).length;
  const importBox = (
    <>
      {all.length === 0 || showImport ? <ImportStarter /> : null}
      {all.length > 0 && missingAesthetics > 0 ? <ImportAesthetics missing={missingAesthetics} /> : null}
    </>
  );
  const companies = all.filter(
    (c) =>
      (!type || c.is_public === (type === "public")) &&
      (!needle ||
        [c.name, c.category, c.products, c.hq, c.funding_stage, c.status].some((f) => f?.toLowerCase().includes(needle)) ||
        c.people.some((p) => p.name.toLowerCase().includes(needle))),
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip href={href(undefined, q)} active={!type}>
          All ({all.length})
        </Chip>
        <Chip href={href("public", q)} active={type === "public"}>
          Public ({all.filter((c) => c.is_public).length})
        </Chip>
        <Chip href={href("private", q)} active={type === "private"}>
          Private ({all.filter((c) => !c.is_public).length})
        </Chip>
        <form action="/companies" className="ml-auto flex gap-2">
          {type && <input type="hidden" name="type" value={type} />}
          <input name="q" defaultValue={q} placeholder="Search companies or people..." className="w-56 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink placeholder:text-muted" />
        </form>
      </div>

      {all.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No companies yet. Add one above, or load the starter data below.</p>
      ) : companies.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No companies match that.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
                <th className="px-4 py-3 font-semibold">Company</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">HQ</th>
                <th className="px-4 py-3 font-semibold">Owner / stage</th>
                <th className="px-4 py-3 font-semibold">Key people</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0 hover:bg-bg">
                  <td className="max-w-[220px] px-4 py-3 align-top">
                    <Link href={`/companies/${c.id}`} className="font-medium text-ink hover:text-aubergine hover:underline">
                      {c.name}
                    </Link>
                    {c.status && <div className="text-xs text-muted">{c.status}</div>}
                  </td>
                  <td className="px-4 py-3 align-top text-muted">{c.category}</td>
                  <td className="whitespace-nowrap px-4 py-3 align-top text-muted">
                    {c.is_public ? `Public${c.ticker ? ` · ${c.ticker}` : ""}` : "Private"}
                  </td>
                  <td className="px-4 py-3 align-top text-muted">{c.hq}</td>
                  <td className="max-w-[220px] px-4 py-3 align-top text-muted">{c.funding_stage}</td>
                  <td className="px-4 py-3 align-top">
                    {c.people.map((p) => (
                      <div key={p.id}>
                        {p.name}
                        {p.role && <span className="text-xs text-muted"> · {p.role}</span>}
                      </div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {importBox}
    </>
  );
}

export default function CompaniesPage(props: PageProps<"/companies">) {
  return (
    <div className="mx-auto max-w-[1280px]">
      <PageHeader eyebrow="CRM" title="Companies" />
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <AddCompany />
          <Suspense fallback={<PanelSkeleton />}>
            <CompaniesTable searchParams={props.searchParams} />
          </Suspense>
        </div>
        <Suspense fallback={<PanelSkeleton />}>
          <WatchlistPanel />
        </Suspense>
      </div>
    </div>
  );
}
