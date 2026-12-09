# Database

NOOR runs without a database: reading, bookmarks, last position, stats and
settings all live in the browser (`localStorage`). A Supabase project adds
accounts and cross-device sync on top of that; nothing breaks when it is
missing, misconfigured or offline.

## Applying the schema

The schema lives in [`supabase/migrations/0001_accounts_and_sync.sql`](../supabase/migrations/0001_accounts_and_sync.sql).
It is idempotent (`create table if not exists`, `drop policy if exists`), so it
can be re-run safely.

- **Dashboard:** Supabase → your project → **SQL Editor** → **New query** → paste the file → **Run**.
- **CLI:** `supabase link --project-ref <ref>` then `supabase db push`.

## Tables

All four tables are owned by the signed-in user and protected by row level
security: a row can only be read or written when `auth.uid() = user_id`.

| Table | Purpose | Key |
| --- | --- | --- |
| `noor_favourites` | bookmarked ayahs: `surah`, `ayah`, `surah_name`, `text`, `created_at` | `(user_id, surah, ayah)` |
| `noor_positions` | furthest ayah reached per surah: `ayah`, `page`, `updated_at` | `(user_id, surah)` |
| `noor_days` | one row per day the reader opened the Quran: `day` | `(user_id, day)` |
| `noor_settings` | one blob per user: `prefs` (jsonb) holding reader prefs, city, calculation method, reciter, speed and volume, plus `updated_at` | `(user_id)` |

The `noor_` prefix keeps these tables separate from the empty `public.profiles`
and `public.favourites` tables left over from earlier experiments in the same
project; this migration does not touch them.

An earlier, much larger schema draft (content tables, editorial workflow) was
never applied and is archived at
[`docs/archive/0001_init.draft.sql`](archive/0001_init.draft.sql) so nobody
applies the wrong file.

## Sync protocol

`src/lib/sync.ts` runs one round: **pull → merge → push**, and the merge rules
themselves are pure functions in `src/lib/sync-merge.ts`, covered by
`tests/sync-merge.test.mjs`.

1. **Pull** the four tables for the signed-in user.
2. **Merge** into localStorage:
   - favourites: union of both sides, the earliest `created_at` is kept;
   - positions: per surah, the newer `updated_at` wins;
   - days: union, newest 400 kept;
   - settings: whichever side was edited last wins as a whole blob;
   - last read = the newest position row.
3. **Push** the merged state back, then delete server rows that no longer exist
   locally (bookmark removals).

A round runs when a session is found on load, after sign-in, when the browser
comes back online, and 1.5 s after a local change while signed in. A failed
round leaves localStorage untouched and records the error, which the account
page shows.

## What is not stored

Downloaded recitations and the play history stay on the device. No analytics,
no tracking identifiers, no Quran text is duplicated into the database (only the
short snippet of a bookmarked ayah, so the favourites list can render without
re-reading the mushaf).
