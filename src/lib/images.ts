import { createClient } from "@/lib/supabase/server";
import { assertPublicHost } from "@/lib/metadata";

export const IMAGE_BUCKET = "images";
export const MAX_REMOTE_BYTES = 8 * 1024 * 1024;

export type ImageView = {
  id: string;
  company_id: string | null;
  person_id: string | null;
  caption: string | null;
  url: string; // short-lived signed link; the bucket itself is private
};

// All pictures for a company and its people. If the table/bucket have not been created in
// Supabase yet, return `missing: true` so the page can say so instead of crashing.
export async function getImages(companyId: string, personIds: string[]): Promise<{ images: ImageView[]; missing: boolean }> {
  const supabase = await createClient();
  const base = supabase.from("images").select("id, company_id, person_id, path, caption, created_at").order("created_at");
  const { data, error } = personIds.length
    ? await base.or(`company_id.eq.${companyId},person_id.in.(${personIds.join(",")})`)
    : await base.eq("company_id", companyId);
  if (error) return { images: [], missing: true };

  const rows = data ?? [];
  if (rows.length === 0) return { images: [], missing: false };

  const { data: signed } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(
    rows.map((r) => r.path as string),
    60 * 60,
  );
  const urlByPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const images = rows.flatMap((r) => {
    const url = urlByPath.get(r.path as string);
    return url ? [{ id: r.id as string, company_id: r.company_id as string | null, person_id: r.person_id as string | null, caption: r.caption as string | null, url }] : [];
  });
  return { images, missing: false };
}

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

// Download a picture from a pasted link so we keep our own copy (links go stale).
// Only public websites are allowed, only real image types, and only up to 8 MB.
export async function fetchRemoteImage(startUrl: string): Promise<{ bytes: Uint8Array; contentType: string; ext: string }> {
  let current = new URL(startUrl);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHost(current);
    const res = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; ChiefOfStaffBot/1.0)", accept: "image/*" },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) break;
      current = new URL(loc, current);
      continue;
    }
    if (!res.ok || !res.body) throw new Error(`status ${res.status}`);
    const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const ext = TYPES[contentType];
    if (!ext) throw new Error("not a supported image type");

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_REMOTE_BYTES) {
        await reader.cancel().catch(() => {});
        throw new Error("too large");
      }
      chunks.push(value);
    }
    return { bytes: new Uint8Array(Buffer.concat(chunks)), contentType, ext };
  }
  throw new Error("too many redirects");
}
