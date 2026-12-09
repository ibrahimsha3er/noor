# Architecture

## 1. Goals and constraints

- **Correct before beautiful.** No religious text may be produced by the app or by a model. Every Quranic string comes from a documented provider and is machine-checked at build time.
- **Readable on a weak phone.** The reader is server-rendered; the Quran text never travels to the browser as a 1.6 MB JSON bundle.
- **Works without an account.** Reading position, bookmarks and preferences are local-first. Accounts (phase 7) add sync, not access.
- **Two languages, two directions.** Arabic RTL and English LTR share one component tree; direction is a document-level property, not a per-component fork.
- **Everything visible works.** Unbuilt sections say so in place instead of showing dead buttons.

## 2. Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19 | Server components for data-heavy reading pages, route-level metadata, static + dynamic mix |
| Language | TypeScript (strict) | The dataset and the reader share shapes; strict types catch numbering mistakes |
| Styling | Tailwind CSS v4 + CSS custom properties | Tokens live in CSS so light/dark are one class swap, no runtime theming JS |
| UI primitives | Hand-rolled `ui/*` in the shadcn idiom (cva + tailwind-merge) | No component-library lock-in; every component is 30-80 lines and readable |
| Icons | lucide-react | Consistent 1.7-1.9px stroke set |
| Fonts | `next/font` — IBM Plex Sans Arabic, Inter, Amiri Quran | Self-hosted at build, no layout shift, no third-party request at runtime |
| Prayer times | `adhan` | Real astronomy on the device; no API key, no rate limit, no outage |
| Hijri dates | ICU `islamic-umalqura` via `Intl` | No hardcoded month-length table |
| Data (now) | Bundled JSON + in-process cache | The mushaf is immutable; a database round-trip per page would only add latency |
| Data (phase 6) | Supabase Postgres + RLS | User data, content review workflow, admin |
| Deploy | Vercel | Zero-config Next.js, edge cache for static routes |

## 3. Runtime shape

```
Browser
  │  GET /ar/quran/2?ayah=255
  ▼
Next.js server (RSC)
  ├─ [lang]/layout.tsx        fonts, theme provider, header/footer, <html dir>
  ├─ quran/[surah]/page.tsx   server component
  │    └─ lib/quran.ts        reads src/data/quran/quran.json once per process (module cache)
  │    └─ <ReaderShell>       server component: title, meta, prev/next
  │         └─ <Reader>       "use client": toolbar, ayah cards, bookmarks, scroll tracking
  ▼
HTML + RSC payload  ──►  hydration of the reader island only
```

Only three parts of the reader are client components: `Reader`, `PrayerCard` and `QuranSearch`. Everything else ships as HTML.

### Why the Quran text is not in a database (yet)

- It is immutable and identical for every user, so it belongs in the build, not in a row store.
- Server rendering reads it from a process-level cache: one `readFile` per server instance.
- The admin panel (phase 7) manages **tafsir, hadith, adhkar and review state** — content that changes — not the mushaf text. If a surah-level metadata correction is ever needed, it is a new build of the dataset with a new hash in `PROVENANCE.json`.

## 4. Routes

| Route | Rendering | Purpose |
| --- | --- | --- |
| `/` | redirect | → `/ar` |
| `/[lang]` | static | Home: hero, continue reading, prayer times, adhkar, featured surahs, hadith, features |
| `/[lang]/quran` | static | Surah / juz / hizb / page browser (client tabs over server-provided indexes) |
| `/[lang]/quran/[surah]` | dynamic | Surah reader, `?ayah=` deep link |
| `/[lang]/quran/juz/[juz]` | dynamic | Juz reader (1..30) |
| `/[lang]/quran/hizb/[hizb]` | dynamic | Hizb reader (1..60) |
| `/[lang]/quran/mushaf/[page]` | dynamic | Page view (1..604) |
| `/[lang]/search` | dynamic | Quran search; SSR for `?q=`, live API afterwards |
| `/[lang]/prayer-times` | static | Full prayer-times page |
| `/[lang]/about` | static | Sources, what works, phases |
| `/[lang]/design-system` | static | Living style guide |
| `/[lang]/tafsir`, `/adhkar`, `/hadith` | static | Honest status pages (no content yet) |
| `/api/quran/search` | route handler | Read-only JSON search, cacheable |
| `/sitemap.xml`, `/robots.txt` | static | SEO |

`juz`, `hizb` and `mushaf` are static segments, so they win over `[surah]` — `/quran/juz/3` never resolves to a surah.

## 5. Data layer

`src/lib/quran.ts` (server only):

- `quran()` — parses `quran.json` once per process and caches it.
- `surahVerses`, `versesForJuz`, `versesForHizb`, `versesForPage` — build `Verse` objects (surah name, ayah, page, global number) for the range.
- `searchVerses` — linear scan over 6236 normalized verses (~2 ms), returning the match position mapped back to the original Uthmani text.
- `verseOfDay` — curated verse keys, text always from the dataset, rotated by day so server and client agree.

`src/lib/arabic.ts`:

- `normalizeWithMap` strips diacritics/Quranic marks and folds alef/ya/ta-marbuta variants **while keeping an index map** into the original string.
- `findMatch` finds the normalized query and returns `{ before, match, after }` sliced from the original text, so highlights never mangle the script.

## 6. State

| State | Where | Lifetime |
| --- | --- | --- |
| Theme (light/dark/system) | `next-themes`, `localStorage` | Per device |
| Locale | URL segment `/ar` or `/en` | Per link |
| Last read position | `localStorage` `noor:last-read` | Per device, synced in phase 7 |
| Bookmarks | `localStorage` `noor:bookmarks` (max 200) | Per device, synced in phase 7 |
| Reader preferences | `localStorage` `noor:reader-prefs` | Per device |
| City + calculation method | `localStorage` `noor:city`, `noor:method` | Per device |
| Active ayah, focus mode, toolbar | Component state | Session |

Cross-component updates use a `noor:storage` custom event, so the home page's "continue reading" card updates when the reader saves a position in another tab.

## 7. Internationalisation

- One component tree, two dictionaries (`src/lib/i18n.ts`), typed keys (`DictKey`) so a missing string is a TypeScript error.
- `dir` is set on `<html>` from the locale; layout uses logical properties (`ms-`, `me-`, `start-`, `end-`) so nothing needs mirroring.
- Language switch rewrites the first path segment and keeps the rest of the route.
- Per-locale `generateMetadata` plus `alternates.languages` for `hreflang`.

## 8. Performance

- Quran text never enters a client bundle; the reader receives only the verses of the current surah/page as props.
- Static where possible: home, index, about, prayer times, status pages.
- `next/font` self-hosts all three families; no runtime font request.
- Search is an in-memory scan behind a cacheable GET route, not a client-side 1.6 MB index.
- `outputFileTracingIncludes` keeps the dataset in the deployment bundle without shipping it to the browser.

## 9. Security

- No secrets are read by client code; `.env.example` documents the Supabase keys for phase 6+.
- The only API route is read-only, caps the query length and result count, and sets a cache header.
- Phase 6 database work is written with RLS from the start (`supabase/migrations/0001_init.sql`): user rows are owner-only, published content is world-readable, drafts are editor-only, admin actions are logged.
- Admin authorisation is server-side role checks (`profiles.role`), never a hidden URL.

## 10. Testing

| Test | Covers |
| --- | --- |
| `tests/quran-data.test.mjs` | 114/6236 shape, per-surah counts, page/juz/hizb ranges, index totals, no duplicates, known verses (1:1, 2:1, 2:255), basmala flags |
| `tests/arabic.test.mjs` | normalisation, diacritic-insensitive search, match mapping back to the Uthmani slice, short-query guard |

Run with `npm test` (Node's built-in runner with TypeScript type stripping for the library import).

## 11. Decisions and their reasons

1. **Quran.com as the text source, AlQuran Cloud for structure.** Quran.com serves the KFGQPC rasm the Madinah mushaf uses; AlQuran Cloud exposes per-ayah page and juz references in one call. Both are compared on every build.
2. **Bundled dataset, not a fetch at runtime.** A reader must work on a bad connection and must not depend on a third party's uptime. The dataset is regenerated by a script, not edited by hand.
3. **Server-rendered reader with a small client island.** Keeps the mushaf out of the JS bundle while still allowing font size, night mode, bookmarks and scroll tracking.
4. **Prayer times on the device.** `adhan` removes an API dependency and respects the user's chosen method; the only permission asked is geolocation, and only on click.
5. **Honest empty states over demo content.** A wrong hadith or tafsir is worse than an empty section, so unbuilt sections describe their phase and their future source.
