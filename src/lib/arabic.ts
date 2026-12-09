/**
 * Text helpers for Quran search.
 *
 * Arabic script carries diacritics, Quranic annotation marks and several
 * orthographic variants of the same letter. A reader typing "الرحمن" must find
 * "ٱلرَّحْمَٰنِ", so search compares a normalized skeleton while the display
 * keeps the original Uthmani text untouched.
 */

const DROPPED = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF\u200C\u200D]/;

const LETTER_MAP: Record<string, string> = {
  أ: "ا",
  إ: "ا",
  آ: "ا",
  ٱ: "ا",
  ى: "ي",
  ئ: "ي",
  ؤ: "و",
  ة: "ه",
};

export type NormalizedText = { text: string; map: number[] };

/** Normalizes a string and keeps, for each output character, its index in the input. */
export function normalizeWithMap(input: string): NormalizedText {
  let text = "";
  const map: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (DROPPED.test(ch)) continue;
    const mapped = LETTER_MAP[ch] ?? ch;
    text += mapped;
    map.push(i);
  }
  return { text, map };
}

export function normalizeArabic(input: string): string {
  return normalizeWithMap(input).text.replace(/\s+/g, " ").trim();
}

export type Match = { before: string; match: string; after: string };

/**
 * Finds `query` inside `text` ignoring diacritics and letter variants, and
 * returns the original (Uthmani) text split around the match.
 */
export function findMatch(text: string, query: string): Match | null {
  const needle = normalizeArabic(query);
  if (needle.length < 2) return null;
  const { text: haystack, map } = normalizeWithMap(text);
  const at = haystack.indexOf(needle);
  if (at === -1) return null;
  const start = map[at];
  const end = map[at + needle.length - 1] + 1;
  return { before: text.slice(0, start), match: text.slice(start, end), after: text.slice(end) };
}

/** True when the normalized text contains the normalized query. */
export function containsArabic(text: string, query: string): boolean {
  const needle = normalizeArabic(query);
  if (!needle) return false;
  return normalizeArabic(text).includes(needle);
}
