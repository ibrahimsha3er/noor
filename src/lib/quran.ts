import fs from "node:fs";
import path from "node:path";
import { findMatch, normalizeArabic, type Match } from "./arabic";
import { surahDisplayName } from "./surah-display";

export type Ayah = {
  /** ayah number inside the surah (1..ayahCount) */
  i: number;
  /** Uthmani text, exactly as delivered by the source */
  t: string;
  /** mushaf page, 1..604 */
  p: number;
  /** juz, 1..30 */
  j: number;
  /** hizb, 1..60 */
  h: number;
  /** rub' al-hizb, 1..240 */
  q: number;
  /** present when the ayah carries a sajda */
  s?: 1;
};

export type RevelationType = "Meccan" | "Medinan";

export type Surah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: RevelationType;
  ayahCount: number;
  bismillahPre: boolean;
  pages: [number, number];
  ayahs: Ayah[];
};

export type SurahMeta = Omit<Surah, "ayahs">;

export type Span = { surah: number; ayah: number; page: number };
export type Range = { number: number; start: Span; end: Span; ayahCount: number };

export type QuranData = { surahs: Surah[]; juz: Range[]; hizb: Range[]; pages: Range[] };

/** A verse lifted out of its surah, with everything the UI needs to render and link it. */
export type Verse = {
  surah: number;
  surahName: string;
  surahEnglishName: string;
  ayah: number;
  text: string;
  page: number;
  /** global ayah number, 1..6236 */
  number: number;
};

export type SearchHit = { verse: Verse; match: Match };

let cache: QuranData | null = null;

export function quran(): QuranData {
  if (!cache) {
    const file = path.join(process.cwd(), "src", "data", "quran", "quran.json");
    cache = JSON.parse(fs.readFileSync(file, "utf8")) as QuranData;
  }
  return cache;
}

let offsets: number[] | null = null;

function globalNumber(surah: number, ayah: number): number {
  if (!offsets) {
    offsets = [];
    let running = 0;
    for (const s of quran().surahs) {
      offsets.push(running);
      running += s.ayahCount;
    }
  }
  return (offsets[surah - 1] ?? 0) + ayah;
}

export function surahMetaList(): SurahMeta[] {
  return quran().surahs.map(({ ayahs: _ayahs, ...meta }) => meta);
}

export function getSurah(number: number): Surah | undefined {
  return quran().surahs.find((s) => s.number === number);
}

export function getRange(kind: "juz" | "hizb" | "page", number: number): Range | undefined {
  return quran()[kind === "page" ? "pages" : kind].find((r) => r.number === number);
}

export function toVerse(surah: Surah, ayah: Ayah): Verse {
  return {
    surah: surah.number,
    surahName: surahDisplayName(surah.number, surah.name),
    surahEnglishName: surah.englishName,
    ayah: ayah.i,
    text: ayah.t,
    page: ayah.p,
    number: globalNumber(surah.number, ayah.i),
  };
}

export function versesInSpan(start: Span, end: Span): Verse[] {
  const out: Verse[] = [];
  for (const surah of quran().surahs) {
    if (surah.number < start.surah || surah.number > end.surah) continue;
    const from = surah.number === start.surah ? start.ayah : 1;
    const to = surah.number === end.surah ? end.ayah : surah.ayahCount;
    for (const ayah of surah.ayahs) {
      if (ayah.i < from || ayah.i > to) continue;
      out.push(toVerse(surah, ayah));
    }
  }
  return out;
}

export function versesForJuz(n: number): Verse[] {
  const range = getRange("juz", n);
  return range ? versesInSpan(range.start, range.end) : [];
}

export function versesForHizb(n: number): Verse[] {
  const range = getRange("hizb", n);
  return range ? versesInSpan(range.start, range.end) : [];
}

export function versesForPage(n: number): Verse[] {
  const range = getRange("page", n);
  return range ? versesInSpan(range.start, range.end) : [];
}

export function getVerse(surah: number, ayah: number): Verse | undefined {
  const s = getSurah(surah);
  const a = s?.ayahs.find((x) => x.i === ayah);
  return s && a ? toVerse(s, a) : undefined;
}

export function surahVerses(number: number): Verse[] {
  const s = getSurah(number);
  return s ? s.ayahs.map((a) => toVerse(s, a)) : [];
}

export function totals() {
  const d = quran();
  return {
    surahs: d.surahs.length,
    ayahs: d.surahs.reduce((n, s) => n + s.ayahCount, 0),
    juz: d.juz.length,
    hizb: d.hizb.length,
    pages: d.pages.length,
  };
}

/** Full-text search over the bundled mushaf. Diacritics and letter variants are ignored. */
export function searchVerses(query: string, limit = 40): { total: number; hits: SearchHit[] } {
  const needle = normalizeArabic(query);
  if (needle.length < 2) return { total: 0, hits: [] };
  const hits: SearchHit[] = [];
  let total = 0;
  for (const surah of quran().surahs) {
    for (const ayah of surah.ayahs) {
      const match = findMatch(ayah.t, query);
      if (!match) continue;
      total++;
      if (hits.length < limit) hits.push({ verse: toVerse(surah, ayah), match });
    }
  }
  return { total, hits };
}

export function searchSurahs(query: string): SurahMeta[] {
  const needle = normalizeArabic(query).toLowerCase();
  if (!needle) return [];
  return surahMetaList().filter((s) => {
    if (String(s.number) === needle) return true;
    if (normalizeArabic(s.name).includes(needle)) return true;
    return s.englishName.toLowerCase().includes(needle) || s.englishNameTranslation.toLowerCase().includes(needle);
  });
}

/**
 * Verse of the day: the keys are curated, the text always comes from the dataset.
 * Rotates by day of the year so it is stable within a day and identical on server and client.
 */
const VERSE_OF_DAY_KEYS: Array<[number, number]> = [
  [2, 286],
  [39, 53],
  [94, 5],
  [65, 3],
  [13, 28],
  [3, 159],
  [40, 60],
  [24, 35],
  [7, 56],
  [55, 13],
  [2, 152],
  [57, 4],
];

export function verseOfDay(now = new Date()): Verse {
  const start = Date.UTC(now.getUTCFullYear(), 0, 1);
  const day = Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - start) / 86_400_000);
  const [surah, ayah] = VERSE_OF_DAY_KEYS[day % VERSE_OF_DAY_KEYS.length];
  const verse = getVerse(surah, ayah);
  if (!verse) throw new Error(`verse of the day key ${surah}:${ayah} is missing from the dataset`);
  return verse;
}

/** Surahs the home page features. Numbers only; everything else is read from the dataset. */
export const FEATURED_SURAHS = [1, 18, 36, 55, 56, 67, 78, 112];

export const POPULAR_AYAH_KEYS: Array<[number, number]> = [
  [1, 1],
  [2, 255],
  [18, 10],
  [36, 1],
  [55, 1],
  [112, 1],
];
