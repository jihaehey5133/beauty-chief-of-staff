"use client";

import { useActionState, useEffect, useRef } from "react";
import { importAestheticsPack, type ImportResult } from "@/app/(app)/companies/import-actions";
import { buttonCls } from "@/components/ui";

const KEY = "aesthetics-pack-auto-tried-v2";

// Shown only while some aesthetics companies are missing. Tries once on its own the first time you
// visit (this browser); if that fails the button stays so you can retry and see the message.
export default function ImportAesthetics({ missing }: { missing: number }) {
  const [state, action, pending] = useActionState<ImportResult | undefined, FormData>(() => importAestheticsPack(), undefined);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
      localStorage.setItem(KEY, "1");
    } catch {
      return;
    }
    form.current?.requestSubmit();
  }, []);

  return (
    <form ref={form} action={action} className="mt-6 rounded-2xl border border-dashed border-line p-4">
      <div className="text-sm font-semibold text-aubergine">Aesthetics &amp; med spa companies</div>
      <p className="mb-3 mt-1 text-sm text-muted">
        {missing} companies are not on your list yet: Galderma, Allergan Aesthetics, InMode, Hydrafacial, LaserAway, SkinSpirit, Ideal Image, Hand & Stone, ZO Skin Health, Obagi and more, each with a primer and key people.
      </p>
      <button disabled={pending} className={buttonCls}>
        {pending ? "Adding... (this can take a few seconds)" : "Add aesthetics companies"}
      </button>
      {state?.ok && <p className="mt-3 text-sm text-pistachio-ink">{state.ok}</p>}
      {state?.error && <p className="mt-3 text-sm text-drop">{state.error}</p>}
    </form>
  );
}
