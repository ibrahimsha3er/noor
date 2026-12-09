import sourcesData from "@/data/tafsir/sources.json";

export type TafsirSource = {
  id: number;
  name: string;
  originalName: string;
  author: string;
  language: string;
};

type SourceFile = TafsirSource & { verifiedSamples: Array<{ key: string; chars: number }> };

export const TAFSIR_PROVENANCE = sourcesData.source;

export const TAFSIR_SOURCES: TafsirSource[] = (sourcesData.sources as SourceFile[]).map(
  ({ verifiedSamples: _samples, ...source }) => source,
);

/** Al-Muyassar for Arabic, Ibn Kathir (abridged) for English. */
export const DEFAULT_TAFSIR: Record<string, number> = { ar: 16, en: 169 };

export function sourcesFor(lang: string): TafsirSource[] {
  const wanted = lang === "ar" ? "arabic" : "english";
  const list = TAFSIR_SOURCES.filter((source) => source.language === wanted);
  return list.length ? list : TAFSIR_SOURCES;
}

export function findTafsirSource(id: number, lang: string): TafsirSource | null {
  const list = sourcesFor(lang);
  return list.find((source) => source.id === id) ?? list[0] ?? null;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

/**
 * The provider returns tafsir bodies as light HTML. We keep the words exactly as
 * delivered and only turn block boundaries into paragraphs.
 */
export function toParagraphs(html: string): string[] {
  const withBreaks = html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n\n")
    .replace(/<[^>]+>/g, "");
  const decoded = withBreaks.replace(/&[a-z#0-9]+;/gi, (match) => ENTITIES[match] ?? match);
  return decoded
    .split(/\n{2,}/)
    .map((part) => part.replace(/[ \t]+/g, " ").trim())
    .filter((part) => part.length > 0);
}

export type TafsirResult = {
  source: TafsirSource;
  paragraphs: string[];
};

export async function getTafsir(sourceId: number, surah: number, ayah: number, lang: string): Promise<TafsirResult | null> {
  const source = findTafsirSource(sourceId, lang);
  if (!source) return null;

  const response = await fetch(`https://api.quran.com/api/v4/tafsirs/${source.id}/by_ayah/${surah}:${ayah}`, {
    headers: { Accept: "application/json", "User-Agent": "NOOR/1.0" },
    next: { revalidate: 604_800 },
  });
  if (!response.ok) return null;

  const data = (await response.json()) as { tafsir?: { text?: string } };
  const paragraphs = toParagraphs(data.tafsir?.text ?? "");
  if (!paragraphs.length) return null;

  return { source, paragraphs };
}
