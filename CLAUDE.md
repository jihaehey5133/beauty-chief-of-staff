# Chief of Staff: private beauty industry dashboard

## Owner and goals
Jihae Choi (jchoi@mba2028.hbs.edu), an HBS student, is a **beginner** developer. Explain things in plain language and say clearly when she needs to do something herself (logging in, copying keys).

This is a **private, single-user** site that works as her "chief of staff" for learning the beauty industry. She is exploring a career in beauty or starting her own **sunscreen brand**. Planned features (not built yet unless noted):
1. **To-Do list**: running tasks, optional due dates, optionally linked to a company.
2. **News feed**: daily beauty industry news (articles, M&A, public company news: Estee Lauder, L'Oreal, e.l.f., Shiseido, etc.).
3. **Companies CRM**: beauty companies (especially indie brands) and key people (founders, CEOs), with notes, linked articles and a **flashcard mode** to memorize who leads which brand.

Status: foundation only (auth, schema, layout with placeholder pages). Features come next.

## Stack
- Next.js 16.4.2 (App Router, TypeScript, `src/` dir), Tailwind CSS v4
- Supabase (Postgres + Auth) via `@supabase/ssr` and `@supabase/supabase-js`
- GitHub (private repo `jihaehey5133/beauty-chief-of-staff`), hosted on Vercel
- **Next.js 16 note:** `middleware` was renamed to **`proxy`** (`src/proxy.ts`). Read `node_modules/next/dist/docs/` before using Next APIs; they may differ from older docs.

## Auth model (single user)
- Email + password via Supabase Auth. Public signups are **disabled** in the Supabase dashboard; the one user was created manually.
- Three layers keep everyone else out: (1) `src/proxy.ts` redirects anyone not logged in as the owner to `/login`; (2) `signIn` in `src/app/login/actions.ts` rejects other emails; (3) Row Level Security policies allow only the owner's email (`auth.jwt() ->> 'email'`).
- Owner email lives in `src/lib/owner.ts` (env `OWNER_EMAIL`) and is hardcoded in `supabase/schema.sql` policies.

## Environment variables (`.env.local`, never commit; also set in Vercel)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `OWNER_EMAIL`
Never use or expose the Supabase secret / service_role key in client code.

## Code layout
- `src/proxy.ts`: session refresh and login gate
- `src/lib/supabase/client.ts` (browser) and `server.ts` (server components/actions)
- `src/app/login/`: login page and server actions (`signIn`, `signOut`)
- `src/app/(app)/`: logged-in area (layout with sidebar; `/`, `/todo`, `/news`, `/companies` placeholders)
- `src/components/Sidebar.tsx`
- `supabase/schema.sql`: full schema and RLS; run in the Supabase SQL Editor

## Database schema (all tables have RLS: owner email only)
- `companies`: id, name, category, is_public, ticker, products, founded_year, hq, funding_stage (owner / stage), status (one-line status), notes (summary), website, primer_html + financials_html (sanitized HTML from Word docs, shown in tabs on the company page), created_at
- `images`: id, company_id / person_id (one of them), path (file inside the private `images` storage bucket), caption, created_at. Uploaded from the browser straight to Supabase Storage (resized to max 1600px WebP first, `src/lib/image-client.ts`); pasted links are downloaded server-side (SSRF-guarded, 8 MB cap) and stored as our own copy. Displayed through 1-hour signed URLs (`getImages`). Deleting a person/company also deletes their files.
- `deals`: one row per M&A deal (announced_on + date_precision, closed_on, target, acquiror, stake, target_description, rationale, outcome, price_usd_m, price_note, metric_type EBITDA|Revenue, metric_usd_m, multiple_x, metric_note, status, source_url/source_name, confidence, notes, origin research|news|manual); unique on (acquiror, target, announced_on). Price is deal / enterprise value in US$ millions (null = undisclosed); multiple is shown as stored, or price / metric when blank.
- `watchlist`: id, name, done ("looked into"), created_at. Small running list on the right of the Companies page; "+ Company" promotes an entry to a real company.
- `people`: id, name, role, company_id -> companies (set null on delete), background, why_they_matter, created_at
- `articles`: id, title, url (unique), source, published_at, summary, created_at
- `article_companies`: (article_id, company_id) join table linking articles to companies
- `tasks`: id, title, due_date, done, company_id -> companies (optional), created_at
- `notes`: id, body, company_id -> companies, person_id -> people (at least one required), created_at
- `library_items`: id, url, kind (youtube|spotify|article), title, description, thumbnail_url, site_name, listened_on (date), topic ("Company / Topic" free text, filter chips on the library page), takeaways (sanitized HTML from the Tiptap editor; old plain text is converted on read, see `src/lib/sanitize.ts`), created_at. Embeds are derived from `url` at render time (`src/lib/embeds.ts`); title/description/thumbnail come from oEmbed or OpenGraph at add time (`src/lib/metadata.ts`, SSRF-guarded).

## Supabase changes: ALWAYS tell Jihae to run the SQL
The database is NOT changed by pushing code. Whenever a feature needs a new table or column: (1) append the SQL to `supabase/schema.sql` (idempotent: `if not exists`, `drop policy if exists`), (2) paste the exact SQL in chat and tell her to run it in Supabase SQL Editor BEFORE trying the feature, (3) include grants + RLS for new tables, (4) make the code degrade gracefully when the column/table is missing (see `getWatchlist` and `importStarterData`) so she gets a clear message, not a crash. Local and live sites share one database.

## Pictures and editable documents
People get exactly ONE photo (Replace / Remove, no extra "+" once one exists; `ImageGallery variant="strip"`), companies a multi-photo "Pictures" gallery (drag/drop, click-to-choose, click then Ctrl+V paste, or paste a link). The Primer (and Financials) tab has an Edit button: `DocPanel` + `RichEditor` with tables enabled (round-trip tested on the real primers: tables, links, headings survive). Tiptap's table extension crashes when evaluated on the server, so `RichEditor` must be loaded with `next/dynamic` and `ssr: false` (see `DocPanel`, `CompanyNotes`).

## News
`/news` has three views: Latest (headlines), Saved, and "M&A overview" (a read-only reference doc from Jihae's Word file, `src/data/ma-overview.json`). No new tables: saving an article writes to the existing `articles` table and links it to every CRM company named in it (`article_companies`); company pages show these under "In the news".
- Sources live in `src/lib/news-sources.ts` (trade-press RSS feeds + Google News searches using `intitle:` so the company must be in the headline; junk/spam filters; chip topics). Parsing and caching in `src/lib/news.ts` (`'use cache'`, 30 min, tag `news`; the Refresh button calls `updateTag`). Tagging and company matching in `src/lib/news-match.ts` (accent/punctuation-insensitive; ambiguous brand names like Fresh / rhode / The Ordinary need exact capitalisation plus beauty context).
- Any free-text search on the page queries Google News. English headlines only.
- Home page shows the top 4 headlines in its own Suspense so slow feeds never block the page.

## Aesthetics coverage
News also covers aesthetics (injectables, devices, med spas, exosomes / Rejuran): topic chip "Aesthetics" (`AESTHETICS_RE` in `news-sources.ts`, used for tagging in `news-match.ts`), six Google News searches, an "Aesthetics deals" deal search, and two trade feeds (Dermatology Times, Plastic Surgery Practice) with a `filter` regex so general medical stories stay out. `src/data/seed-aesthetics.json` (36 companies, incl. PE-owned med spa chains like SkinSpirit, Ideal Image, Hand & Stone: Galderma, Allergan Aesthetics, Merz, Revance, Evolus, InMode, Cutera, Beauty Health, LaserAway, Ever/Body, ZO, Obagi, etc., researched with a never-invent brief; many websites/founding years left null) is loaded by `ImportAesthetics` on /companies (auto-tries once per browser, button stays while any are missing) via `importAestheticsPack`. No new SQL.

## M&A deals (News > "M&A deals" tab)
A sortable, filterable table (`DealsTable`, `DealEditor` pop-up form, state in URL params: acq (repeatable), year, q, sort, dir, news). Rows come from the `deals` table, loaded once with the "Load deals" button from `src/data/seed-deals.json` (101 deals: Jihae's Estée Lauder and L'Oréal spreadsheet, enriched, plus researched sector deals; every row has an announcement link, 13 are archive.org copies of dead links). Seed rows were researched by parallel agents with a "never invent a number or URL" brief, then checked: dedupe, 2011+ window, link check, multiple-vs-price sanity check; where sources disagreed with her sheet the sourced date is used and her original is in the row's notes.
"Spotted in the news" rows are NOT stored: `getDealHeadlines()` (cached 1 hour, tag `news`) + `parseDealHeadline()` in `src/lib/deal-news.ts` read headlines like "X to acquire Y for $1.5 billion" into buyer / target / price, skip ones already in the table, and show them as "New · unconfirmed" with an "Add to table" button (`addDealFromNews`). They are guesses from headlines; she confirms by adding. This is the "refresh every day" mechanism: no cron job or service key is needed.
Her original long-form write-up stays at `/news?view=playbook` (read-only).

## Sobaek watchlist (News > "Watchlist")
Jihae also helps a Korean growth-factor biotech skincare company (Sobaek, a designed DNA aptamer that docks onto FGFR1). This view tracks the organizations she takes calls with, so she can read up beforehand.
- `src/lib/org-watchlist.ts` holds ~73 organizations taken from her outreach tracker spreadsheet and her competitor landscape doc: competitor brands, retailers, med spas, dermatology groups and industry bodies. Each has a category, priority, the "why them" note shown before a call, the parent company, aliases, and sometimes a hand-written Google News query. **This is NOT the CRM**: `companies` is still her beauty-learning CRM, and `src/lib/watchlist.ts` is still the small "brands to look into" list on the Companies page. Three different things; do not merge them.
- `orgBatches()` builds the searches: **High priority gets one search each**, Medium shares 3 to a query, Low 5. Batching more than that buries the quiet names (ZO Skin Health disappeared behind Ulta when five shared a query). `getWatchlistNews()` in `news.ts` runs them (~45 searches, cached 1 hour, 900-item cap); `/news` sets `maxDuration = 60` because a cold load takes about 10 s.
- `matchOrgs()` tags headlines with the organizations named in them; `tagItems` adds `orgs` to every item plus the topics "Watchlist" (named in a headline) and "Biotech skincare" (`BIOTECH_SKIN_RE`: growth factors, FGF/EGF, aptamers, PDRN, exosomes, engineered peptides, MoCRA/MFDS).
- `SCIENCE_SEARCHES` in `news-sources.ts` runs with the Latest feed, so the science shows up next to the rest of the industry.
- `OrgWatchlist` (server component) renders the directory (category chips, each organization with its why-them note and latest headline) and the per-organization page, which merges the batched pool with a fresh search for that one organization, and links to the CRM company page when one exists.
- **Watch the aliases.** A name that is also an everyday word or another company's name produces false matches: "TriHex" matched a Twitch streamer, "Revox" is an audio brand, "Cell Forte" a supplement. Set `context: true` (requires beauty/clinic words nearby) or drop the alias. "Aesthetic Partners" still matches the unrelated "Vy Aesthetic Partners"; her tracker lists that row as unconfirmed anyway.
- Many private med spas and small clinical brands genuinely have no news. The page says so rather than implying the search failed.

## Flashcards (/flashcards)
Memorise who leads which brand. No new tables: cards are built in the browser from `people` joined to `companies` (`getLeaderPeople` on the server; pure logic in `src/lib/flashcards-core.ts` so the client component never imports server code). One card per CEO/founder (role matches founder / co-founder / CEO / chief executive; chairs, presidents and managing directors are excluded unless "Everyone on file" is chosen), so a brand with a founder and a different CEO is quizzed on both. Modes: Name to Brand, Brand to Names (lists everyone who leads the brand), Mixed. Session: shuffle, flip (Space or the Flip button), Left = missed, Right = got it. The arrow keys and the always-visible on-screen buttons work from EITHER side of the card (no need to flip first); missed cards return after ~3 cards; end screen lists the misses with "Practice the ones I missed". Progress is per session only (not saved). Brands with no named CEO/founder have no card: add people on the company page.
Headshots: a person's first uploaded picture (`images.person_id`) shows above their name on the card (`getLeaderPeople` signs 1-hour links); on Brand to Names cards each leader's photo shows beside their name on the back.
Refresh mode: the deck is rebuilt from the server whenever fresh `people` props arrive. "Refresh deck" calls `router.refresh()`; it also runs automatically when the tab regains focus (max every 15 s) and every 30 minutes (signed photo links expire after an hour). An in-progress session is merged, not restarted (`reconcileSession` in `flashcards-core.ts`: deleted brands and people drop out, edits and new photos update in place, new people are slotted into the queue, progress is kept; practising "only the ones I missed" never gains new cards). Pure logic is unit-tested with a scratch script, so keep it free of server imports. Deleted companies disappear because `people.company_id` is set to null on delete and `getLeaderPeople` only returns people with a company.

## Notes (/notes): a OneNote-style notebook
Ported from the Sunscreen HQ site (same code, no starter notes and no automatic connections). Sections down the left (add / rename / delete; deleting a section deletes its pages after a confirm), pages of the open section in the middle (+ New page), the open page on the right; URL `/notes?s=<section id>&p=<page id>`. Tables `note_sections` (name, position) and `research_notes` (title, body = sanitized HTML, section_id, created_by / updated_by, timestamps): SQL at the bottom of `supabase/schema.sql` ("Notes" block), run it in the Supabase SQL Editor before using the page (the page says so until then). `NotebookLayout` lets each pane collapse to a thin strip (remembered in localStorage) and has a Full page mode (Esc to leave). `NoteEditor`: one Edit, one Save (`savePage` returns {error}). The editor is the shared `RichEditor` (also used by the company Primer and Financials tabs and company notes): text style picker (Normal / Title / Header / Subheader), bold / italic / underline, six pastel highlights, bullets, numbering, indent (Tab / Shift+Tab, `src/lib/tiptap-indent.ts`), size, colors, tables with draggable column borders, and a right-click menu (`EditorContextMenu`; Shift + right-click for the browser menu). `sanitizeRich` allows what these produce (margin-left, colgroup / col / colwidth, px widths). If the Sunscreen HQ editor changes, port the change here too (the two sites share no code automatically).

## Starter data
`src/data/seed-companies.json` (generated from Jihae's Word docs in OneDrive "Jihae Learning Corner"): 5 public companies (L'Oréal, Estée Lauder, Shiseido, Kenvue, Amorepacific) and 30 indie/prestige skincare brands with key people and primers. The "Import starter data" button on /companies loads it (idempotent, skips existing). Source docs were compiled 18 Sept 2026; not re-imported automatically. An unused "M&A Overview.docx" exists for a future News/M&A feature.

## Local development
- `npm run dev` (uses port 3001 if 3000 is busy), `npm run build`
- Project lives at `C:\Users\jihae\code\beauty-chief-of-staff` (deliberately outside OneDrive)

## Suggested next steps
1. Optional flashcard upgrades (save progress across sessions, show the person's photo), 2. Link library items to companies, 3. Keep-alive ping so the free Supabase project never pauses (it pauses after ~7 days of no use).

## Design system
Modeled on a classmate's dashboard Jihae likes (soft aubergine/pistachio/lavender, serif headings). Tokens live in `src/app/globals.css` (light + dark) and are exposed as Tailwind colors: `bg`, `surface`, `ink`, `muted`, `line`, `aubergine`, `pistachio(-ink)`, `lavender`, `drop`, `urgent`, `important`, `todo` (+ `-bg` variants). Fonts: Instrument Serif (`font-serif`, headings and big numbers) and Inter (body). Patterns: small uppercase "eyebrow" labels, big serif counters (`Stats`), rounded panels with serif titles (italic green accent word, e.g. "To-dos"). Reuse `PageHeader`, `Stats` and the panel style for new pages.

## Gotchas
- `cacheComponents: true` is on in `next.config.ts`: do NOT use `export const dynamic`; any page reading cookies/Supabase data must render its data-driven part inside `<Suspense>` (see `src/app/(app)/todo/page.tsx`); code that reads the current time needs `await connection()` first (see the home page).
- Do NOT run `npm run build` while `npm run dev` is running: it scrambles the dev cache ("Failed to find Server Action", stale styles). Stop dev, clear `.next`, build, restart dev. Every server component that reads Supabase starts with `await connection()`.
- Suspense fallbacks use `PanelSkeleton` (grey placeholder), never bare static UI that data later replaces, to avoid flashes and layout jumps.
- ESLint's react-hooks/purity rule forbids calling `Date.now()` inside page components: use `nowMs()` from `src/lib/dates.ts`.
- Dates are `YYYY-MM-DD` strings in America/New_York (`src/lib/dates.ts`); the server runs in UTC.
- Mutations are server actions next to their page (`todo/actions.ts`) that call `revalidatePath`.

## Status
Built: login; To-Do (`TodoPanel`: flat list, progress bar, add box at the bottom, done items stay until deleted; deliberately no due-date field, Jihae writes dates in the task text; `tasks.due_date`/`company_id` columns exist but unused); dashboard home; Companies CRM (`/companies` table with key people, `/companies/[id]` with editable details, People, Notes); Library (`/library` table newest first, `/library/[id]` with YouTube/Spotify embed or article preview card, date listened, takeaways). Companies page also has filters (public/private + search), the watchlist panel, a starter-data import, and Primer/Financials tabs on company pages.
Also built: News (Latest / Saved / M&A deals table, see above). Also built: Flashcards. Notes (blank OneNote-style notebook) is built. Not built yet: linking library items to companies, person-level notes (notes.person_id exists), task-company links.
Deploy: `vercel deploy --prod` (Vercel project jihae3/beauty-chief-of-staff; GitHub auto-deploy is not connected).
- Dates default to today (America/New_York): new library items get `listened_on = today`, and the date input falls back to today. Keep that convention for any new date field.
- Rich text: `src/components/ItemNotes.tsx` + `RichToolbar.tsx` (Tiptap: bold/italic/underline/highlight, bullets/numbers, color, size). One section holds title, date, topic, description and takeaways: one Edit button opens all of it, one Save (`saveLibraryItem`) closes it. Always run HTML through `sanitizeRich` before saving and before rendering.
