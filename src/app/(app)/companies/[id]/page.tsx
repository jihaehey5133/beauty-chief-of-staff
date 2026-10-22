import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import SubmitButton from "@/components/SubmitButton";
import { Field, Panel, inputCls, ghostButtonCls } from "@/components/ui";
import { getCompany, getPeople, getCompanyNotes, type Person } from "@/lib/companies";
import { connection } from "next/server";
import { normalizeUrl } from "@/lib/embeds";
import { formatMedium } from "@/lib/dates";
import { sanitizeRich, storedToHtml } from "@/lib/sanitize";
import CompanyDetails from "@/components/CompanyDetails";
import CompanyNotes from "@/components/CompanyNotes";
import Tabs from "@/components/Tabs";
import DocPanel from "@/components/DocPanel";
import ImageGallery from "@/components/ImageGallery";
import { getImages } from "@/lib/images";
import { getArticlesForCompany } from "@/lib/articles";
import { addPerson, updatePerson, deletePerson } from "../actions";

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
  const people = await getPeople(id);
  const [notes, pictures, articles] = await Promise.all([getCompanyNotes(id), getImages(id, people.map((p) => p.id)), getArticlesForCompany(id)]);
  const site = company.website ? normalizeUrl(company.website) : null;

  const overviewBlock = (
    <div className="space-y-6">
      <Panel title="People">
        {people.length === 0 && <p className="mb-3 text-sm text-muted">No one added yet. Add founders, CEOs and other key people below.</p>}
        <ul className="space-y-3">
          {people.map((p) => (
            <li key={p.id} className="rounded-xl border border-line p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <ImageGallery
                  variant="strip"
                  images={pictures.images.filter((i) => i.person_id === p.id)}
                  target={{ kind: "person", targetId: p.id, companyId: id }}
                  missing={pictures.missing}
                />
                {/* Name, title and the written details all sit together, beside the photo */}
                <div className="min-w-0 flex-1">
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
                </div>
              </div>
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

      <Panel title="Pictures">
        <p className="mb-3 text-xs text-muted">Products, logo, packaging, anything worth remembering.</p>
        <ImageGallery
          images={pictures.images.filter((i) => i.company_id === id)}
          target={{ kind: "company", targetId: id, companyId: id }}
          missing={pictures.missing}
        />
      </Panel>

      <Panel title="In the news">
        {articles.length === 0 ? (
          <p className="text-sm text-muted">
            No saved articles yet. Save a headline on the <Link href="/news" className="underline">News</Link> page and it shows up here when it mentions this company.
          </p>
        ) : (
          <ul className="space-y-3">
            {articles.map((a) => (
              <li key={a.id}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink hover:text-aubergine hover:underline">
                  {a.title}
                </a>
                <div className="text-xs text-muted">
                  {a.source}
                  {a.published_at && ` · ${formatMedium(a.published_at.slice(0, 10))}`}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Notes">
        <CompanyNotes
          companyId={id}
          notes={notes.map((n) => ({ id: n.id, html: storedToHtml(n.body), date: formatMedium(n.created_at.slice(0, 10)) }))}
        />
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
          <Tabs
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "primer", label: "Primer" },
              ...(company.financials_html ? [{ id: "financials", label: "Financials" }] : []),
            ]}
            panels={{
              overview: overviewBlock,
              primer: (
                <DocPanel
                  companyId={id}
                  field="primer_html"
                  html={company.primer_html ? sanitizeRich(company.primer_html) : ""}
                  emptyText="No primer yet. Click Edit to write one: history, products, leadership, what to remember."
                />
              ),
              financials: company.financials_html ? (
                <DocPanel companyId={id} field="financials_html" html={sanitizeRich(company.financials_html)} emptyText="" />
              ) : null,
            }}
          />
        </div>

        <CompanyDetails
          companyId={id}
          initial={{
            name: company.name,
            category: company.category ?? "",
            is_public: company.is_public,
            ticker: company.ticker ?? "",
            founded_year: company.founded_year ? String(company.founded_year) : "",
            hq: company.hq ?? "",
            funding_stage: company.funding_stage ?? "",
            status: company.status ?? "",
            website: company.website ?? "",
            products: company.products ?? "",
            notes: company.notes ?? "",
          }}
        />
      </div>
    </div>
  );
}

export default function CompanyPage(props: PageProps<"/companies/[id]">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <CompanyContent params={props.params} />
    </Suspense>
  );
}
