import dns from "node:dns/promises";
import net from "node:net";
import type { Kind } from "@/lib/embeds";

export type LinkMetadata = {
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  site_name: string | null;
};

// ---- Safety: the server fetches pasted links, so never let it reach private/internal addresses. ----

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || l.startsWith("::ffff:");
  }
  return true;
}

export async function assertPublicHost(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("bad protocol");
  const host = url.hostname;
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("private host");
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) throw new Error("private address");
}

async function fetchHtml(startUrl: string, maxBytes = 600_000): Promise<string> {
  let current = new URL(startUrl);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHost(current);
    const res = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; ChiefOfStaffBot/1.0)", accept: "text/html" },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) break;
      current = new URL(loc, current);
      continue;
    }
    if (!res.ok || !res.body) throw new Error(`status ${res.status}`);
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.length;
    }
    await reader.cancel().catch(() => {});
    return new TextDecoder().decode(Buffer.concat(chunks));
  }
  throw new Error("too many redirects");
}

// ---- Parsing ----

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function metaContent(html: string, names: string[]): string | null {
  for (const name of names) {
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i").exec(html);
    const b = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, "i").exec(html);
    const v = a?.[1] ?? b?.[1];
    if (v) return decode(v);
  }
  return null;
}

async function oembed(endpoint: string, url: string) {
  const res = await fetch(`${endpoint}${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`oembed ${res.status}`);
  return (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
}

// Look up a nice title, description and picture for a pasted link.
// Never throws: falls back to just the website name.
export async function fetchMetadata(url: string, kind: Kind): Promise<LinkMetadata> {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const fallback: LinkMetadata = { title: host, description: null, thumbnail_url: null, site_name: host };
  try {
    if (kind === "youtube") {
      const d = await oembed("https://www.youtube.com/oembed?format=json&url=", url);
      return {
        title: d.title ?? fallback.title,
        description: d.author_name ? `By ${d.author_name}` : null,
        thumbnail_url: d.thumbnail_url ?? null,
        site_name: "YouTube",
      };
    }
    if (kind === "spotify") {
      const d = await oembed("https://open.spotify.com/oembed?url=", url);
      return { title: d.title ?? fallback.title, description: null, thumbnail_url: d.thumbnail_url ?? null, site_name: "Spotify" };
    }
    const html = await fetchHtml(url);
    const title =
      metaContent(html, ["og:title", "twitter:title"]) ?? decode(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? "") ?? "";
    let image = metaContent(html, ["og:image", "twitter:image"]);
    if (image) {
      try {
        image = new URL(image, url).toString();
      } catch {
        image = null;
      }
    }
    return {
      title: title || fallback.title,
      description: metaContent(html, ["og:description", "description", "twitter:description"]),
      thumbnail_url: image,
      site_name: metaContent(html, ["og:site_name"]) ?? host,
    };
  } catch {
    return fallback;
  }
}
