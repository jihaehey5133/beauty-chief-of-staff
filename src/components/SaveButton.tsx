"use client";

import { useActionState } from "react";
import { toggleSaved } from "@/app/(app)/news/actions";

type Input = { title: string; url: string; source: string; publishedAt: string | null; summary: string };

// Save / Saved button for a headline. If saving fails, the reason shows right under the button.
export default function SaveButton({ input, saved }: { input: Input; saved: boolean }) {
  const [state, action, pending] = useActionState<{ error?: string }, FormData>(() => toggleSaved(input, saved), {});
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      {saved ? (
        <button disabled={pending} className="whitespace-nowrap rounded-lg border border-pistachio bg-todo-bg px-3 py-1.5 text-xs font-semibold text-pistachio-ink" title="Click to remove from saved">
          Saved ✓
        </button>
      ) : (
        <button disabled={pending} className="whitespace-nowrap rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-aubergine">
          {pending ? "Saving..." : "Save"}
        </button>
      )}
      {state.error && <span className="max-w-[200px] text-right text-[11px] text-drop">Couldn&apos;t save: {state.error}</span>}
    </form>
  );
}
