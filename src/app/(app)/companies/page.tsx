import { Suspense } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import SubmitButton from "@/components/SubmitButton";
import { Field, inputCls } from "@/components/ui";
import { getCompanies } from "@/lib/companies";
import { addCompany } from "./actions";

function AddCompany() {
  return (
    <details className="group mb-6 rounded-2xl border border-line bg-surface p-4">
      <summary className="cursor-pointer text-sm font-semibold text-aubergine">+ Add a company</summary>
      <form action={addCompany} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
        <Field label="Funding stage">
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

async function CompaniesTable() {
  const companies = await getCompanies();

  if (companies.length === 0) {
    return <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">No companies yet. Add your first one above.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
            <th className="px-4 py-3 font-semibold">Company</th>
            <th className="px-4 py-3 font-semibold">Category</th>
            <th className="px-4 py-3 font-semibold">Type</th>
            <th className="px-4 py-3 font-semibold">HQ</th>
            <th className="px-4 py-3 font-semibold">Stage</th>
            <th className="px-4 py-3 font-semibold">Key people</th>
          </tr>
        </thead>
        <tbody>
          {companies.map((c) => (
            <tr key={c.id} className="border-b border-line last:border-0 hover:bg-bg">
              <td className="px-4 py-3 align-top">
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
              <td className="px-4 py-3 align-top text-muted">{c.funding_stage}</td>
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
  );
}

export default function CompaniesPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader eyebrow="CRM" title="Companies" />
      <AddCompany />
      <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
        <CompaniesTable />
      </Suspense>
    </div>
  );
}
