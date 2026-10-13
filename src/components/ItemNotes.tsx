"use client";

import { useState, useTransition, type FormEvent } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontSize } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import { saveLibraryItem } from "@/app/(app)/library/actions";
import RichToolbar from "@/components/RichToolbar";
import { Field, buttonCls, inputCls } from "@/components/ui";
import { formatMedium } from "@/lib/dates";

type Saved = { title: string; date: string; topic: string; description: string; takeaways: string };

// One section for everything you write about a library item: title, date, topic,
// description and takeaways. A single Edit button opens all of it; a single Save closes it.
export default function ItemNotes({
  itemId,
  initial,
  today,
  suggestions,
}: {
  itemId: string;
  initial: Saved;
  today: string;
  suggestions: string[];
}) {
  const [saved, setSaved] = useState<Saved>(initial);
  const [editing, setEditing] = useState(!initial.takeaways);
  const [pending, startTransition] = useTransition();

  const editor = useEditor({
    extensions: [StarterKit, TextStyle, Color, FontSize, Highlight.configure({ multicolor: true })],
    content: saved.takeaways,
    immediatelyRender: false,
    editorProps: { attributes: { class: "rich min-h-[300px] p-4 outline-none", "aria-label": "My takeaways" } },
  });

  function startEditing() {
    editor?.commands.setContent(saved.takeaways);
    setEditing(true);
  }

  function cancel() {
    editor?.commands.setContent(saved.takeaways);
    setEditing(false);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor) return;
    const fd = new FormData(e.currentTarget);
    const takeaways = editor.isEmpty ? "" : editor.getHTML();
    fd.set("takeaways", takeaways);
    startTransition(async () => {
      await saveLibraryItem(itemId, fd);
      setSaved({
        title: String(fd.get("title") ?? "").trim() || "Untitled",
        date: String(fd.get("listened_on") ?? "") || today,
        topic: String(fd.get("topic") ?? "").trim(),
        description: String(fd.get("description") ?? "").trim(),
        takeaways,
      });
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-[18px]">
        <h1 className="text-lg font-semibold leading-snug text-ink">
          {saved.topic && (
            <>
              <span className="text-pistachio-ink underline underline-offset-4">{saved.topic}</span>
              <span className="text-muted"> &nbsp;|&nbsp; </span>
            </>
          )}
          {saved.title}
        </h1>
        <p className="mt-1 text-xs italic text-muted">{formatMedium(saved.date)}</p>
        {saved.description && <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-ink">{saved.description}</p>}

        <h2 className="mb-2 mt-6 border-t border-line pt-4 font-serif text-[28px] font-normal leading-tight text-aubergine">
          My <em className="italic text-pistachio-ink">takeaways</em>
        </h2>
        {saved.takeaways ? (
          <div className="rich min-h-[120px]" dangerouslySetInnerHTML={{ __html: saved.takeaways }} />
        ) : (
          <p className="text-sm text-muted">No takeaways yet.</p>
        )}

        <button type="button" onClick={startEditing} className={`${buttonCls} mt-5`}>
          Edit
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-[18px]">
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label="Company / Topic">
          <input name="topic" list="topic-suggestions" defaultValue={saved.topic} placeholder="e.g. e.l.f., Sunscreen" className={inputCls} />
          <datalist id="topic-suggestions">
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Title">
          <input name="title" required defaultValue={saved.title} className={inputCls} />
        </Field>
        <Field label="Date listened / read">
          <input name="listened_on" type="date" defaultValue={saved.date} className={inputCls} />
        </Field>
        <Field label="Description">
          <textarea name="description" rows={3} defaultValue={saved.description} className={inputCls} />
        </Field>

        <div>
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">My takeaways</span>
          <div className="overflow-hidden rounded-xl border border-line bg-bg">
            {editor && <RichToolbar editor={editor} />}
            <EditorContent editor={editor} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button disabled={pending || !editor} className={buttonCls}>
            {pending ? "Saving..." : "Save"}
          </button>
          <button type="button" onClick={cancel} disabled={pending} className="text-xs text-muted underline hover:text-ink">
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
