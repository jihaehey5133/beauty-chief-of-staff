"use client";

import { useState, useTransition } from "react";
import { saveDocument } from "@/app/(app)/companies/actions";
import dynamic from "next/dynamic";
import { buttonCls } from "@/components/ui";

// The editor library only runs in the browser (it is only needed once you click Edit/Add).
const RichEditor = dynamic(() => import("@/components/RichEditor"), {
  ssr: false,
  loading: () => <p className="rounded-xl border border-line p-4 text-sm text-muted">Loading editor...</p>,
});

// A long document on a company page (the Primer or Financials tab).
// Shows it nicely formatted; "Edit" opens the full editor (tables included); "Save" returns to the view.
export default function DocPanel({
  companyId,
  field,
  html,
  emptyText,
}: {
  companyId: string;
  field: "primer_html" | "financials_html";
  html: string;
  emptyText: string;
}) {
  const [saved, setSaved] = useState(html);
  const [draft, setDraft] = useState(html);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      await saveDocument(companyId, field, draft);
      setSaved(draft);
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6">
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setDraft(saved);
              setEditing(true);
            }}
            className={buttonCls}
          >
            Edit
          </button>
        </div>
        {saved ? <div className="rich" dangerouslySetInnerHTML={{ __html: saved }} /> : <p className="text-sm text-muted">{emptyText}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <RichEditor initialHtml={saved} onChange={setDraft} minHeight={420} label="Document" tables />
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={pending} onClick={save} className={buttonCls}>
          {pending ? "Saving..." : "Save"}
        </button>
        <button type="button" disabled={pending} onClick={() => setEditing(false)} className="text-xs text-muted underline hover:text-ink">
          Cancel
        </button>
      </div>
    </div>
  );
}
