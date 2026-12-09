# Design system

> Modern & premium Islamic design: deep emerald, dark navy, soft cream, muted gold. Calm, not decorated; geometry used at very low contrast.

## 1. Principles

1. **The text is the interface.** Chrome recedes; the Quran line gets the largest type and the calmest surface on the page.
2. **One motif.** An eight-fold star (rub' al-hizb) drawn from two overlapping squares. It appears in the logo, the surah number chips and the background pattern at 6-16% opacity. Nothing else is ornamental.
3. **Gold is a signal, not a fill.** Gold marks the next prayer, the active ayah, the basmilla and the section eyebrows. It is never a large background.
4. **Two surfaces only.** Page background and one raised card. Depth comes from a single hairline border plus a soft shadow.
5. **Nothing jumps.** Motion is limited to a 600 ms fade-up on first paint and colour/width transitions under 300 ms.

## 2. Colour tokens

Defined once in `src/app/globals.css` as CSS variables, exposed to Tailwind through `@theme inline`. Every component uses the token, never a hex.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--background` | `#FBF8F1` soft cream | `#05121B` deep navy | Page |
| `--surface` | `#FFFFFF` | `#0A1D28` | Cards |
| `--surface-2` | `#F4EFE2` | `#0F2836` | Insets, chips, progress tracks |
| `--foreground` | `#0C1D28` ink | `#F1EBDC` cream | Text |
| `--muted` | `#5C6B68` | `#9DB0AB` | Secondary text |
| `--border` | `#E7DFCC` | `#1A3441` | Hairlines |
| `--primary` | `#0E4F3C` deep emerald | `#2A8A68` | Primary actions, active nav |
| `--gold` | `#B28A41` muted gold | `#D3AD63` | Accent, next prayer, active ayah |
| `--navy` | `#0A1A2B` | `#04101A` | Hero gradient base |

The hero keeps its own deep emerald-to-navy gradient in both themes, with cream text, so the landing page has the same identity day and night.

Contrast: body text on background is ≥ 12:1; muted text on background is ≥ 4.6:1; gold on cream is only used for large or bold text and for icons, never for small body copy.

## 3. Typography

| Role | Family | Notes |
| --- | --- | --- |
| Arabic UI | IBM Plex Sans Arabic (300-700) | Naskh-informed, even colour at small sizes |
| Latin UI | Inter | Numbers, English names, code |
| Quran | Amiri Quran | Uthmani Quranic script with Quranic marks; used **only** for Quranic text and basmala |

Scale (rem): `12 / 13 / 14 / 15 / 17 / 19 / 22 / 26 / 34 / 44`. Headings are 600 weight with `-0.01em` tracking; the Arabic display heading uses `text-wrap: balance`.

Quran text sizing is user-controlled: `--reader-size` 20-46 px and `--reader-leading` 1.6-3.2, both persisted per device. Defaults: 30 px / 2.1.

## 4. Shape, spacing, elevation

- Radii: cards `1.25rem`, controls `9999px` (pills), small chips `0.75rem`, hero card `1.75rem`.
- Spacing: 4 px base; sections separated by `space-y-20`; card padding 16-24 px.
- Elevation: `0 1px 2px rgb(0 0 0 / .04), 0 12px 30px -18px rgb(0 0 0 / .18)`. No shadow stacks, no glow.

## 5. Components

| Component | File | Notes |
| --- | --- | --- |
| Button | `components/ui/button.tsx` | `primary`, `gold`, `outline`, `soft`, `ghost`, `link`; sizes `sm/md/lg/icon` |
| Card | `components/ui/card.tsx` | `surface-card` utility: surface + hairline + radius + shadow |
| Badge | `components/ui/card.tsx` | `gold`, `emerald`, `muted` tones |
| Logo | `components/brand/logo.tsx` | Eight-fold star; `BrandMark` pairs it with نور / NOOR |
| Header | `components/layout/site-header.tsx` | Sticky, blurred, 7 nav items, search, theme and locale switches, mobile sheet |
| Prayer card | `components/prayer/prayer-card.tsx` | Ring progress between prayers, countdown, six time chips, city + method pickers |
| Reader | `components/quran/reader.tsx` | Toolbar (size, leading, night, focus, jump), ayah cards with bookmark/copy/share, progress bar |
| Mushaf view | `components/quran/mushaf-view.tsx` | Paper frame, surah banners, basmala, ayah rosettes |
| Quran browser | `components/quran/quran-browser.tsx` | Surah / juz / hizb / page tabs with surah filter |
| Search | `components/quran/quran-search.tsx` | Debounced live results, highlighted match |

## 6. Pattern usage

`.pattern-islamic` is a 96 px tile of the eight-fold star, stroke `--gold`, used at 6-16% opacity, always masked with `.pattern-fade` when it sits behind text. It is decorative and `aria-hidden`.

## 7. RTL and LTR

- Direction lives on `<html dir>`; components never assume a side.
- All spacing uses logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`).
- Icons that carry direction (arrows, "next") flip per locale at the call site.
- Numbers are formatted with `Intl.NumberFormat`: Arabic-Indic in `ar`, Latin in `en`. The prayer clock uses tabular figures so the countdown does not shift.
- The language switch rewrites the first path segment and keeps the rest of the route.

## 8. Dark mode

- Class-based (`next-themes`, `attribute="class"`), default `system`.
- Only tokens change; no component has a dark-specific layout.
- The reader has a third state on purpose: **night reading** (`reader-night`) gives a warm near-black paper for long reading, independent of the site theme.
- The mushaf page has a paper treatment in both themes: cream `#F8F1DE` in light, deep warm `#101A16` in dark, so it always reads as a printed page.

## 9. Accessibility

- Every control is a real `button`, `a`, `input` or `select`; icon-only controls carry `aria-label` and `title`.
- Focus ring: 2 px `--ring` with 2 px offset, never removed.
- Skip link to `#main` on every page.
- `aria-pressed` on toggles (theme, night, focus, bookmark), `aria-current="page"` on nav.
- Search results and toasts are text, not colour-only signals.
- Minimum target 32 px; 44 px for primary actions on touch.

## 10. Motion

- First paint: `animate-fade-up` (600 ms, cubic-bezier(.22,1,.36,1)), hero second column delayed 120 ms.
- Hover: `transition-colors` / `translate-y-0.5` under 200 ms.
- The prayer ring animates `stroke-dashoffset` over 700 ms; the countdown ticks once per second with tabular figures.
- `prefers-reduced-motion` is respected by the browser for CSS transitions; no JS animation loops exist.

## 11. Do / don't

- Do keep one gold accent per screen area.
- Do let the ayah text be the largest thing on a reader page.
- Don't put a pattern behind text without the mask.
- Don't introduce a second accent colour, gradient button or drop shadow stack.
- Don't use the Quran font for UI labels; it is reserved for Quranic text and basmala.
