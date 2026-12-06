// The email addresses allowed to use this app.
//
// Adding someone takes TWO steps, and both are needed:
//   1. add their email to ALLOWED_EMAILS (in .env.local and in Vercel), which lets them past the login page;
//   2. add it to public.is_team() in supabase/schema.sql and run that block, which lets the database answer them.
// Do only the first and they log in to an empty site; do only the second and they cannot log in at all.
// You also have to create their user in the Supabase dashboard, because public signups are off.

const FALLBACK = "jchoi@mba2028.hbs.edu";

export const ALLOWED_EMAILS = (process.env.ALLOWED_EMAILS ?? process.env.OWNER_EMAIL ?? FALLBACK)
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAllowed(email: string | null | undefined) {
  return !!email && ALLOWED_EMAILS.includes(email.toLowerCase());
}
