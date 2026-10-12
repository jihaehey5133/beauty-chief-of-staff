// The only email address allowed to use this app.
export const OWNER_EMAIL = (process.env.OWNER_EMAIL ?? "jchoi@mba2028.hbs.edu").toLowerCase();

export function isOwner(email: string | null | undefined) {
  return !!email && email.toLowerCase() === OWNER_EMAIL;
}
