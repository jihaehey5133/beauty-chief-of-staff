// Friendly first name for the owner (used for "Last edited by ..." on notes). Anyone else falls back to the part
// before the @. Kept apart from server code so client components can use it.
const NAMES: Record<string, string> = {
  "jchoi@mba2028.hbs.edu": "Jihae",
};

export function displayName(email: string | null): string {
  if (!email) return "Someone";
  const known = NAMES[email.toLowerCase()];
  if (known) return known;
  const first = email.split("@")[0].split(/[._-]/)[0];
  return first.charAt(0).toUpperCase() + first.slice(1);
}
