import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import SubmitButton from "@/components/SubmitButton";
import { Field, Panel, inputCls, ghostButtonCls } from "@/components/ui";
import { getCompany, getPeople, getCompanyNotes, type Person } from "@/lib/companies";
import { connection } from "next/server";
import { normalizeUrl } from "@/lib/embeds";
import { formatMedium } from "@/lib/dates";
import { sanitizeRich } from "@/lib/sanitize";
import Tabs from "@/components/Tabs";
import {
  updateCompany,
  deleteCompany,
  addPerson,
  updatePerson,
  deletePerson,
  addNote,
  deleteNote,
} from "../actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function PersonFields({ p }: { p?: Person }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" required defaultValue={p?.name} className={inputCls} />
        </Field>
        <Field label="Role">
          <input name="role" defaultValue={p?.role ?? ""} placeholder="Founder & CEO" className={inputCls} />
        </Field>
      </div>
      <Field label="Background">
        <textarea name="background" rows={3} defaultValue={p?.background ?? ""} className={inputCls} />
      </Field>
      <Field label="Why they matter">
        <textarea name="why_they_matter" rows={3} defaultValue={p?.why_they_matter ?? ""} className={inputCls} />
      </Field>
    </div>
  );
}

async function CompanyContent({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // read per request (uses your login), never prerendered
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const company = await getCompany(id);
  if (!company) notFound();
  const [people, notes] = await Promise.all([getPeople(id), getCompanyNotes(id)]);
  const site = company.website ? normalizeUrl(company.website) : null;

  const overviewBlock = (
    <div className="space-y-6">
      <Panel title="People">
        {people.length === 0 && <p className="mb-3 text-sm text-muted">No one added yet. Add founders, CEOs and other key people below.</p>}
        <ul className="space-y-3">
          {people.map((p) => (
            <li key={p.id} className="rounded-xl border border-line p-4">
              <div className="font-serif text-2xl leading-tight text-aubergine">{p.name}</div>
              {p.role && <div className="text-sm text-muted">{p.role}</div>}
              {p.background && (
                <p className="mt-2 whitespace-pre-wrap text-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Background </span>
                  {p.background}
                </p>
              )}
              {p.why_they_matter && (
                <p className="mt-2 whitespace-pre-wrap text-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Why they matter </span>
                  {p.why_they_matter}
                </p>
              )}
              <details className="mt-3">
                <summary className={`${ghostButtonCls} cursor-pointer`}>Edit</summary>
                <form action={updatePerson.bind(null, p.id, id)} className="mt-3 space-y-3">
                  <PersonFields p={p} />
                  <SubmitButton>Save</SubmitButton>
                </form>
                <form action={deletePerson.bind(null, p.id, id)} className="mt-3">
                  <button className={`${ghostButtonCls} hover:text-drop`}>Remove {p.name}</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold text-aubergine">+ Add a person</summary>
          <form action={addPerson.bind(null, id)} className="mt-3 space-y-3">
            <PersonFields />
            <SubmitButton pendingText="Adding...">Add person</SubmitButton>
          </form>
        </details>
      </Panel>

      <Panel title="Notes">
        <form action={addNote.bind(null, id)} className="mb-4 space-y-2">
          <textarea name="body" required rows={3} placeholder="Add a note..." className={inputCls} />
          <SubmitButton pendingText="Adding...">Add note</SubmitButton>
        </form>
        {notes.length === 0 && <p className="text-sm text-muted">No notes yet.</p>}
        <ul className="space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-xl border border-line p-3">
              <p className="whitespace-pre-wrap text-sm">{n.body}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-muted">
                <span>{formatMedium(n.created_at.slice(0, 10))}</span>
                <form action={deleteNote.bind(null, n.id, id)}>
                  <button className="underline hover:text-drop">Delete</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1180px]">
      <Link href="/companies" className="mb-4 inline-block text-xs text-muted underline">
        ← Companies
      </Link>
      <PageHeader
        eyebrow={company.category ?? "Company"}
        title={company.name}
        meta={
          <>
            <strong className="block text-[15px] text-ink">
              {company.is_public ? `Public${company.ticker ? ` · ${company.ticker}` : ""}` : "Private"}
            </strong>
            {site && (
              <a href={site} target="_blank" rel="noopener noreferrer" className="underline">
                {company.website}
              </a>
            )}
          </>
        }
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {company.primer_html || company.financials_html ? (
            <Tabs
              tabs={[
                { id: "overview", label: "Overview" },
                ...(company.primer_html ? [{ id: "primer", label: "Primer" }] : []),
                ...(company.financials_html ? [{ id: "financials", label: "Financials" }] : []),
              ]}
              panels={{
                overview: overviewBlock,
                primer: company.primer_html ? <div className="rich rounded-2xl border border-line bg-surface p-6" dangerouslySetInnerHTML={{ __html: sanitizeRich(company.primer_html) }} /> : null,
                financials: company.financials_html ? <div className="rich rounded-2xl border border-line bg-surface p-6" dangerouslySetInnerHTML={{ __html: sanitizeRich(company.financials_html) }} /> : null,
              }}
            />
          ) : (
            overviewBlock
          )}
        </div>

        <Panel title="Details">
          <form action={updateCompany.bind(null, id)} className="space-y-3">
            <Field label="Name">
              <input name="name" required defaultValue={company.name} className={inputCls} />
            </Field>
            <Field label="Category">
              <input name="category" defaultValue={company.category ?? ""} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Public or private">
                <select name="is_public" defaultValue={String(company.is_public)} className={inputCls}>
                  <option value="false">Private</option>
                  <option value="true">Public</option>
                </select>
              </Field>
              <Field label="Ticker">
                <input name="ticker" defaultValue={company.ticker ?? ""} className={inputCls} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Founded">
                <input name="founded_year" type="number" defaultValue={company.founded_year ?? ""} className={inputCls} />
              </Field>
              <Field label="HQ">
                <input name="hq" defaultValue={company.hq ?? ""} className={inputCls} />
              </Field>
            </div>
            <Field label="Funding stage">
              <input name="funding_stage" defaultValue={company.funding_stage ?? ""} className={inputCls} />
            </Field>
            <Field label="Status">
              <input name="status" defaultValue={company.status ?? ""} placeholder="Researching, reached out..." className={inputCls} />
            </Field>
            <Field label="Website">
              <input name="website" defaultValue={company.website ?? ""} className={inputCls} />
            </Field>
            <Field label="Products">
              <textarea name="products" rows={3} defaultValue={company.products ?? ""} className={inputCls} />
            </Field>
            <Field label="Summary">
              <textarea name="notes" rows={4} defaultValue={company.notes ?? ""} className={inputCls} />
            </Field>
            <SubmitButton>Save details</SubmitButton>
          </form>
          <form action={deleteCompany.bind(null, id)} className="mt-4 border-t border-line pt-3">
            <button className={`${ghostButtonCls} hover:text-drop`}>Delete this company (and its people and notes)</button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

export default function CompanyPage(props: PageProps<"/companies/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
      <CompanyContent params={props.params} />
    </Suspense>
  );
}
