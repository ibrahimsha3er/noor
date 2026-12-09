import reciterData from "@/data/audio/reciters.json";

export type Reciter = { id: number; nameAr: string; nameEn: string; style: string | null };

export type ReciterFile = Reciter & { verifiedSamples: Array<{ key: string; url: string }> };

/** Reciters whose per-ayah audio was verified when the dataset was built. */
export const RECITERS: Reciter[] = (reciterData.reciters as ReciterFile[]).map(({ verifiedSamples: _samples, ...reciter }) => reciter);

export const AUDIO_SOURCE = reciterData.source;

/**
 * Asks the provider for the audio file of one ayah. The URL always comes from the
 * API response — the app never builds an audio path itself.
 */
/** Normalises a provider path into an absolute file URL. */
export function absoluteAudioUrl(url: string): string {
  if (url.startsWith("//")) return `https:${url}`;
  if (url.startsWith("http")) return url;
  return `https://verses.quran.com/${url}`;
}

export async function resolveAyahAudio(recitationId: number, surah: number, ayah: number): Promise<string | null> {
  const url = `https://api.quran.com/api/v4/recitations/${recitationId}/by_ayah/${surah}:${ayah}`;
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "NOOR/1.0" },
    next: { revalidate: 86_400 },
  });
  if (!response.ok) return null;

  const data = (await response.json()) as { audio_files?: Array<{ url?: string }> };
  const file = data.audio_files?.[0]?.url;
  if (!file) return null;
  return absoluteAudioUrl(file);
}

/**
 * Resolves every ayah file of one surah for a reciter, paged through the provider.
 * Used by the offline download, so the client never builds an audio path itself.
 */
export async function resolveSurahAudio(
  recitationId: number,
  surah: number,
): Promise<Array<{ ayah: number; url: string }>> {
  const files: Array<{ ayah: number; url: string }> = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= 12) {
    const url = `https://api.quran.com/api/v4/recitations/${recitationId}/by_chapter/${surah}?per_page=50&page=${page}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "NOOR/1.0" },
      next: { revalidate: 86_400 },
    });
    if (!response.ok) break;

    const data = (await response.json()) as {
      audio_files?: Array<{ verse_key?: string; url?: string }>;
      pagination?: { total_pages?: number };
    };
    totalPages = data.pagination?.total_pages ?? 1;

    for (const file of data.audio_files ?? []) {
      const ayah = Number(file.verse_key?.split(":")[1]);
      if (!Number.isInteger(ayah) || !file.url) continue;
      files.push({ ayah, url: absoluteAudioUrl(file.url) });
    }
    page += 1;
  }

  return files.sort((a, b) => a.ayah - b.ayah);
}
