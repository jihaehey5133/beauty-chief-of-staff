import { createClient } from "@/lib/supabase/server";
import { IMAGE_BUCKET } from "@/lib/images";
import type { LeaderPerson } from "@/lib/flashcards-core";

// Everyone who is linked to a company (so deleted companies drop out), with that company's name
// and their headshot if you uploaded one.
export async function getLeaderPeople(): Promise<LeaderPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("people")
    .select("id, name, role, company_id, companies(id, name, is_public)")
    .not("company_id", "is", null);
  if (error) return [];

  // Headshots: the first picture of each person. If pictures are not set up yet, there are simply none.
  const photoByPerson = new Map<string, { id: string; path: string }>();
  const { data: imgs } = await supabase
    .from("images")
    .select("id, person_id, path, created_at")
    .not("person_id", "is", null)
    .order("created_at", { ascending: true });
  for (const i of imgs ?? []) {
    if (!photoByPerson.has(i.person_id as string)) photoByPerson.set(i.person_id as string, { id: i.id as string, path: i.path as string });
  }
  const urlByPath = new Map<string, string>();
  if (photoByPerson.size > 0) {
    const { data: signed } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(
      [...photoByPerson.values()].map((p) => p.path),
      60 * 60,
    );
    for (const s of signed ?? []) if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
  }

  type Row = { id: string; name: string; role: string | null; companies: { id: string; name: string; is_public: boolean } | null };
  return ((data ?? []) as unknown as Row[]).flatMap((r) => {
    if (!r.companies) return [];
    const photo = photoByPerson.get(r.id);
    return [
      {
        id: r.id,
        name: r.name,
        role: r.role,
        brand: r.companies.name,
        brandId: r.companies.id,
        isPublic: r.companies.is_public,
        photoId: photo?.id ?? null,
        photoUrl: photo ? (urlByPath.get(photo.path) ?? null) : null,
      },
    ];
  });
}
