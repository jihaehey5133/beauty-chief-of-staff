import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-sm text-ink placeholder:text-muted";

export const buttonCls = "rounded-lg bg-aubergine px-3.5 py-2 text-[13px] font-semibold text-surface disabled:opacity-50";

export const ghostButtonCls = "text-xs text-muted underline hover:text-ink";

// Small uppercase label above a form input.
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</span>
      {children}
    </label>
  );
}

// Rounded white card with a serif title.
export function Panel({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-[18px]">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-[28px] font-normal leading-tight text-aubergine">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
