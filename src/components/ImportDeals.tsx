"use client";

import { useActionState } from "react";
import { importDeals, type ImportDealsResult } from "@/app/(app)/news/deal-actions";
import { buttonCls } from "@/components/ui";

export default function ImportDeals() {
  const [state, action, pending] = useActionState<ImportDealsResult | undefined, FormData>(() => importDeals(), undefined);
  return (
    <form action={action} className="mb-6 rounded-2xl border border-dashed border-line p-4">
      <div className="text-sm font-semibold text-aubergine">Load the researched deals</div>
      <p className="mb-3 mt-1 text-sm text-muted">
        Loads your Estée Lauder and L&apos;Oréal research plus the extra sector deals I researched, with announcement links and any prices and multiples I could find. Deals already in the table are left exactly as you edited them.
      </p>
      <button disabled={pending} className={buttonCls}>
        {pending ? "Loading..." : "Load deals"}
      </button>
      {state?.ok && <p className="mt-3 text-sm text-pistachio-ink">{state.ok}</p>}
      {state?.error && <p className="mt-3 text-sm text-drop">{state.error}</p>}
    </form>
  );
}
