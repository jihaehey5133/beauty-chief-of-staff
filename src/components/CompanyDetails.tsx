"use client";

import { useState, useTransition, type FormEvent } from "react";
import { updateCompany, deleteCompany } from "@/app/(app)/companies/actions";
import { Field, Panel, buttonCls, ghostButtonCls, inputCls } from "@/components/ui";

export type CompanyFields = {
  name: string;
  category: string;
  is_public: boolean;
  ticker: string;
  founded_year: string;
  hq: string;
  funding_stage: string;
  status: string;
  website: string;
  products: string;
  notes: string;
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm">{children || <span className="text-muted">—</span>}</dd>
    </div>
  );
}

function siteHref(url: string): string | null {
  const s = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

// Shows every detail on its own labelled line. "Edit" opens the form; "Save" goes back to this view.
export default function CompanyDetails({ companyId, initial }: { companyId: string; initial: CompanyFields }) {
  const [saved, setSaved] = useState<CompanyFields>(initial);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    startTransition(async () => {
      await updateCompany(companyId, fd);
      setSaved({
        name: get("name") || "Untitled company",
        category: get("category"),
        is_public: get("is_public") === "true",
        ticker: get("ticker"),
        founded_year: get("founded_year"),
        hq: get("hq"),
        funding_stage: get("funding_stage"),
        status: get("status"),
        website: get("website"),
        products: get("products"),
        notes: get("notes"),
      });
      setEditing(false);
    });
  }

  if (!editing) {
    const href = saved.website ? siteHref(saved.website) : null;
    return (
      <Panel title="Details">
        <dl className="space-y-3">
          <Row label="Category">{saved.category}</Row>
          <Row label="Type">{saved.is_public ? `Public${saved.ticker ? ` · ${saved.ticker}` : ""}` : "Private"}</Row>
          <Row label="Founded">{saved.founded_year}</Row>
          <Row label="HQ">{saved.hq}</Row>
          <Row label="Owner / funding stage">{saved.funding_stage}</Row>
          <Row label="Status">{saved.status}</Row>
          <Row label="Website">
            {saved.website &&
              (href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="underline hover:text-aubergine">
                  {saved.website}
                </a>
              ) : (
                saved.website
              ))}
          </Row>
          <Row label="Products">{saved.products}</Row>
          <Row label="Summary">{saved.notes}</Row>
        </dl>
        <button type="button" onClick={() => setEditing(true)} className={`${buttonCls} mt-5`}>
          Edit
        </button>
        <form
          action={deleteCompany.bind(null, companyId)}
          className="mt-4 border-t border-line pt-3"
          onSubmit={(e) => {
            if (!confirm("Delete this company and all of its people and notes?")) e.preventDefault();
          }}
        >
          <button className={`${ghostButtonCls} hover:text-drop`}>Delete this company</button>
        </form>
      </Panel>
    );
  }

  return (
    <Panel title="Details">
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label="Name">
          <input name="name" required defaultValue={saved.name} className={inputCls} />
        </Field>
        <Field label="Category">
          <input name="category" defaultValue={saved.category} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Public or private">
            <select name="is_public" defaultValue={String(saved.is_public)} className={inputCls}>
              <option value="false">Private</option>
              <option value="true">Public</option>
            </select>
          </Field>
          <Field label="Ticker">
            <input name="ticker" defaultValue={saved.ticker} className={inputCls} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Founded">
            <input name="founded_year" type="number" defaultValue={saved.founded_year} className={inputCls} />
          </Field>
          <Field label="HQ">
            <input name="hq" defaultValue={saved.hq} className={inputCls} />
          </Field>
        </div>
        <Field label="Owner / funding stage">
          <input name="funding_stage" defaultValue={saved.funding_stage} className={inputCls} />
        </Field>
        <Field label="Status">
          <input name="status" defaultValue={saved.status} placeholder="Researching, reached out..." className={inputCls} />
        </Field>
        <Field label="Website">
          <input name="website" defaultValue={saved.website} className={inputCls} />
        </Field>
        <Field label="Products">
          <textarea name="products" rows={3} defaultValue={saved.products} className={inputCls} />
        </Field>
        <Field label="Summary">
          <textarea name="notes" rows={4} defaultValue={saved.notes} className={inputCls} />
        </Field>
        <div className="flex items-center gap-3">
          <button disabled={pending} className={buttonCls}>
            {pending ? "Saving..." : "Save"}
          </button>
          <button type="button" disabled={pending} onClick={() => setEditing(false)} className="text-xs text-muted underline hover:text-ink">
            Cancel
          </button>
        </div>
      </form>
    </Panel>
  );
}
