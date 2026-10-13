import { Suspense } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import AddLinkForm from "@/components/AddLinkForm";
import KindBadge from "@/components/KindBadge";
import { getLibraryItems } from "@/lib/library";
import { formatMedium } from "@/lib/dates";

async function LibraryTable() {
  const items = await getLibraryItems();

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">
        Nothing here yet. Paste a link above to save your first video, podcast or article.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
            <th className="px-4 py-3 font-semibold">Type</th>
            <th className="px-4 py-3 font-semibold">Title</th>
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Description</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} className="border-b border-line last:border-0 hover:bg-bg">
              <td className="px-4 py-3 align-top">
                <KindBadge kind={i.kind} />
              </td>
              <td className="max-w-xs px-4 py-3 align-top">
                <Link href={`/library/${i.id}`} className="font-medium text-ink hover:text-aubergine hover:underline">
                  {i.title}
                </Link>
              </td>
              <td className="whitespace-nowrap px-4 py-3 align-top text-muted">
                {i.listened_on ? formatMedium(i.listened_on) : "—"}
              </td>
              <td className="px-4 py-3 align-top text-muted">
                <span className="line-clamp-2">{i.description}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader eyebrow="Reference" title="Library" />
      <AddLinkForm />
      <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
        <LibraryTable />
      </Suspense>
    </div>
  );
}
