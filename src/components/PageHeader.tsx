export default function PageHeader({
  eyebrow,
  title,
  meta,
}: {
  eyebrow: string;
  title: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{eyebrow}</div>
        <h1 className="mt-1.5 font-serif text-[clamp(34px,5vw,52px)] font-normal leading-none text-aubergine">{title}</h1>
      </div>
      {meta && <div className="text-right text-[13px] text-muted">{meta}</div>}
    </header>
  );
}
