"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { saveDeal, deleteDeal } from "@/app/(app)/news/deal-actions";
import { Field, buttonCls, inputCls } from "@/components/ui";
import type { Deal } from "@/lib/deals";

const STATUSES = ["Closed", "Announced", "Pending", "Terminated"];

// A pop-up form for adding a deal (deal = null) or editing one. Blank price or multiple means "not disclosed".
export default function DealEditor({ deal, acquirors, label }: { deal: Deal | null; acquirors: string[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await saveDeal(deal?.id ?? null, fd);
      if (res.error) setError(res.error);
      else {
        setError(null);
        setOpen(false);
      }
    });
  }

  function remove() {
    if (!deal || !confirm(`Delete the ${deal.acquiror} / ${deal.target} deal?`)) return;
    startTransition(async () => {
      const res = await deleteDeal(deal.id);
      if (res.error) setError(res.error);
      else setOpen(false);
    });
  }

  const v = (x: string | number | null | undefined) => (x === null || x === undefined ? "" : String(x));

  return (
    <>
      {deal ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs text-muted underline hover:text-ink">
          Edit
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={buttonCls}>
          {label ?? "+ Add a deal"}
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4" onClick={() => setOpen(false)} role="dialog" aria-modal="true">
          <form onSubmit={onSubmit} onClick={(e) => e.stopPropagation()} className="my-6 w-full max-w-3xl space-y-3 rounded-2xl bg-surface p-6">
            <h2 className="font-serif text-[28px] leading-tight text-aubergine">{deal ? "Edit deal" : "Add a deal"}</h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Target (who was bought)">
                <input name="target" required defaultValue={v(deal?.target)} className={inputCls} />
              </Field>
              <Field label="Acquiror (the buyer)">
                <input name="acquiror" required list="deal-acquirors" defaultValue={v(deal?.acquiror)} className={inputCls} />
                <datalist id="deal-acquirors">
                  {acquirors.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </Field>
              <Field label="Announced">
                <input name="announced_on" type="date" required defaultValue={v(deal?.announced_on)} className={inputCls} />
              </Field>
              <Field label="How exact is that date?">
                <select name="date_precision" defaultValue={deal?.date_precision ?? "day"} className={inputCls}>
                  <option value="day">Exact day</option>
                  <option value="month">Only the month is known</option>
                  <option value="year">Only the year is known</option>
                </select>
              </Field>
              <Field label="Closed (optional)">
                <input name="closed_on" type="date" defaultValue={v(deal?.closed_on)} className={inputCls} />
              </Field>
              <Field label="Stake bought">
                <input name="stake" defaultValue={v(deal?.stake)} placeholder="100%, Majority, Minority (10%)" className={inputCls} />
              </Field>
              <Field label="Status">
                <select name="status" defaultValue={v(deal?.status)} className={inputCls}>
                  <option value="">—</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Confidence in the facts">
                <select name="confidence" defaultValue={v(deal?.confidence)} className={inputCls}>
                  <option value="">—</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </Field>
            </div>

            <Field label="Description of target">
              <textarea name="target_description" rows={2} defaultValue={v(deal?.target_description)} className={inputCls} />
            </Field>
            <Field label="Rationale for the acquisition">
              <textarea name="rationale" rows={3} defaultValue={v(deal?.rationale)} className={inputCls} />
            </Field>
            <Field label="How it has gone since">
              <textarea name="outcome" rows={2} defaultValue={v(deal?.outcome)} className={inputCls} />
            </Field>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Price (US$ millions)">
                <input name="price_usd_m" inputMode="decimal" defaultValue={v(deal?.price_usd_m)} placeholder="1450" className={inputCls} />
              </Field>
              <Field label="Revenue or EBITDA?">
                <select name="metric_type" defaultValue={v(deal?.metric_type)} className={inputCls}>
                  <option value="">—</option>
                  <option value="Revenue">Revenue</option>
                  <option value="EBITDA">EBITDA</option>
                </select>
              </Field>
              <Field label="That figure (US$ millions)">
                <input name="metric_usd_m" inputMode="decimal" defaultValue={v(deal?.metric_usd_m)} className={inputCls} />
              </Field>
              <Field label="Multiple (x), blank = price ÷ figure">
                <input name="multiple_x" inputMode="decimal" defaultValue={v(deal?.multiple_x)} className={inputCls} />
              </Field>
              <Field label="Where the price comes from">
                <input name="price_note" defaultValue={v(deal?.price_note)} className={inputCls} />
              </Field>
              <Field label="What the figure covers">
                <input name="metric_note" defaultValue={v(deal?.metric_note)} placeholder="LTM net sales" className={inputCls} />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Link to the announcement">
                <input name="source_url" defaultValue={v(deal?.source_url)} placeholder="https://..." className={inputCls} />
              </Field>
              <Field label="Publisher">
                <input name="source_name" defaultValue={v(deal?.source_name)} className={inputCls} />
              </Field>
            </div>
            <Field label="Notes to self">
              <textarea name="notes" rows={2} defaultValue={v(deal?.notes)} className={inputCls} />
            </Field>

            {error && <p className="text-sm text-drop">{error}</p>}

            <div className="flex items-center gap-3 pt-1">
              <button disabled={pending} className={buttonCls}>
                {pending ? "Saving..." : "Save"}
              </button>
              <button type="button" disabled={pending} onClick={() => setOpen(false)} className="text-xs text-muted underline hover:text-ink">
                Cancel
              </button>
              {deal && (
                <button type="button" disabled={pending} onClick={remove} className="ml-auto text-xs text-muted underline hover:text-drop">
                  Delete this deal
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </>
  );
}
