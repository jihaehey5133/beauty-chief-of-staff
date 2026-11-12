import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import NoteEditor from "@/components/NoteEditor";
import NotebookLayout from "@/components/NotebookLayout";
import ConfirmSubmit from "@/components/ConfirmSubmit";
import { buttonCls, inputCls, ghostButtonCls } from "@/components/ui";
import { getNotebook, getPage, displayName } from "@/lib/notes";
import { sanitizeRich } from "@/lib/sanitize";
import { timeAgo, nowMs } from "@/lib/dates";
import { createSection, renameSection, deleteSection, createPage, deletePage } from "./actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = { s?: string; p?: string; edit?: string };

// The notebook: sections down the left (like OneNote tabs), the pages of the open section next to them,
// and the open page on the right.
async function Notebook({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const sp = await searchParams;
  const { sections, pages, missing } = await getNotebook();
  const now = nowMs();

  if (missing) {
    return (
      <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">
        The notebook tables are not in your database yet. In Supabase, open the SQL Editor and run the &quot;Round 2&quot; SQL at the bottom of <code>supabase/schema.sql</code>, then refresh this page.
      </p>
    );
  }

  if (sections.length === 0) {
    return (
      <>
        <p className="mb-4 max-w-[520px] text-sm text-muted">Your notebook is empty. Start with a section (like a tab in OneNote), then add pages inside it.</p>
        <form action={createSection} className="flex max-w-sm gap-2">
          <input name="name" required placeholder="Name your first section..." className={inputCls} />
          <button className={`${buttonCls} whitespace-nowrap`}>Add section</button>
        </form>
      </>
    );
  }

  const section = sections.find((s) => s.id === sp.s) ?? sections[0];
  const sectionPages = pages.filter((p) => p.section_id === section.id);
  const openId = sp.p && UUID.test(sp.p) && sectionPages.some((p) => p.id === sp.p) ? sp.p : sectionPages[0]?.id;
  const page = openId ? await getPage(openId) : null;
  const link = (s: string, p?: string) => `/notes?s=${s}${p ? `&p=${p}` : ""}`;

  return (
    <NotebookLayout
      sectionsPane={
      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Sections</div>
        <nav className="space-y-1">
          {sections.map((s) => {
            const count = pages.filter((p) => p.section_id === s.id).length;
            const active = s.id === section.id;
            return (
              <Link
                key={s.id}
                href={link(s.id)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-aubergine text-surface" : "text-ink hover:bg-surface"}`}
              >
                <span className="min-w-0 truncate">{s.name}</span>
                <span className={`ml-2 text-xs ${active ? "text-surface/70" : "text-muted"}`}>{count}</span>
              </Link>
            );
          })}
        </nav>

        <details className="mt-3 rounded-xl border border-line bg-surface p-3">
          <summary className="cursor-pointer text-xs font-semibold text-aubergine">+ Add a section</summary>
          <form action={createSection} className="mt-2 flex gap-2">
            <input name="name" required placeholder="Section name" className={inputCls} />
            <button className={buttonCls}>Add</button>
          </form>
        </details>

        <details className="mt-2 rounded-xl border border-line bg-surface p-3">
          <summary className="cursor-pointer text-xs font-semibold text-muted">Rename or delete &ldquo;{section.name}&rdquo;</summary>
          <form action={renameSection.bind(null, section.id)} className="mt-2 flex gap-2">
            <input name="name" required defaultValue={section.name} className={inputCls} />
            <button className={buttonCls}>Rename</button>
          </form>
          <form action={deleteSection.bind(null, section.id)} className="mt-3">
            <ConfirmSubmit
              message={`Delete the section "${section.name}" and ALL ${sectionPages.length} page${sectionPages.length === 1 ? "" : "s"} in it? This cannot be undone.`}
              className={`${ghostButtonCls} hover:text-drop`}
            >
              Delete this section and its pages
            </ConfirmSubmit>
          </form>
        </details>
      </div>
      }
      pagesPane={
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Pages</div>
          <form action={createPage.bind(null, section.id)}>
            <button className="text-xs font-semibold text-aubergine underline">+ New page</button>
          </form>
        </div>
        {sectionPages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">No pages in this section yet. Click + New page.</p>
        ) : (
          <div className="space-y-1.5">
            {sectionPages.map((p) => {
              const active = p.id === openId;
              return (
                <Link
                  key={p.id}
                  href={link(section.id, p.id)}
                  className={`block rounded-xl border px-3 py-2.5 ${active ? "border-aubergine bg-surface" : "border-line bg-surface hover:border-muted"}`}
                >
                  <div className="text-sm font-semibold leading-snug text-ink">{p.title}</div>
                  <div className="mt-0.5 text-[11px] italic text-muted">
                    {displayName(p.updated_by)} · {timeAgo(p.updated_at, now)}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
      }
    >
      <div className="min-w-0">
        {page ? (
          <>
            <div className="mb-3 flex justify-end">
              <form action={deletePage.bind(null, page.id, page.section_id)}>
                <ConfirmSubmit message={`Delete the page "${page.title}"? This cannot be undone.`} className={`${ghostButtonCls} hover:text-drop`}>
                  Delete this page
                </ConfirmSubmit>
              </form>
            </div>
            <NoteEditor
              key={page.id}
              pageId={page.id}
              sections={sections.map((s) => ({ id: s.id, name: s.name }))}
              lastEdit={{ by: page.updated_by, at: page.updated_at }}
              startEditing={sp.edit === "1"}
              initial={{ title: page.title, body: page.body ? sanitizeRich(page.body) : "", sectionId: page.section_id ?? section.id }}
            />
          </>
        ) : (
          <p className="rounded-2xl border border-dashed border-line p-8 text-sm text-muted">Pick a page, or click + New page to start writing.</p>
        )}
      </div>
    </NotebookLayout>
  );
}

export default function NotesPage(props: PageProps<"/notes">) {
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader eyebrow="Research" title="Notes" />
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <Notebook searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
