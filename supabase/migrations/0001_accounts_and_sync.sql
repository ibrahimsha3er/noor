-- NOOR · phases 6 & 7: accounts and cross-device sync
-- Apply in the Supabase SQL editor (Dashboard -> SQL -> New query), or with
-- `supabase db push` if you use the CLI. Safe to re-run.
--
-- Table names are prefixed with `noor_` so they never collide with tables from
-- earlier experiments in the same project (this project already has empty
-- `public.profiles` and `public.favourites` tables that this migration leaves
-- untouched).
--
-- Every table is owner-scoped with RLS: a signed-in user can only read and
-- write rows whose user_id equals auth.uid().

-- 1. user_settings: reader prefs, city, calculation method, reciter, speed ----
create table if not exists public.noor_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. favourites (bookmarks) -------------------------------------------------
create table if not exists public.noor_favourites (
  user_id uuid not null references auth.users (id) on delete cascade,
  surah integer not null check (surah between 1 and 114),
  ayah integer not null check (ayah >= 1),
  surah_name text,
  text text,
  created_at timestamptz not null default now(),
  primary key (user_id, surah, ayah)
);

-- 3. reading_positions: furthest ayah reached in each surah ------------------
create table if not exists public.noor_positions (
  user_id uuid not null references auth.users (id) on delete cascade,
  surah integer not null check (surah between 1 and 114),
  ayah integer not null check (ayah >= 1),
  page integer,
  updated_at timestamptz not null default now(),
  primary key (user_id, surah)
);

-- 4. reading_days: one row per day the reader opened the Quran ---------------
create table if not exists public.noor_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create index if not exists noor_favourites_user_idx on public.noor_favourites (user_id);
create index if not exists noor_positions_user_idx on public.noor_positions (user_id);
create index if not exists noor_days_user_idx on public.noor_days (user_id);

-- Row level security -------------------------------------------------------
alter table public.noor_settings enable row level security;
alter table public.noor_favourites enable row level security;
alter table public.noor_positions enable row level security;
alter table public.noor_days enable row level security;

drop policy if exists "noor_settings owner" on public.noor_settings;
create policy "noor_settings owner" on public.noor_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "noor_favourites owner" on public.noor_favourites;
create policy "noor_favourites owner" on public.noor_favourites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "noor_positions owner" on public.noor_positions;
create policy "noor_positions owner" on public.noor_positions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "noor_days owner" on public.noor_days;
create policy "noor_days owner" on public.noor_days
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
