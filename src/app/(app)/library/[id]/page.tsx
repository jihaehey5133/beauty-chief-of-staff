import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import LinkEmbed from "@/components/LinkEmbed";
import KindBadge from "@/components/KindBadge";
import SubmitButton from "@/components/SubmitButton";
import { Field, Panel, inputCls, ghostButtonCls } from "@/components/ui";
import { getLibraryItem } from "@/lib/library";
import { normalizeUrl } from "@/lib/embeds";
import { updateLibraryItem, deleteLibraryItem } from "../actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ItemContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const item = await getLibraryItem(id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-[1180px]">
      <Link href="/library" className="mb-4 inline-block text-xs text-muted underline">
        ← Library
      </Link>
      <PageHeader
        eyebrow="Library"
        title={<span className="text-[clamp(26px,4vw,40px)] leading-tight">{item.title}</span>}
        meta={<KindBadge kind={item.kind} />}
      />

      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <LinkEmbed item={item} />
          <a
            href={normalizeUrl(item.url) ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs text-muted underline hover:text-ink"
          >
            Open original ↗
          </a>
        </div>

        <Panel title="My notes">
          <form action={updateLibraryItem.bind(null, item.id)} className="space-y-3">
            <Field label="Title">
              <input name="title" required defaultValue={item.title} className={inputCls} />
            </Field>
            <Field label="Date listened / read">
              <input name="listened_on" type="date" defaultValue={item.listened_on ?? ""} className={inputCls} />
            </Field>
            <Field label="Description">
              <textarea name="description" rows={3} defaultValue={item.description ?? ""} className={inputCls} />
            </Field>
            <Field label="My takeaways">
              <textarea name="takeaways" rows={8} defaultValue={item.takeaways ?? ""} placeholder="What stuck with you?" className={inputCls} />
            </Field>
            <SubmitButton>Save</SubmitButton>
          </form>
          <form action={deleteLibraryItem.bind(null, item.id)} className="mt-4 border-t border-line pt-3">
            <button className={`${ghostButtonCls} hover:text-drop`}>Delete this item</button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

export default function LibraryItemPage(props: PageProps<"/library/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
      <ItemContent params={props.params} />
    </Suspense>
  );
}
