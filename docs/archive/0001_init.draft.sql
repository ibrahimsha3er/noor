-- ============================================================================
-- ARCHIVED DRAFT - DO NOT APPLY.
--
-- This was the phase 6/7 schema sketched before the app was built (15 tables,
-- content tables for tafsir/hadith/adhkar and an editorial workflow). It was
-- never applied, its table shapes do not match the shipped client, and it uses
-- bare `create type` statements that fail on a second run.
--
-- The schema that ships is supabase/migrations/0001_accounts_and_sync.sql.
-- Kept here only as a record of the original plan.
-- ============================================================================

-- ============================================================================
-- NOOR — initial schema (phase 6/7)
-- Run with:  supabase db push      (or paste into the Supabase SQL editor)
--
-- Scope:
--   * user data: profiles, reading progress, bookmarks, favourites,
--     adhkar progress, listening history
--   * content that changes and needs review: sources, tafsir, hadith, adhkar, duas
--   * operations: audit log, error log
--
-- The Quran text itself is NOT stored here: it is immutable, identical for every
-- reader, and shipped with the build (src/data/quran/quran.json) with a
-- provenance hash. See docs/CONTENT-SOURCES.md.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('user', 'editor', 'admin');
create type public.revelation_place as enum ('makkah', 'madinah');
create type public.content_status as enum ('draft', 'in_review', 'published', 'archived');
create type public.source_kind as enum ('quran', 'translation', 'tafsir', 'hadith', 'adhkar', 'dua', 'audio');
create type public.favourite_kind as enum ('ayah', 'hadith', 'tafsir', 'dhikr', 'dua');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  timezone text not null default 'Africa/Cairo',
  city_id text,
  prayer_method text not null default 'Egyptian',
  madhab text not null default 'shafi' check (madhab in ('shafi', 'hanafi')),
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

-- Create a profile for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Role checks used by RLS. Security definer so policies never recurse.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user'::public.user_role);
$$;

create or replace function public.is_editor()
returns boolean language sql stable as $$ select public.current_user_role() in ('editor', 'admin'); $$;

create or replace function public.is_admin()
returns boolean language sql stable as $$ select public.current_user_role() = 'admin'; $$;

-- A user may edit their own profile but never their own role.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role <> old.role and not public.is_admin() then
    raise exception 'only an admin can change a role';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
before update on public.profiles
for each row execute function public.prevent_role_escalation();

-- ---------------------------------------------------------------------------
-- Reading state
-- ---------------------------------------------------------------------------
create table public.reading_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  surah smallint not null check (surah between 1 and 114),
  ayah smallint not null check (ayah between 1 and 286),
  page smallint not null check (page between 1 and 604),
  updated_at timestamptz not null default now()
);

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  surah smallint not null check (surah between 1 and 114),
  ayah smallint not null check (ayah between 1 and 286),
  page smallint check (page between 1 and 604),
  note text check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  unique (user_id, surah, ayah)
);

create index bookmarks_user_created_idx on public.bookmarks (user_id, created_at desc);

create table public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind public.favourite_kind not null,
  ref_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref_id)
);

create table public.listening_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reciter_id text not null,
  surah smallint not null check (surah between 1 and 114),
  ayah smallint check (ayah between 1 and 286),
  position_seconds integer not null default 0 check (position_seconds >= 0),
  updated_at timestamptz not null default now()
);

create index listening_history_user_idx on public.listening_history (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- Content: sources registry
-- Every religious text row points at a row here. No source, no publication.
-- ---------------------------------------------------------------------------
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  kind public.source_kind not null,
  name text not null,
  url text,
  edition text,
  license text,
  verified_at date,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Tafsir
-- ---------------------------------------------------------------------------
create table public.tafsir_entries (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id) on delete restrict,
  book_slug text not null,
  surah smallint not null check (surah between 1 and 114),
  ayah smallint not null check (ayah between 1 and 286),
  body text not null check (char_length(body) > 0),
  reference text, -- volume / page in the printed edition
  status public.content_status not null default 'draft',
  reviewed_by uuid references auth.users (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_slug, surah, ayah)
);

create index tafsir_lookup_idx on public.tafsir_entries (surah, ayah) where status = 'published';

create trigger tafsir_touch_updated_at
before update on public.tafsir_entries
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Hadith
-- ---------------------------------------------------------------------------
create table public.hadiths (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id) on delete restrict,
  collection_slug text not null, -- e.g. bukhari, muslim, abu-dawud
  hadith_number text not null,   -- number as printed in the collection
  narrator text,
  text_ar text not null check (char_length(text_ar) > 0),
  translation_en text,
  grading text,                  -- as stated by the source of the takhrij
  grading_source text,           -- who graded it: never inferred by NOOR
  topics text[] not null default '{}',
  status public.content_status not null default 'draft',
  reviewed_by uuid references auth.users (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (collection_slug, hadith_number)
);

create index hadiths_topics_idx on public.hadiths using gin (topics);
create index hadiths_published_idx on public.hadiths (collection_slug) where status = 'published';

create trigger hadiths_touch_updated_at
before update on public.hadiths
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Adhkar and duas
-- ---------------------------------------------------------------------------
create table public.adhkar_collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,      -- morning, evening, sleep, after-prayer...
  title_ar text not null,
  title_en text,
  position smallint not null default 0
);

create table public.adhkar_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.adhkar_collections (id) on delete cascade,
  position smallint not null default 0,
  text_ar text not null check (char_length(text_ar) > 0),
  repeat_count smallint not null default 1 check (repeat_count between 1 and 1000),
  virtue_ar text,
  source_id uuid references public.sources (id) on delete restrict,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now()
);

create index adhkar_items_collection_idx on public.adhkar_items (collection_id, position);

create table public.duas (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  text_ar text not null check (char_length(text_ar) > 0),
  origin public.source_kind not null, -- quran | hadith
  surah smallint,
  ayah smallint,
  source_id uuid references public.sources (id) on delete restrict,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.adhkar_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.adhkar_items (id) on delete cascade,
  day date not null default current_date,
  completed_count smallint not null default 0 check (completed_count >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, item_id, day)
);

-- ---------------------------------------------------------------------------
-- Operations
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);

create table public.error_log (
  id bigint generated always as identity primary key,
  level text not null default 'error',
  message text not null,
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.reading_progress enable row level security;
alter table public.bookmarks enable row level security;
alter table public.favourites enable row level security;
alter table public.listening_history enable row level security;
alter table public.adhkar_progress enable row level security;
alter table public.sources enable row level security;
alter table public.tafsir_entries enable row level security;
alter table public.hadiths enable row level security;
alter table public.adhkar_collections enable row level security;
alter table public.adhkar_items enable row level security;
alter table public.duas enable row level security;
alter table public.audit_log enable row level security;
alter table public.error_log enable row level security;

-- Profiles: read/update own; editors can read all; only admins change roles (trigger above).
create policy "profiles_select_own_or_editor" on public.profiles
  for select using (auth.uid() = id or public.is_editor());
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- Owner-only tables: one policy per table, all commands.
create policy "reading_progress_owner" on public.reading_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "bookmarks_owner" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "favourites_owner" on public.favourites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "listening_history_owner" on public.listening_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "adhkar_progress_owner" on public.adhkar_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Content: published is world-readable; drafts only for editors; writes for editors.
create policy "sources_read_all" on public.sources for select using (true);
create policy "sources_write_editor" on public.sources for all using (public.is_editor()) with check (public.is_editor());

create policy "tafsir_read_published" on public.tafsir_entries
  for select using (status = 'published' or public.is_editor());
create policy "tafsir_write_editor" on public.tafsir_entries
  for all using (public.is_editor()) with check (public.is_editor());

create policy "hadith_read_published" on public.hadiths
  for select using (status = 'published' or public.is_editor());
create policy "hadith_write_editor" on public.hadiths
  for all using (public.is_editor()) with check (public.is_editor());

create policy "adhkar_collections_read_all" on public.adhkar_collections for select using (true);
create policy "adhkar_collections_write_editor" on public.adhkar_collections
  for all using (public.is_editor()) with check (public.is_editor());

create policy "adhkar_items_read_published" on public.adhkar_items
  for select using (status = 'published' or public.is_editor());
create policy "adhkar_items_write_editor" on public.adhkar_items
  for all using (public.is_editor()) with check (public.is_editor());

create policy "duas_read_published" on public.duas
  for select using (status = 'published' or public.is_editor());
create policy "duas_write_editor" on public.duas
  for all using (public.is_editor()) with check (public.is_editor());

-- Operations: admins only, append-only for the audit trail.
create policy "audit_log_read_admin" on public.audit_log for select using (public.is_admin());
create policy "audit_log_insert_authenticated" on public.audit_log for insert with check (auth.uid() is not null);
create policy "error_log_read_admin" on public.error_log for select using (public.is_admin());
create policy "error_log_insert_any" on public.error_log for insert with check (true);

-- ---------------------------------------------------------------------------
-- Notes for phase 7 (admin)
--   * Promote a reviewer:  update public.profiles set role = 'editor' where id = '<uuid>';
--   * Every publish action should write to audit_log from the server action.
--   * The admin dashboard reads through RLS as the signed-in editor; the service
--     role key is only used by trusted server code, never in the browser.
-- ---------------------------------------------------------------------------
