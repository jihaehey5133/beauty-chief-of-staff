import { Suspense } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import AddLinkForm from "@/components/AddLinkForm";
import KindBadge from "@/components/KindBadge";
import { getLibraryItems } from "@/lib/library";
import { connection } from "next/server";
import { formatMedium } from "@/lib/dates";

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        active ? "border-aubergine bg-aubergine text-surface" : "border-line bg-surface text-ink hover:border-muted"
      }`}
    >
      {children}
    </Link>
  );
}

async function LibraryTable({ searchParams }: { searchParams: Promise<{ topic?: string | string[] }> }) {
  await connection(); // read per request (uses your login), never prerendered
  const sp = await searchParams;
  const topic = Array.isArray(sp.topic) ? sp.topic[0] : sp.topic;
  const all = await getLibraryItems();
  const topics = [...new Set(all.map((i) => i.topic).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b));
  const items = topic ? all.filter((i) => i.topic === topic) : all;

  if (all.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">
        Nothing here yet. Paste a link above to save your first video, podcast or article.
      </p>
    );
  }

  return (
    <>
      {topics.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Chip href="/library" active={!topic}>
            All
          </Chip>
          {topics.map((t) => (
            <Chip key={t} href={`/library?topic=${encodeURIComponent(t)}`} active={topic === t}>
              {t}
            </Chip>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Company / Topic</th>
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
                <td className="px-4 py-3 align-top font-semibold text-pistachio-ink">{i.topic}</td>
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
    </>
  );
}

export default function LibraryPage(props: PageProps<"/library">) {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader eyebrow="Reference" title="Library" />
      <AddLinkForm />
      <Suspense fallback={<PanelSkeleton />}>
        <LibraryTable searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
