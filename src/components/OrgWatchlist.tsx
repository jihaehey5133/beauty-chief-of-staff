import Link from "next/link";
import NewsCard from "@/components/NewsCard";
import LoadMoreOnScroll from "@/components/LoadMoreOnScroll";
import { getWatchlistNews, searchNews } from "@/lib/news";
import { tagItems, type TaggedItem } from "@/lib/news-match";
import { getCompanyRefs } from "@/lib/articles";
import { ORGS, ORG_CATEGORIES, orgById, orgQuery, type Org, type OrgCategory } from "@/lib/org-watchlist";
import { timeAgo } from "@/lib/dates";

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 } as const;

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

function link(p: { org?: string; cat?: string }) {
  const sp = new URLSearchParams({ view: "watch" });
  if (p.org) sp.set("org", p.org);
  if (p.cat) sp.set("cat", p.cat);
  return `/news?${sp.toString()}`;
}

// How a story got here: named in the headline, or only mentioned in the summary.
function itemsForOrg(items: TaggedItem[], org: Org): TaggedItem[] {
  return items.filter((i) => i.orgs.some((o) => o.id === org.id));
}

// ---------- one organization: the call-prep page ----------

async function OneOrg({ org, pool, savedUrls, now }: { org: Org; pool: TaggedItem[]; savedUrls: Set<string>; now: number }) {
  // The batched searches give breadth; a search for this one organization gives depth.
  const [deep, companies] = await Promise.all([searchNews(orgQuery(org)), getCompanyRefs()]);
  const deepTagged = tagItems(deep.items, companies);

  const seen = new Set<string>();
  const items = [...itemsForOrg(pool, org), ...deepTagged.filter((i) => i.orgs.some((o) => o.id === org.id))]
    .filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true)))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));

  // If this organization is also a company in the CRM, link to its page.
  const crm = companies.find((c) => c.name.toLowerCase() === org.name.toLowerCase());

  return (
    <div className="max-w-[900px]">
      <Link href={link({ cat: org.category })} className="mb-4 inline-block text-xs text-muted underline">
        ← All of {org.category.toLowerCase()}
      </Link>

      <div className="mb-5 rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-[30px] leading-tight text-aubergine">{org.name}</h2>
          <span className="text-xs text-muted">
            {org.category} · {org.priority} priority
          </span>
        </div>
        {org.parent && (
          <p className="mt-1 text-sm text-muted">
            Owned by <strong className="font-semibold text-ink">{org.parent}</strong>
          </p>
        )}
        <p className="mt-3 text-[15px] leading-relaxed text-ink">{org.why}</p>
        {crm && (
          <Link href={`/companies/${crm.id}`} className="mt-3 inline-block text-xs font-semibold text-pistachio-ink underline">
            Open the company page →
          </Link>
        )}
      </div>

      <div className="mb-3 text-xs text-muted">
        {items.length === 0
          ? "No headlines found in the last 30 days."
          : `${items.length} recent headline${items.length === 1 ? "" : "s"}, newest first.`}
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">
          Nothing in the news lately. That is normal for a private clinic group or a small brand: it does not mean nothing is
          happening, only that the free news sources have not written about them.
        </p>
      ) : (
        <LoadMoreOnScroll step={20}>
          {items.map((item) => (
            <NewsCard key={item.url} item={item} saved={savedUrls.has(item.url)} now={now} />
          ))}
        </LoadMoreOnScroll>
      )}
    </div>
  );
}

// ---------- the directory of organizations ----------

function OrgRow({ org, items, now }: { org: Org; items: TaggedItem[]; now: number }) {
  const latest = items[0];
  return (
    <Link href={link({ org: org.id })} className="block rounded-xl border border-line bg-surface p-4 hover:border-muted">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-semibold text-ink">{org.name}</span>
        <span className="text-xs text-muted">
          {org.parent ? `${org.parent} · ` : ""}
          {items.length > 0 ? `${items.length} recent` : "no recent news"}
        </span>
      </div>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{org.why}</p>
      {latest && (
        <p className="mt-2 line-clamp-1 text-xs text-pistachio-ink">
          Latest: {latest.title}
          {latest.publishedAt ? ` · ${timeAgo(latest.publishedAt, now)}` : ""}
        </p>
      )}
    </Link>
  );
}

export default async function OrgWatchlist({
  orgId,
  category,
  savedUrls,
  now,
}: {
  orgId?: string;
  category?: string;
  savedUrls: Set<string>;
  now: number;
}) {
  const [result, companies] = await Promise.all([getWatchlistNews(), getCompanyRefs()]);
  const pool = tagItems(result.items, companies);

  const org = orgId ? orgById(orgId) : undefined;
  if (org) return <OneOrg org={org} pool={pool} savedUrls={savedUrls} now={now} />;

  const cat = (ORG_CATEGORIES as readonly string[]).includes(category ?? "") ? (category as OrgCategory) : undefined;
  const shown = (cat ? ORGS.filter((o) => o.category === cat) : ORGS)
    .slice()
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.name.localeCompare(b.name));

  const withNews = shown.filter((o) => itemsForOrg(pool, o).length > 0).length;

  return (
    <div className="max-w-[1000px]">
      <p className="mb-4 max-w-[680px] text-sm text-muted">
        Everyone on the Sobaek outreach tracker and in the competitor landscape. Click an organization before a call to see what
        has been written about them lately, with the reason they are on the list.
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip href={link({})} active={!cat}>
          All ({ORGS.length})
        </Chip>
        {ORG_CATEGORIES.map((c) => (
          <Chip key={c} href={link({ cat: c })} active={cat === c}>
            {c} ({ORGS.filter((o) => o.category === c).length})
          </Chip>
        ))}
      </div>

      <div className="mb-4 text-xs text-muted">
        {withNews} of {shown.length} have headlines in the last 60 days.
        {result.failed.length > 0 && <> Couldn&apos;t reach: {result.failed.length} search(es).</>}
      </div>

      <div className="grid gap-2.5 md:grid-cols-2">
        {shown.map((o) => (
          <OrgRow key={o.id} org={o} items={itemsForOrg(pool, o)} now={now} />
        ))}
      </div>
    </div>
  );
}
