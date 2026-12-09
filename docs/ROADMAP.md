# Roadmap

Phases are shown to the reader on `/[lang]/about`, which lists what works now and
what is still to come. This file is the engineering view.

| # | Phase | Status |
| --- | --- | --- |
| 1 | Foundation: Next.js app, design tokens, ar/en RTL + LTR, header, footer, themes | Done |
| 2 | Quran text pipeline: two sources, machine-verified dataset, provenance | Done |
| 3 | Reader: surah / juz / hizb / mushaf pages, font controls, night mode, bookmarks, copy and share, search | Done |
| 4 | Audio: 12 verified reciters, continuous playback, repeat, speed, offline downloads, PWA | Done |
| 5 | Content: tafsir (10 documented sources), adhkar (Hisn al-Muslim), hadith (HadeethEnc) | Done |
| 6 | Sync: Supabase tables, RLS, local-first merge engine | Code complete, needs the migration applied to the project |
| 7 | Accounts: Google and email sign-in, account page, sync status | Code complete; Google provider must be enabled in Supabase |
| 8 | Prayer times polish, Qibla page with device compass, admin dashboard | Not started |

## Phase 6/7 notes

- The app never requires an account. Without Supabase env vars the account page
  says sync is off and everything keeps working from localStorage.
- The Google button only appears when the project reports the provider as
  enabled (`/auth/v1/settings`), so it is never a decorative button.
- Email sign-in is a magic link (`signInWithOtp`). Supabase's built-in SMTP is
  rate limited; a custom SMTP provider is needed before real traffic.
- `SUPABASE_SERVICE_ROLE_KEY` is not used by the current build: nothing needs
  server-side admin access yet.
