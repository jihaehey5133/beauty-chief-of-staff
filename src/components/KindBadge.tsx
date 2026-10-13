import type { Kind } from "@/lib/embeds";

const styles: Record<Kind, { label: string; cls: string }> = {
  youtube: { label: "YouTube", cls: "bg-drop-bg text-drop" },
  spotify: { label: "Spotify", cls: "bg-todo-bg text-pistachio-ink" },
  article: { label: "Article", cls: "bg-important-bg text-important" },
};

export default function KindBadge({ kind }: { kind: Kind }) {
  const s = styles[kind] ?? styles.article;
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${s.cls}`}>{s.label}</span>;
}
