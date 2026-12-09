# Security posture

Short and factual. Everything here is checked in the code, not aspirational.

## Response headers

Set on every response in `next.config.ts`:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | see below |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), payment=(), geolocation=(self)` |
| `Cross-Origin-Opener-Policy` | `same-origin` |

## The CSP is a deliberate choice: `script-src 'self' 'unsafe-inline'`

NOOR is static content. All 36 routes are prerendered at build time and served from
the edge cache with `s-maxage=86400`. A nonce-based CSP is incompatible with that:
a prerendered HTML file cannot carry a nonce that changes on every response, so
using one forces every page to render per request (verified: with a nonce CSP and
prerendered pages the browser blocks every route chunk and hydration dies; with
`dynamic = "force-dynamic"` it works but pages stop being prerendered, warm TTFB
moves from an edge cache hit to 9-60ms of server render per request).

So the trade is made on purpose: keep prerendering, accept `'unsafe-inline'` for
scripts. The rest of the policy is tight — `default-src 'self'`, no third-party
scripts at all, `connect-src` limited to Quran.com, HadeethEnc and Supabase,
`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`.

**If a nonce is ever needed** (for example the day the app takes user-generated
HTML), the route is: `src/middleware.ts` issuing a per-request nonce, the CSP sent
on the `content-security-policy` request header so Next stamps its own scripts,
the nonce passed to `next-themes` (`<ThemeProvider nonce={nonce}>`) because it
writes an inline pre-paint script, and `export const dynamic = "force-dynamic"` on
the locale layout. That combination was built and verified to produce zero CSP
violations; it was rejected for the prerender cost above.

## Other choices worth knowing

- **No secrets in the client.** Only `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` ship to the browser. The service role key is
  documented as server-only and is not used by the current build.
- **Supabase RLS.** Every `noor_*` table has row level security on, with an owner
  policy (`auth.uid() = user_id`) for select, insert, update and delete. See
  `supabase/migrations/0001_accounts_and_sync.sql`.
- **Read-only public endpoints.** `/api/quran/search` caps the query at 120
  characters and the result set at 24; `/api/quran/audio` validates the reciter,
  the surah (1-114) and the ayah (1-286) before calling the provider.
- **External links** carry `rel="noreferrer noopener"` and open in a new tab.
- **User data stays local by default.** Bookmarks, reading position and settings
  live in `localStorage`; nothing leaves the device unless the reader signs in.
