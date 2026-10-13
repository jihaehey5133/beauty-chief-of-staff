"use client";

import { useState, type ReactNode } from "react";

// Simple tab switcher. All panels stay mounted (just hidden) so nothing you typed is lost.
export default function Tabs({ tabs, panels }: { tabs: { id: string; label: string }[]; panels: Record<string, ReactNode> }) {
  const [active, setActive] = useState(tabs[0].id);
  return (
    <div>
      <div role="tablist" className="mb-5 flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              active === t.id ? "border-aubergine text-aubergine" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" hidden={active !== t.id}>
          {panels[t.id]}
        </div>
      ))}
    </div>
  );
}
