"use client";

import { useActionState } from "react";
import { importStarterData, type ImportResult } from "@/app/(app)/companies/import-actions";
import { buttonCls } from "@/components/ui";

export default function ImportStarter() {
  const [state, action, pending] = useActionState<ImportResult | undefined, FormData>(() => importStarterData(), undefined);
  return (
    <form action={action} className="mt-6 rounded-2xl border border-dashed border-line p-4">
      <div className="text-sm font-semibold text-aubergine">Starter data</div>
      <p className="mb-3 mt-1 text-sm text-muted">
        Loads 35 companies from your Word docs: L&apos;Oréal, Estée Lauder, Shiseido, Kenvue, Amorepacific and 30 indie and prestige skincare brands, with key people and full primers. Companies you already have are skipped.
      </p>
      <button disabled={pending} className={buttonCls}>
        {pending ? "Importing... (this can take a few seconds)" : "Import starter data"}
      </button>
      {state?.ok && <p className="mt-3 text-sm text-pistachio-ink">{state.ok}</p>}
      {state?.error && <p className="mt-3 text-sm text-drop">{state.error}</p>}
    </form>
  );
}
