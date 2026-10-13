export type Kind = "youtube" | "spotify" | "article";

export type Embed = { kind: Kind; embedUrl: string | null; height: number | null };

// Turn whatever was pasted into a clean http(s) URL, or null if it isn't one.
export function normalizeUrl(input: string): string | null {
  let s = input.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

// Work out whether a link is a YouTube video, a Spotify item or a plain article,
// and build the URL of the embeddable player when there is one.
export function detectEmbed(url: string): Embed {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { kind: "article", embedUrl: null, height: null };
  }
  const host = u.hostname.replace(/^(www|m|music)\./, "");

  let ytId: string | null = null;
  if (host === "youtu.be") ytId = u.pathname.slice(1).split("/")[0] || null;
  else if (host === "youtube.com") {
    ytId = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1] ?? null;
  }
  if (ytId && /^[\w-]{6,}$/.test(ytId)) {
    return { kind: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`, height: null };
  }

  if (host === "open.spotify.com") {
    const parts = u.pathname.split("/").filter((p) => p && !p.startsWith("intl-"));
    const [type, id] = parts;
    if (["episode", "show", "track", "album", "playlist", "artist"].includes(type) && /^[A-Za-z0-9]+$/.test(id ?? "")) {
      const height = type === "episode" ? 232 : type === "track" ? 152 : 352;
      return { kind: "spotify", embedUrl: `https://open.spotify.com/embed/${type}/${id}`, height };
    }
  }

  return { kind: "article", embedUrl: null, height: null };
}
