// A row of big numbers with small labels, e.g. "2 due today".
export default function Stats({ items }: { items: { value: number; label: string; tone?: string }[] }) {
  return (
    <div className="mb-8 flex flex-wrap gap-x-10 gap-y-4">
      {items.map((s) => (
        <div key={s.label}>
          <div className={`font-serif text-5xl leading-none ${s.tone ?? "text-aubergine"}`}>{s.value}</div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{s.label}</div>
        </div>
      ))}
    </div>
  );
}
