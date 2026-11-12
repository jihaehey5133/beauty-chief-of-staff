"use client";

import { useEffect, useState } from "react";

const KEY = "notebook-layout-v1";

// The notebook frame: sections | pages | the open page. Like Outlook, the first two can be collapsed to a thin strip
// to give the page more room, and "Full page" takes the notebook over the whole window (Esc to leave).
// The three panes are made on the server and handed in; this component only decides what is shown.
export default function NotebookLayout({
  sectionsPane,
  pagesPane,
  children,
}: {
  sectionsPane: React.ReactNode;
  pagesPane: React.ReactNode;
  children: React.ReactNode;
}) {
  const [showSections, setShowSections] = useState(true);
  const [showPages, setShowPages] = useState(true);
  const [full, setFull] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // remember the two collapse choices on this computer. Browser storage can only be read after the page has loaded
  // (the server does not have it), so setting state here is intended.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { s?: boolean; p?: boolean } | null;
      if (saved) {
        setShowSections(saved.s !== false);
        setShowPages(saved.p !== false);
      }
    } catch {
      // ignore: defaults are fine
    }
    setLoaded(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ s: showSections, p: showPages }));
    } catch {
      // ignore
    }
  }, [showSections, showPages, loaded]);

  useEffect(() => {
    if (!full) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the notebook scrolls on its own while it fills the window
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = prev;
    };
  }, [full]);

  const base = "rounded-lg border px-2.5 py-1 text-xs font-medium";
  const btn = (active: boolean) => `${base} ${active ? "border-aubergine bg-aubergine text-surface" : "border-line bg-surface text-ink hover:border-muted"}`;

  const strip = (label: string, open: () => void) => (
    <button
      type="button"
      onClick={open}
      title={`Show ${label.toLowerCase()}`}
      className="flex h-full min-h-[200px] w-9 flex-col items-center gap-3 rounded-xl border border-line bg-surface py-3 text-xs text-muted hover:border-muted hover:text-ink"
    >
      <span aria-hidden>»</span>
      <span className="[writing-mode:vertical-rl]">{label}</span>
    </button>
  );

  const columns = `${showSections ? "210px" : "36px"} ${showPages ? "250px" : "36px"} minmax(0,1fr)`;

  return (
    <div className={full ? "fixed inset-0 z-40 overflow-auto bg-bg p-4 md:p-6" : ""}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setShowSections((v) => !v)} className={btn(showSections)} title="Show or hide the sections list">
          Sections
        </button>
        <button type="button" onClick={() => setShowPages((v) => !v)} className={btn(showPages)} title="Show or hide the pages list">
          Pages
        </button>
        <button
          type="button"
          onClick={() => {
            if (!full) {
              setShowSections(false);
              setShowPages(false);
            } else {
              setShowSections(true);
              setShowPages(true);
            }
            setFull((v) => !v);
          }}
          className={`${btn(full)} ml-auto`}
          title="Fill the whole window with the page (Esc to leave)"
        >
          {full ? "Exit full page (Esc)" : "Full page"}
        </button>
      </div>

      <div className="grid items-start gap-5 max-lg:!grid-cols-1" style={{ gridTemplateColumns: columns }}>
        {showSections ? <div>{sectionsPane}</div> : strip("Sections", () => setShowSections(true))}
        {showPages ? <div>{pagesPane}</div> : strip("Pages", () => setShowPages(true))}
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
