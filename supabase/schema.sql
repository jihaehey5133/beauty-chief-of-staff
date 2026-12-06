-- Chief of Staff database schema.
-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- ---------- Tables ----------

create table public.companies (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  category      text,                          -- e.g. skincare, sunscreen, makeup, conglomerate
  is_public     boolean not null default false,
  ticker        text,                          -- only if public, e.g. ELF
  products      text,
  founded_year  int,
  hq            text,
  funding_stage text,                          -- e.g. bootstrapped, seed, Series A, acquired
  status        text,                          -- e.g. watching, researching, reached out
  notes         text,
  website       text,
  created_at    timestamptz not null default now()
);

create table public.people (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  role            text,                        -- e.g. Founder & CEO
  company_id      uuid references public.companies(id) on delete set null,
  background      text,
  why_they_matter text,
  created_at      timestamptz not null default now()
);

create table public.articles (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  url          text unique,
  source       text,
  published_at timestamptz,
  summary      text,
  created_at   timestamptz not null default now()
);

-- An article can mention many companies; a company can have many articles.
create table public.article_companies (
  article_id uuid not null references public.articles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  primary key (article_id, company_id)
);

create table public.tasks (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  due_date   date,
  done       boolean not null default false,
  company_id uuid references public.companies(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.notes (
  id         uuid primary key default gen_random_uuid(),
  body       text not null,
  company_id uuid references public.companies(id) on delete cascade,
  person_id  uuid references public.people(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (company_id is not null or person_id is not null)
);

create index on public.people (company_id);
create index on public.tasks (company_id);
create index on public.notes (company_id);
create index on public.notes (person_id);
create index on public.articles (published_at desc);

-- ---------- Row Level Security ----------
-- Only the signed-in user with this exact email can see or change anything.

alter table public.companies         enable row level security;
alter table public.people            enable row level security;
alter table public.articles          enable row level security;
alter table public.article_companies enable row level security;
alter table public.tasks             enable row level security;
alter table public.notes             enable row level security;

create policy "owner only" on public.companies
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

create policy "owner only" on public.people
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

create policy "owner only" on public.articles
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

create policy "owner only" on public.article_companies
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

create policy "owner only" on public.tasks
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

create policy "owner only" on public.notes
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

-- ---------- Permissions ----------
-- Logged-in users may use the tables (RLS above still limits this to the owner).
-- Anonymous visitors get no access at all.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- ---------- Library (videos, podcasts, articles) ----------
-- Added after the first version: run this block on its own if the tables above already exist.

create table if not exists public.library_items (
  id            uuid primary key default gen_random_uuid(),
  url           text not null,
  kind          text not null default 'article' check (kind in ('youtube', 'spotify', 'article')),
  title         text not null,
  description   text,
  thumbnail_url text,
  site_name     text,
  listened_on   date,          -- the day you watched / listened / read it
  takeaways     text,
  created_at    timestamptz not null default now()
);

create index if not exists library_items_listened_on_idx on public.library_items (listened_on desc);

alter table public.library_items enable row level security;

create policy "owner only" on public.library_items
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

grant select, insert, update, delete on public.library_items to authenticated;
revoke all on public.library_items from anon;

-- Library: a free-text "Company / Topic" label for categorizing items.
alter table public.library_items add column if not exists topic text;

-- ---------- Company primers + watchlist ----------
-- Primers are the long-form profiles (imported from Word docs); financials is an optional second document.
alter table public.companies add column if not exists primer_html text;
alter table public.companies add column if not exists financials_html text;

-- Running list of brands heard about and want to look into (like a to-do list for companies).
create table if not exists public.watchlist (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  done       boolean not null default false,   -- "looked into it"
  created_at timestamptz not null default now()
);

alter table public.watchlist enable row level security;

drop policy if exists "owner only" on public.watchlist;
create policy "owner only" on public.watchlist
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

grant select, insert, update, delete on public.watchlist to authenticated;
revoke all on public.watchlist from anon;

-- ---------- Pictures (people photos, product / logo galleries) ----------
-- Files live in a PRIVATE storage bucket; the `images` table says which person/company each belongs to.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "owner read images"   on storage.objects;
drop policy if exists "owner upload images" on storage.objects;
drop policy if exists "owner update images" on storage.objects;
drop policy if exists "owner delete images" on storage.objects;

create policy "owner read images" on storage.objects
  for select to authenticated
  using (bucket_id = 'images' and (auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');
create policy "owner upload images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and (auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');
create policy "owner update images" on storage.objects
  for update to authenticated
  using (bucket_id = 'images' and (auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');
create policy "owner delete images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and (auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

create table if not exists public.images (
  id         uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade,
  person_id  uuid references public.people(id) on delete cascade,
  path       text not null,          -- file location inside the "images" bucket
  caption    text,
  created_at timestamptz not null default now(),
  check (company_id is not null or person_id is not null)
);

create index if not exists images_company_idx on public.images (company_id);
create index if not exists images_person_idx on public.images (person_id);

alter table public.images enable row level security;

drop policy if exists "owner only" on public.images;
create policy "owner only" on public.images
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

grant select, insert, update, delete on public.images to authenticated;
revoke all on public.images from anon;

-- ---------- M&A deals (News > M&A tab) ----------
-- One row per deal. Research rows are loaded with the "Import research" button; you can edit any row,
-- add your own, and promote deals the app detects in the daily news.
create table if not exists public.deals (
  id                 uuid primary key default gen_random_uuid(),
  announced_on       date not null,
  date_precision     text not null default 'day' check (date_precision in ('day', 'month', 'year')),
  closed_on          date,
  target             text not null,
  acquiror           text not null,
  stake              text,                  -- "100%", "Majority", "Minority (10%)"
  target_description text,
  rationale          text,
  outcome            text,                  -- how the deal has gone since
  price_usd_m        numeric,               -- deal / enterprise value in US$ millions (null = undisclosed)
  price_note         text,                  -- source and basis of the price
  metric_type        text check (metric_type in ('EBITDA', 'Revenue')),
  metric_usd_m       numeric,               -- target's revenue or EBITDA in US$ millions
  multiple_x         numeric,               -- price / metric (blank = computed when both are known)
  metric_note        text,
  status             text,                  -- Closed / Announced / Pending / Terminated
  source_url         text,                  -- article or press release announcing the deal
  source_name        text,
  confidence         text,                  -- High / Medium / Low
  notes              text,
  origin             text not null default 'manual' check (origin in ('research', 'news', 'manual')),
  created_at         timestamptz not null default now(),
  unique (acquiror, target, announced_on)
);

create index if not exists deals_announced_idx on public.deals (announced_on desc);

alter table public.deals enable row level security;

drop policy if exists "owner only" on public.deals;
create policy "owner only" on public.deals
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

grant select, insert, update, delete on public.deals to authenticated;
revoke all on public.deals from anon;

-- ---------- Notes: a OneNote-style notebook (sections and pages) ----------
-- (Safe to run on an existing database. Run this whole block once.)

create table if not exists public.note_sections (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  position   int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.research_notes (
  id         uuid primary key default gen_random_uuid(),
  title      text not null default 'Untitled page',
  topic      text,
  body       text,                      -- formatted text (sanitized HTML)
  section_id uuid references public.note_sections(id) on delete cascade,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists research_notes_section_idx on public.research_notes (section_id);
create index if not exists research_notes_updated_idx on public.research_notes (updated_at desc);

alter table public.note_sections enable row level security;
alter table public.research_notes enable row level security;

drop policy if exists "owner only" on public.note_sections;
create policy "owner only" on public.note_sections
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

drop policy if exists "owner only" on public.research_notes;
create policy "owner only" on public.research_notes
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu')
  with check ((auth.jwt() ->> 'email') = 'jchoi@mba2028.hbs.edu');

grant select, insert, update, delete on public.note_sections to authenticated;
grant select, insert, update, delete on public.research_notes to authenticated;
revoke all on public.note_sections from anon;
revoke all on public.research_notes from anon;

notify pgrst, 'reload schema';

-- ---------- Team access: more than one person can use the site ----------
-- (Safe to run again. Re-run this whole block every time you add or remove someone.)
--
-- Put every allowed email in the list below. This is the database half of adding a person;
-- the other half is the ALLOWED_EMAILS setting in .env.local and in Vercel. Both are needed:
-- the list below decides what the database will answer, ALLOWED_EMAILS decides who gets past the login page.
-- You also create each person's login by hand in Supabase (Authentication > Users > Add user),
-- because public signups are turned off.

create or replace function public.is_team() returns boolean
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) in (
    'jchoi@mba2028.hbs.edu'
    -- , 'someone@example.com'
  )
$$;

grant execute on function public.is_team() to authenticated;

-- Swap every "owner only" table policy for the team check.
do $$
declare t text;
begin
  foreach t in array array['companies', 'people', 'articles', 'article_companies', 'tasks', 'notes',
                           'library_items', 'watchlist', 'images', 'deals', 'note_sections', 'research_notes']
  loop
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = t) then
      execute format('alter table public.%I enable row level security', t);
      execute format('drop policy if exists "owner only" on public.%I', t);
      execute format('drop policy if exists "team only" on public.%I', t);
      execute format('create policy "team only" on public.%I for all to authenticated using (public.is_team()) with check (public.is_team())', t);
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format('revoke all on public.%I from anon', t);
    end if;
  end loop;
end $$;

-- The same for the private picture bucket.
drop policy if exists "owner read images"   on storage.objects;
drop policy if exists "owner upload images" on storage.objects;
drop policy if exists "owner update images" on storage.objects;
drop policy if exists "owner delete images" on storage.objects;
drop policy if exists "team read images"    on storage.objects;
drop policy if exists "team upload images"  on storage.objects;
drop policy if exists "team update images"  on storage.objects;
drop policy if exists "team delete images"  on storage.objects;

create policy "team read images" on storage.objects
  for select to authenticated using (bucket_id = 'images' and public.is_team());
create policy "team upload images" on storage.objects
  for insert to authenticated with check (bucket_id = 'images' and public.is_team());
create policy "team update images" on storage.objects
  for update to authenticated using (bucket_id = 'images' and public.is_team());
create policy "team delete images" on storage.objects
  for delete to authenticated using (bucket_id = 'images' and public.is_team());

notify pgrst, 'reload schema';
