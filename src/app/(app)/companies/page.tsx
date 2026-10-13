import PageHeader from "@/components/PageHeader";

export default function Page() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader eyebrow="CRM" title="Companies" />
      <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">Coming soon: beauty brands, the people who lead them, notes and flashcards.</p>
    </div>
  );
}
