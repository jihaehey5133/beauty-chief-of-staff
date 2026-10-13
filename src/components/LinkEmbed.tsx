import { detectEmbed, normalizeUrl } from "@/lib/embeds";
import type { LibraryItem } from "@/lib/library";

// Shows a link the way Notion does: a playable embed for YouTube/Spotify,
// or a preview card (picture, title, description) for articles.
export default function LinkEmbed({ item }: { item: LibraryItem }) {
  const embed = detectEmbed(item.url);

  if (embed.kind === "youtube" && embed.embedUrl) {
    return (
      <div className="aspect-video overflow-hidden rounded-xl border border-line bg-black">
        <iframe
          src={embed.embedUrl}
          title={item.title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  if (embed.kind === "spotify" && embed.embedUrl) {
    return (
      <iframe
        src={embed.embedUrl}
        title={item.title}
        height={embed.height ?? 232}
        className="w-full rounded-xl"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
      />
    );
  }

  const href = normalizeUrl(item.url) ?? "#";
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex overflow-hidden rounded-xl border border-line bg-surface hover:border-muted max-sm:flex-col"
    >
      <div className="min-w-0 flex-1 p-4">
        <div className="font-serif text-2xl leading-tight text-aubergine">{item.title}</div>
        {item.description && <p className="mt-1 line-clamp-3 text-sm text-muted">{item.description}</p>}
        <div className="mt-3 truncate text-xs text-muted">{item.site_name ?? new URL(href).hostname}</div>
      </div>
      {item.thumbnail_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.thumbnail_url} alt="" referrerPolicy="no-referrer" className="h-40 w-full shrink-0 object-cover sm:h-auto sm:w-56" />
      )}
    </a>
  );
}
