import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import LinkEmbed from "@/components/LinkEmbed";
import KindBadge from "@/components/KindBadge";
import DetailsCard from "@/components/DetailsCard";
import TakeawaysEditor from "@/components/TakeawaysEditor";
import { Panel, ghostButtonCls } from "@/components/ui";
import { getLibraryItem, getLibraryItems, getTopicSuggestions } from "@/lib/library";
import { normalizeUrl } from "@/lib/embeds";
import { storedToHtml } from "@/lib/sanitize";
import { todayStr } from "@/lib/dates";
import { deleteLibraryItem } from "../actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ItemContent({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // "today" is used as the default date, so render per request
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const item = await getLibraryItem(id);
  if (!item) notFound();
  const suggestions = await getTopicSuggestions(await getLibraryItems());
  const today = todayStr();

  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="mb-5 flex items-center justify-between gap-3">
        <Link href="/library" className="text-xs text-muted underline">
          ← Library
        </Link>
        <KindBadge kind={item.kind} />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[5fr_7fr]">
        {/* Left: the link itself */}
        <div className="space-y-4">
          <LinkEmbed item={item} />
          <div className="flex items-center justify-between">
            <a
              href={normalizeUrl(item.url) ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted underline hover:text-ink"
            >
              Open original ↗
            </a>
            <form action={deleteLibraryItem.bind(null, item.id)}>
              <button className={`${ghostButtonCls} hover:text-drop`}>Delete this item</button>
            </form>
          </div>
        </div>

        {/* Right: details summary directly above the big notes area */}
        <div className="space-y-4">
          <DetailsCard
            itemId={item.id}
            today={today}
            suggestions={suggestions}
            initial={{
              title: item.title,
              date: item.listened_on ?? today,
              topic: item.topic ?? "",
              description: item.description ?? "",
            }}
          />
          <Panel title={<>My <em className="italic text-pistachio-ink">takeaways</em></>}>
            <TakeawaysEditor itemId={item.id} html={storedToHtml(item.takeaways)} />
          </Panel>
        </div>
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
