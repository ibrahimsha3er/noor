# Content sources and how they are verified

This file is the contract for religious content in NOOR. If a text is not covered here, it does not ship.

## 1. Quran text (shipped)

| Field | Value |
| --- | --- |
| Provider | Quran.com API v4 |
| Endpoint | `https://api.quran.com/api/v4/verses/by_chapter/{n}?fields=text_uthmani,hizb_number,rub_el_hizb_number,sajdah_number` |
| Edition | Uthmani — KFGQPC / Madinah-mushaf rasm as served by Quran.com |
| Coverage | 114 surahs, 6236 ayahs |
| Cross-check | AlQuran Cloud `quran-uthmani` edition (Tanzil.net Uthmani text) |
| Structure | AlQuran Cloud per-ayah `page` (1–604) and `juz` (1–30); chapter page ranges cross-checked against Quran.com `/chapters` |
| Build date + hash | `src/data/quran/PROVENANCE.json` (`generatedAt`, `textSha256`) |

### What "verified" means here

`scripts/build-quran-data.mjs` refuses to write the dataset unless all of these hold:

1. exactly 114 chapters and 6236 verses;
2. each chapter's verse count equals the provider's `verses_count`;
3. no empty text, no duplicate verse number, no gaps in `numberInSurah`;
4. every verse has a page in 1..604, a juz in 1..30 and a hizb in 1..60;
5. all 604 pages, 30 juz and 60 hizb contain verses, and the juz/hizb totals each sum to 6236;
6. every chapter's first and last page match the provider metadata;
7. every verse matches the second provider's text at **letter-skeleton** level (all diacritics, Quranic marks, tatweel and hamza-seat variants removed).

### The five known orthographic differences

Comparing the two editions letter-skeleton-by-letter-skeleton, 6231 of 6236 verses are identical. Five differ only in spelling conventions, not in words:

| Verse | Difference |
| --- | --- |
| 2:181 | `بعدما` vs `بعد ما` (word spacing) |
| 8:6 | `بعدما` vs `بعد ما` |
| 12:39 | KFGQPC `صَىٰحِبَىِ` vs Tanzil `صَاحِبَيِ` (alef-maqsura form) |
| 12:41 | same as 12:39 |
| 13:37 | `بعدما` vs `بعد ما` |

We ship the Quran.com (KFGQPC) form, because the project asks for the Madinah mushaf, and the five are recorded in `PROVENANCE.json` so the difference is never silent.

### Also verified

- Al-Fatiha 1:1 is the basmala; Al-Baqarah 2:1 is the disjoint letters only (the basmala is not part of verse 1);
- At-Tawbah (9) and Al-Fatiha (1) carry `bismillahPre: false`; all other surahs carry `true`;
- 2:255 contains `الله لا إله إلا هو الحي القيوم` after normalisation;
- `tests/quran-data.test.mjs` re-runs the structural checks on every `npm test`.

### Licensing note

Tanzil.net distributes its Quran text under the Tanzil Quran Text licence (verbatim copying permitted, no modification). Quran.com's Uthmani text is served by their public API for reuse. Before commercial launch, confirm the current terms of both providers and record them here.

## 2. Tafsir (shipped)

**التفسير الميسر** (King Fahd Complex, id 16) for Arabic and **تفسير ابن كثير** (abridged, id 169) for English, both read live from the Quran.com tafsir endpoint:

| Field | Value |
| --- | --- |
| Catalogue | `https://api.quran.com/api/v4/resources/tafsirs?language=ar` |
| Text | `https://api.quran.com/api/v4/tafsirs/{id}/by_ayah/{surah}:{ayah}` |
| Stored copy | `src/data/tafsir/sources.json` — source list, author, language, and the character count of three verified sample ayahs per source |
| Shown in the UI | The book name and author above every passage; nothing is stored, shortened or paraphrased |

`/tafsir` fetches the passage at request time. When the provider is unreachable the page says so instead of showing a substitute text.

## 3. Hadith (shipped)

Live from **HadeethEnc** (IslamHouse.com), which returns each hadith with its narrator, its grade, its explanation and its reference:

| Field | Value |
| --- | --- |
| API | `https://hadeethenc.com/api/v1` — `categories/list`, `hadeeths/list`, `hadeeths/one` |
| Shown in the UI | Text, intro, attribution, grade, explanation, hints and reference, exactly as the source returns them |
| Grading | Taken from the source's `grade` field, never inferred by us |
| Empty result | The page shows the source's own empty state; no hadith is ever generated or substituted |

Responses are cached for 24 hours (`next: { revalidate: 86400 }`).

## 4. Adhkar and duas (shipped)

**حصن المسلم** (Hisn al-Muslim) by Sa'id b. Ali b. Wahf al-Qahtani, fetched once from the publisher's official API (`https://www.hisnmuslim.com/api/ar/`) and bundled as `src/data/adhkar/adhkar.json`:

- 127 chapters, 261 items, with the repeat count and the reference the source gives for each dhikr;
- the Arabic text is byte-identical to the source; chapters with no usable text are dropped rather than shown empty;
- `src/data/adhkar/PROVENANCE.json` records the work, author, publisher, endpoints, counts and a SHA-256 of the text;
- audio links are the source's own files, upgraded to https only.

## 5. Audio (not shipped yet — phase 4)

Planned: per-ayah and per-surah recitations from a provider whose terms allow hotlinking or mirroring, stored with reciter name, riwayah and licence. No audio URL will be guessed or generated; the player will be wired to a verified manifest.

## 6. Surah names in the interface

The Quran text and the surah names are stored byte-identical to the source in `src/data/quran/quran.json`, and the mushaf view (`/{lang}/quran/mushaf/[page]`) keeps rendering those source names unchanged.

The app interface shows a display name for six surahs, in the spelling readers here expect:

| # | Source name | Display name |
|---|-------------|--------------|
| 14 | ابراهيم | إبراهيم |
| 34 | سبإ | سبأ |
| 76 | الانسان | الإنسان |
| 78 | النبإ | النبأ |
| 82 | الإنفطار | الانفطار |
| 84 | الإنشقاق | الانشقاق |

The mapping lives in `src/lib/surah-display.ts` and is applied where a surah is named as part of the app (surah grid, search, the reader heading, continue reading, audio labels, bookmark names). It is interface naming, not a claim about the rasm: no ayah text, and no surah name inside the mushaf view, is ever rewritten.

## 7. What we will never do

- write, paraphrase or "improve" Quranic text;
- generate hadith, tafsir, adhkar or duas;
- show a hadith grading we did not read from a source;
- attribute a tafsir to a scholar without a citable edition;
- present generated text as revelation or as an authenticated narration.
