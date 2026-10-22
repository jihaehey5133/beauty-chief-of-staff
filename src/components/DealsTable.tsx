import Link from "next/link";
import DealEditor from "@/components/DealEditor";
import { addDealFromNews } from "@/app/(app)/news/deal-actions";
import { fmtDealDate, fmtMoney, multipleOf, type Deal, type SortKey } from "@/lib/deals";
import type { DealCandidate } from "@/lib/deal-news";
import { formatMedium } from "@/lib/dates";

type Props = {
  deals: Deal[]; // already filtered and sorted
  candidates: DealCandidate[];
  acquirors: string[];
  sort: SortKey;
  dir: "asc" | "desc";
  hrefFor: (change: { sort: SortKey; dir: "asc" | "desc" }) => string;
};

function Th({ label, k, props, className = "" }: { label: string; k?: SortKey; props: Props; className?: string }) {
  if (!k) return <th className={`px-3 py-3 font-semibold ${className}`}>{label}</th>;
  const active = props.sort === k;
  const next = active && props.dir === "desc" ? "asc" : "desc";
  return (
    <th className={`px-3 py-3 font-semibold ${className}`}>
      <Link href={props.hrefFor({ sort: k, dir: k === "target" || k === "acquiror" ? (active && props.dir === "asc" ? "desc" : "asc") : next })} className={`inline-flex items-center gap-1 hover:text-ink ${active ? "text-aubergine" : ""}`}>
        {label}
        <span aria-hidden="true">{active ? (props.dir === "desc" ? "↓" : "↑") : ""}</span>
      </Link>
    </th>
  );
}

function Basis({ type }: { type: Deal["metric_type"] }) {
  return type ? <span className="ml-1 text-[11px] text-muted">{type === "Revenue" ? "rev" : "EBITDA"}</span> : null;
}

export default function DealsTable(props: Props) {
  const { deals, candidates, acquirors } = props;

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[1300px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
            <Th label="Acq. date" k="date" props={props} className="w-[88px]" />
            <Th label="Target" k="target" props={props} className="w-[150px]" />
            <Th label="Acquiror" k="acquiror" props={props} className="w-[120px]" />
            <Th label="Description of target" props={props} className="w-[200px]" />
            <Th label="Rationale for acquisition" props={props} className="w-[260px]" />
            <Th label="Acq. price" k="price" props={props} className="w-[80px]" />
            <Th label="Target EBITDA / rev." props={props} className="w-[100px]" />
            <Th label="Multiple" k="multiple" props={props} className="w-[80px]" />
            <Th label="Announcement" props={props} className="w-[120px]" />
            <th className="w-[50px] px-3 py-3" />
          </tr>
        </thead>
        <tbody>
          {/* Spotted in today's news: guesses from headlines, not yet in your table */}
          {candidates.map((c) => (
            <tr key={c.sourceUrl} className="border-b border-line bg-bg/70 align-top">
              <td className="whitespace-nowrap px-3 py-3 text-muted">{formatMedium(c.announcedOn)}</td>
              <td className="px-3 py-3">
                <div className="font-semibold">{c.target}</div>
                <span className="mt-1 inline-block rounded-full border border-lavender px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-muted">New · unconfirmed</span>
              </td>
              <td className="px-3 py-3">{c.acquiror}</td>
              <td className="px-3 py-3 text-xs italic text-muted" colSpan={2}>
                From the headline: {c.headline}
              </td>
              <td className="px-3 py-3">{fmtMoney(c.priceUsdM)}</td>
              <td className="px-3 py-3 text-muted">—</td>
              <td className="px-3 py-3 text-muted">—</td>
              <td className="px-3 py-3">
                <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-aubergine">
                  {c.sourceName} ↗
                </a>
              </td>
              <td className="px-3 py-3">
                <form action={addDealFromNews.bind(null, { acquiror: c.acquiror, target: c.target, announcedOn: c.announcedOn, priceUsdM: c.priceUsdM, sourceUrl: c.sourceUrl, sourceName: c.sourceName })}>
                  <button className="whitespace-nowrap text-xs font-semibold text-pistachio-ink underline hover:text-aubergine">Add to table</button>
                </form>
              </td>
            </tr>
          ))}

          {deals.map((d) => {
            const multiple = multipleOf(d);
            return (
              <tr key={d.id} className="border-b border-line align-top last:border-0 hover:bg-bg">
                <td className="whitespace-nowrap px-3 py-3 text-muted">{fmtDealDate(d.announced_on, d.date_precision)}</td>
                <td className="px-3 py-3">
                  <div className="font-semibold text-ink">{d.target}</div>
                  <div className="text-xs text-muted">{[d.stake, d.status].filter(Boolean).join(" · ")}</div>
                </td>
                <td className="px-3 py-3">{d.acquiror}</td>
                <td className="px-3 py-3 text-muted">{d.target_description}</td>
                <td className="px-3 py-3 text-muted">
                  {d.rationale}
                  {d.outcome && (
                    <p className="mt-1.5 text-xs">
                      <span className="font-semibold uppercase tracking-[0.06em]">How it went </span>
                      {d.outcome}
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-3" title={d.price_note ?? undefined}>
                  {fmtMoney(d.price_usd_m)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-muted" title={d.metric_note ?? undefined}>
                  {d.metric_usd_m !== null ? (
                    <>
                      {fmtMoney(d.metric_usd_m)}
                      <Basis type={d.metric_type} />
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-medium">
                  {multiple !== null ? (
                    <>
                      {multiple.toFixed(1)}x
                      <Basis type={d.metric_type} />
                    </>
                  ) : (
                    <span className="font-normal text-muted">—</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  {d.source_url ? (
                    <a href={d.source_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-aubergine">
                      {d.source_name ?? "Source"} ↗
                    </a>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <DealEditor deal={d} acquirors={acquirors} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
