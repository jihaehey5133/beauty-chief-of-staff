"use client";

import { useState, useTransition, type FormEvent } from "react";
import { updateLibraryItem } from "@/app/(app)/library/actions";
import { Field, Panel, buttonCls, inputCls } from "@/components/ui";

type Details = { title: string; date: string; topic: string; description: string };

function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }).format(
    new Date(`${date}T12:00:00Z`),
  );
}

// Shows title, date, topic and description. "Edit" opens the form; "Save" goes back to the clean view.
export default function DetailsCard({
  itemId,
  initial,
  today,
  suggestions,
}: {
  itemId: string;
  initial: Details;
  today: string;
  suggestions: string[];
}) {
  const [saved, setSaved] = useState<Details>(initial);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateLibraryItem(itemId, fd);
      setSaved({
        title: String(fd.get("title") ?? "").trim() || "Untitled",
        date: String(fd.get("listened_on") ?? "") || today,
        topic: String(fd.get("topic") ?? "").trim(),
        description: String(fd.get("description") ?? "").trim(),
      });
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-[18px]">
        <h1 className="text-lg font-bold leading-snug text-ink">{saved.title}</h1>
        <p className="mt-0.5 text-xs italic text-muted">
          {formatDate(saved.date)}
          {saved.topic && (
            <>
              {" · "}
              <span className="not-italic font-semibold text-aubergine">{saved.topic}</span>
            </>
          )}
        </p>
        {saved.description && <p className="mt-3 whitespace-pre-wrap text-sm">{saved.description}</p>}
        <button type="button" onClick={() => setEditing(true)} className="mt-3 text-xs text-muted underline hover:text-ink">
          Edit details
        </button>
      </section>
    );
  }

  return (
    <Panel title="Details">
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label="Title">
          <input name="title" required defaultValue={saved.title} className={inputCls} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date listened / read">
            <input name="listened_on" type="date" defaultValue={saved.date} className={inputCls} />
          </Field>
          <Field label="Company / Topic">
            <input name="topic" list="topic-suggestions" defaultValue={saved.topic} placeholder="e.g. e.l.f., Sunscreen" className={inputCls} />
            <datalist id="topic-suggestions">
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
        </div>
        <Field label="Description">
          <textarea name="description" rows={3} defaultValue={saved.description} className={inputCls} />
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
