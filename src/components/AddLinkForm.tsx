"use client";

import { useActionState } from "react";
import { addLibraryItem } from "@/app/(app)/library/actions";
import { buttonCls, inputCls } from "@/components/ui";

export default function AddLinkForm() {
  const [state, action, pending] = useActionState(addLibraryItem, undefined);
  return (
    <form action={action} className="mb-6">
      <div className="flex gap-2">
        <input
          name="url"
          required
          placeholder="Paste a YouTube, Spotify or article link..."
          className={inputCls}
          disabled={pending}
        />
        <button disabled={pending} className={`${buttonCls} whitespace-nowrap`}>
          {pending ? "Adding..." : "Add"}
        </button>
      </div>
      {state?.error && <p className="mt-2 text-sm text-drop">{state.error}</p>}
    </form>
  );
}
