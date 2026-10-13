import PageHeader from "@/components/PageHeader";

export default function Page() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader eyebrow="Industry" title="News" />
      <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">Coming soon: daily beauty industry news, M&amp;A and public company updates.</p>
    </div>
  );
}
