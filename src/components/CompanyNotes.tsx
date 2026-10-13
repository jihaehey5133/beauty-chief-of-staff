"use client";

import { useState, useTransition } from "react";
import { addNote, updateNote, deleteNote } from "@/app/(app)/companies/actions";
import dynamic from "next/dynamic";
import { buttonCls } from "@/components/ui";

// The editor library only runs in the browser (it is only needed once you click Edit/Add).
const RichEditor = dynamic(() => import("@/components/RichEditor"), {
  ssr: false,
  loading: () => <p className="rounded-xl border border-line p-4 text-sm text-muted">Loading editor...</p>,
});

export type NoteView = { id: string; html: string; date: string };

function Editor({ initialHtml, onSave, onCancel, pending }: { initialHtml: string; onSave: (html: string) => void; onCancel: () => void; pending: boolean }) {
  const [html, setHtml] = useState(initialHtml);
  return (
    <div>
      <RichEditor initialHtml={initialHtml} onChange={setHtml} minHeight={140} label="Note" />
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={pending || !html} onClick={() => onSave(html)} className={buttonCls}>
          {pending ? "Saving..." : "Save"}
        </button>
        <button type="button" disabled={pending} onClick={onCancel} className="text-xs text-muted underline hover:text-ink">
          Cancel
        </button>
      </div>
    </div>
  );
}

// Dated, formatted notes. Add a note, edit any note, or delete it.
export default function CompanyNotes({ companyId, notes }: { companyId: string; notes: NoteView[] }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(action: () => Promise<void>) {
    startTransition(async () => {
      await action();
      setAdding(false);
      setEditingId(null);
    });
  }

  return (
    <div>
      {adding ? (
        <div className="mb-4">
          <Editor initialHtml="" pending={pending} onCancel={() => setAdding(false)} onSave={(html) => save(() => addNote(companyId, html))} />
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={`${buttonCls} mb-4`}>
          + Add note
        </button>
      )}

      {notes.length === 0 && !adding && <p className="text-sm text-muted">No notes yet.</p>}

      <ul className="space-y-3">
        {notes.map((n) => (
          <li key={n.id} className="rounded-xl border border-line p-4">
            {editingId === n.id ? (
              <Editor
                initialHtml={n.html}
                pending={pending}
                onCancel={() => setEditingId(null)}
                onSave={(html) => save(() => updateNote(n.id, companyId, html))}
              />
            ) : (
              <>
                <div className="rich" dangerouslySetInnerHTML={{ __html: n.html }} />
                <div className="mt-2 flex items-center justify-between text-xs text-muted">
                  <span>{n.date}</span>
                  <span className="flex gap-3">
                    <button type="button" onClick={() => setEditingId(n.id)} className="underline hover:text-ink">
                      Edit
                    </button>
                    <form
                      action={deleteNote.bind(null, n.id, companyId)}
                      onSubmit={(e) => {
                        if (!confirm("Delete this note?")) e.preventDefault();
                      }}
                    >
                      <button className="underline hover:text-drop">Delete</button>
                    </form>
                  </span>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
