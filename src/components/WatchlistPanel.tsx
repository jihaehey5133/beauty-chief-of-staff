import { addWatch, toggleWatch, deleteWatch, promoteWatch } from "@/app/(app)/companies/watch-actions";
import { getWatchlist } from "@/lib/watchlist";
import { connection } from "next/server";

// Small running list of brands to look into, like the to-do list but for companies.
export default async function WatchlistPanel() {
  await connection(); // read per request (uses your login), never prerendered
  const { items, missing } = await getWatchlist();
  const doneCount = items.filter((i) => i.done).length;

  return (
    <section className="rounded-2xl border border-line bg-surface p-[18px]">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-[28px] font-normal leading-tight text-aubergine">
          Watch<em className="italic text-pistachio-ink">list</em>
        </h2>
        {!missing && (
          <span className="text-xs text-muted">
            {doneCount} of {items.length} looked into
          </span>
        )}
      </div>
      <p className="mb-3 text-xs text-muted">Brands I&apos;ve heard about and want to look into.</p>

      {missing ? (
        <p className="rounded-lg border border-dashed border-line p-3 text-sm text-muted">
          The watchlist table isn&apos;t in your database yet. Run the &quot;Company primers + watchlist&quot; SQL from <code>supabase/schema.sql</code> in Supabase, then refresh.
        </p>
      ) : (
        <>
          <ul>
            {items.map((i) => (
              <li key={i.id} className="group flex items-start gap-2.5 rounded-lg px-1.5 py-2">
                <form action={toggleWatch.bind(null, i.id, !i.done)}>
                  <button
                    aria-label={i.done ? "Mark as not looked into" : "Mark as looked into"}
                    className={`mt-px grid h-5 w-5 place-items-center rounded-md border-[1.5px] text-xs leading-none ${
                      i.done ? "border-pistachio bg-pistachio text-surface" : "border-muted text-transparent hover:border-aubergine"
                    }`}
                  >
                    ✓
                  </button>
                </form>
                <span className={`min-w-0 flex-1 break-words text-sm ${i.done ? "text-muted line-through" : ""}`}>{i.name}</span>
                <form action={promoteWatch.bind(null, i.id, i.name)}>
                  <button title="Add to Companies" className="whitespace-nowrap text-xs text-muted underline hover:text-aubergine">
                    + Company
                  </button>
                </form>
                <form action={deleteWatch.bind(null, i.id)}>
                  <button aria-label="Delete" className="px-1 text-base leading-none text-muted opacity-0 hover:text-drop focus:opacity-100 group-hover:opacity-100 max-md:opacity-100">
                    ×
                  </button>
                </form>
              </li>
            ))}
          </ul>

          <form action={addWatch} className="mt-3 flex gap-2">
            <input
              name="name"
              required
              placeholder="Add a brand to watch..."
              className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2.5 py-2 text-sm text-ink placeholder:text-muted"
            />
            <button className="rounded-lg bg-aubergine px-3.5 py-2 text-[13px] font-semibold text-surface">Add</button>
          </form>
        </>
      )}
    </section>
  );
}
