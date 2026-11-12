"use client";

import { useState, useTransition, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { savePage } from "@/app/(app)/notes/actions";
import { Field, buttonCls, inputCls } from "@/components/ui";
import { displayName } from "@/lib/display-name";

const RichEditor = dynamic(() => import("@/components/RichEditor"), {
  ssr: false,
  loading: () => <p className="rounded-xl border border-line p-4 text-sm text-muted">Loading editor...</p>,
});

type Saved = { title: string; body: string; sectionId: string };

function stampOf(by: string | null, at: string): string {
  const when = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(at));
  return `Last edited by ${displayName(by)} on ${when}`;
}

// One page of the notebook: title, section and a long formatted body.
// One Edit button opens everything, one Save closes it again.
export default function NoteEditor({
  pageId,
  initial,
  sections,
  lastEdit,
  startEditing,
}: {
  pageId: string;
  initial: Saved;
  sections: { id: string; name: string }[];
  lastEdit: { by: string | null; at: string };
  startEditing: boolean;
}) {
  const [saved, setSaved] = useState<Saved>(initial);
  const [edit, setEdit] = useState(lastEdit);
  const [editing, setEditing] = useState(startEditing);
  const [draftBody, setDraftBody] = useState(initial.body);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("body", draftBody);
    startTransition(async () => {
      const res = await savePage(pageId, fd);
      if (res.error) {
        setError(res.error);
        return;
      }
      setError(null);
      setSaved({ title: String(fd.get("title") ?? "").trim() || "Untitled page", body: draftBody, sectionId: String(fd.get("section_id") ?? saved.sectionId) });
      setEdit({ by: res.by ?? null, at: res.at ?? new Date().toISOString() });
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-[30px] font-normal leading-tight text-aubergine">{saved.title}</h1>
            <p className="mt-1 text-xs italic text-muted">{stampOf(edit.by, edit.at)}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraftBody(saved.body);
              setEditing(true);
            }}
            className={buttonCls}
          >
            Edit
          </button>
        </div>
        <div className="mt-5 border-t border-line pt-5">
          {saved.body ? (
            <div className="rich min-h-[200px]" dangerouslySetInnerHTML={{ __html: saved.body }} />
          ) : (
            <p className="text-sm text-muted">Nothing written yet. Click Edit to start.</p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-6">
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <Field label="Title">
            <input name="title" required defaultValue={saved.title} className={inputCls} />
          </Field>
          <Field label="Section">
            <select name="section_id" defaultValue={saved.sectionId} className={inputCls}>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div>
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Notes</span>
          <RichEditor initialHtml={saved.body} onChange={setDraftBody} minHeight={420} label="Note page" tables />
        </div>
        {error && <p className="text-sm text-drop">Couldn&apos;t save: {error}</p>}
        <div className="flex items-center gap-3">
          <button disabled={pending} className={buttonCls}>
            {pending ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setEditing(false);
            }}
            disabled={pending}
            className="text-xs text-muted underline hover:text-ink"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
