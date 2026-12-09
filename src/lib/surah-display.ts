/**
 * Display-only Arabic surah names.
 *
 * The mushaf data (src/data/quran/quran.json) keeps the surah names exactly as
 * the source delivers them, and the mushaf view keeps rendering those. In the
 * app UI we show the everyday Egyptian spelling of six names instead, which is
 * a naming choice for the interface, not a claim about the rasm.
 */
const DISPLAY_AR: Record<number, string> = {
  14: "إبراهيم",
  34: "سبأ",
  76: "الإنسان",
  78: "النبأ",
  82: "الانفطار",
  84: "الانشقاق",
};

/** The name to show in the UI for a surah; falls back to the source name. */
export function surahDisplayName(number: number, source: string): string {
  return DISPLAY_AR[number] ?? source;
}
