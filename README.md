# NOOR | نور

**نورٌ يرافق قلبك** — a Quran platform: read the Quran in the Uthmani script, keep your daily portion, and follow your prayer times.

Arabic-first (RTL) with an English (LTR) interface, light and dark themes, no account required to read. Optional accounts add cross-device sync without ever making an account necessary.

---

## What actually works today

This is the working foundation, not a mockup. Everything below is real and testable in the running app.

| Area | Status |
| --- | --- |
| Quran text | Full mushaf, 114 surahs / 6236 ayahs, Uthmani script from a documented source, machine-verified at build time |
| Navigation | Browse by surah, juz (30), hizb (60) and mushaf page (604) |
| Reader | Font size, line height, night reading mode, hide-interface mode, current-ayah tracking, jump to ayah, reading progress bar |
| Verse actions | Bookmark, copy with attribution and link, native share |
| Audio | Per-ayah recitation from the Quran.com recitation catalogue: 12 verified reciters, continuous playback through the surah, repeat ayah, speed 0.75x-2x, volume, previous/next ayah, fixed bottom player |
| PWA | Installable manifest + service worker: app shell precached, visited pages available offline with an offline fallback |
| Position | Last read position saved automatically in the browser and restored on the home page |
| Search | Search inside the Quran, diacritics and alef/ya spelling ignored, highlighted matches, instant results while typing |
| Mushaf page view | Page-framed reading view with surah banners, basmala and ayah rosettes |
| Prayer times | Astronomical calculation on the device (adhan), city picker, calculation-method picker, next-prayer ring and live countdown, Hijri + Gregorian dates, geolocation button |
| Adhkar | Hisn al-Muslim chapters (morning/evening, sleep, after prayer) served from the source, with the source's own counts |
| Hadith | HadeethEnc: text, grade, attribution and reference, with an honest empty state when the source is unavailable |
| Tafsir | 10 documented tafsir editions, per-ayah, never generated |
| Accounts and sync | Optional Google or email sign-in on Supabase; favourites, last position, per-surah progress, reading days and settings sync between devices, localStorage stays the source the UI reads |
| Language | Arabic RTL and English LTR, per-page metadata and `hreflang` alternates |
| SEO | Per-page metadata, sitemap (surahs + pages), robots |
| Tests | 9 automated tests over the Quran dataset and the Arabic search logic |

### Still to come (and shown honestly in the UI)

A Qibla page driven by the device compass and the admin dashboard are the
remaining pieces; `/[lang]/about` lists them as phases 6-8 with no fake buttons.
Nothing in the app shows a badge claiming a feature is unbuilt while its data
already exists, and no religious text is ever generated: every verse, hadith,
dua and tafsir passage comes from the documented source listed in
[docs/CONTENT-SOURCES.md](docs/CONTENT-SOURCES.md).

---

## Quick start

Requirements: Node.js 20+ (developed on Node 22).

```bash
npm install
cp .env.example .env.local     # optional: the app runs without any keys
npm run dev                    # http://localhost:3000  -> redirects to /ar
```

Other commands:

```bash
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # TypeScript, no emit
npm test           # dataset + search tests
npm run data:quran # re-download the Quran source payloads and rebuild the dataset
npm run data:audio # re-verify the reciter catalogue and per-ayah audio files
```

---

## Project structure

```
src/
  app/
    [lang]/                    # ar | en — the whole app is locale-scoped
      layout.tsx               # <html lang dir>, fonts, theme provider, header, footer
      page.tsx                 # home: hero, continue reading, prayer times, adhkar,
                               #       featured surahs, hadith, features
      quran/
        page.tsx               # surah / juz / hizb / page browser
        [surah]/page.tsx       # surah reader (server-rendered, ?ayah= deep link)
        juz/[juz]/page.tsx     # juz reader
        hizb/[hizb]/page.tsx   # hizb reader
        mushaf/[page]/page.tsx # mushaf page view (1..604)
      search/page.tsx          # Quran search (SSR for ?q=, live API afterwards)
      prayer-times/page.tsx    # full prayer-times page
      about/page.tsx           # sources + what works + phases
      account/page.tsx         # sign in, sync status, what syncs and what stays local
      design-system/page.tsx   # living style guide (tokens, type, components)
      tafsir | adhkar | hadith # content pages backed by their documented sources
    api/quran/search/route.ts  # read-only JSON search endpoint
    globals.css                # design tokens + Tailwind v4 theme
  components/
    auth/                      # auth provider (session + sync) and the account panel
    layout/                    # header, footer, theme + locale switches
    home/                      # hero, continue-reading, sections
    quran/                     # reader, reader shell, browser, mushaf view, search
    prayer/                    # prayer card with countdown ring
    ui/                        # button, card, badge
    brand/                     # logo mark
  lib/
    quran.ts                   # dataset access, spans, search, verse of the day (server)
    arabic.ts                  # diacritic-insensitive normalisation and match mapping
    prayer.ts                  # adhan wrapper, cities, calculation methods
    hijri.ts                   # Umm al-Qura Hijri formatting
    i18n.ts                    # ar/en dictionaries and locale helpers
    storage.ts                 # local-first persistence (position, bookmarks, prefs)
    supabase.ts                # browser Supabase client, null when env is absent
    sync.ts                    # pull -> merge -> push sync engine
    sync-merge.ts              # pure merge rules (unit tested)
    utils.ts                   # cn(), number formatting
  data/quran/
    quran.json                 # generated dataset (1.6 MB)
    PROVENANCE.json            # source URLs, counts, SHA-256 of the text
scripts/
  fetch-quran-source.mjs       # downloads the two source payloads into scripts/.cache
  build-quran-data.mjs         # validates + reshapes them into src/data/quran/quran.json
  screenshots.mjs              # headless-Chrome screenshots of the key screens
tests/
  quran-data.test.mjs          # dataset integrity
  arabic.test.mjs              # normalisation + match mapping
  sync-merge.test.mjs          # sync merge rules
supabase/migrations/
  0001_accounts_and_sync.sql   # accounts + sync tables, RLS policies
docs/
  ARCHITECTURE.md  DATABASE.md  DESIGN-SYSTEM.md  ROADMAP.md  CONTENT-SOURCES.md
```

---

## The Quran data pipeline

The Quran text is never authored or edited by hand or by a model.

```bash
npm run data:quran
```

1. `scripts/fetch-quran-source.mjs` downloads:
   - **Quran.com API v4** — the Uthmani text (KFGQPC / Madinah-mushaf rasm) and chapter metadata.
   - **AlQuran Cloud** — the Tanzil Uthmani text (used for cross-checking) plus the per-ayah page and juz references.
2. `scripts/build-quran-data.mjs` validates and reshapes:
   - 114 surahs, 6236 ayahs, per-surah counts equal to the chapter metadata;
   - no empty, missing or duplicated verse; every ayah has a page in 1..604 and a juz in 1..30;
   - all 604 pages, 30 juz and 60 hizb populated; every chapter's page range matches the provider metadata;
   - every verse is compared with the second provider at letter-skeleton level (6231 of 6236 identical; the remaining 5 differ only in known orthographic conventions, listed in `PROVENANCE.json`).
   - the build **fails** if any check does not hold.

Details, sources and the five orthographic differences: [docs/CONTENT-SOURCES.md](docs/CONTENT-SOURCES.md).

---

## Deploy

### Vercel (recommended)

1. Push the repository to GitHub.
2. In Vercel: **New Project → import the repo**. Framework is detected as Next.js; no build settings to change.
3. Environment variables:
   - `NEXT_PUBLIC_SITE_URL` — your production URL, used by metadata and the sitemap.
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — needed for accounts and sync; without them the app still runs, with the account page saying sync is off.
   - `SUPABASE_SERVICE_ROLE_KEY` — not used by the current build; server-only, never exposed to the browser.
4. Deploy. `/` redirects to `/ar`; `/en` serves the English interface.

### Deploying without a developer (step by step)

1. Create the GitHub repository first: github.com → **New repository** → name it `noor` → **Private** or **Public** → **do not** add a README, .gitignore or licence → **Create repository**.
2. Push this project to it (one command from the project folder, replacing `<your-username>`):
   `git remote add origin https://github.com/<your-username>/noor.git && git push -u origin main`
   GitHub asks for a username and password: the password is a personal access token, not your account password.
3. Create a Vercel account at vercel.com and sign in **with GitHub**.
4. In Vercel press **Add New → Project**, pick the `noor` repository, and press **Deploy**. Nothing else to fill in: the framework is detected and there are no environment variables yet.
5. After a minute Vercel gives you a link like `noor-xxxx.vercel.app`. Open it; the site should load at `/ar`.
6. Every later push to `main` redeploys automatically. If a deploy fails, the build log shows the exact line; the project has no secrets, so the log is safe to share.

What you need before deploying: a GitHub account and a Vercel account. Nothing else: the site works without Supabase. To switch accounts and sync on, apply `supabase/migrations/0001_accounts_and_sync.sql` in the Supabase SQL editor, enable the Google provider if you want Google sign-in, and set the two public keys in Vercel → **Settings → Environment Variables** (never in the code). See [docs/DATABASE.md](docs/DATABASE.md).

### Any Node host

```bash
npm ci
npm run build
npm start        # PORT=8080 by default overrides
```

The Quran dataset is read from `src/data/quran/quran.json` at request time and is included in the deployment bundle through `outputFileTracingIncludes` in `next.config.ts`.

---

## Quality gates

```bash
npm run typecheck   # strict TypeScript
npm test            # 18 tests: dataset integrity, known verses, search, sync merges
npm run build       # production build
```

---

## Sources

- Quran text — [Quran.com API v4](https://api.quran.com) (Uthmani, KFGQPC / Madinah mushaf rasm)
- Page, juz and hizb references, plus cross-check text — [AlQuran Cloud](https://alquran.cloud) / [Tanzil.net](https://www.tanzil.net)
- Prayer times — [adhan-js](https://github.com/batoulapps/adhan-js), computed locally
- Hijri dates — Umm al-Qura calendar through the platform ICU data

Nothing in this repository attributes a verse, hadith or tafsir to a source that is not listed here or in `docs/CONTENT-SOURCES.md`.
