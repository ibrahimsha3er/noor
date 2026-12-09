import adhkarData from "@/data/adhkar/adhkar.json";
import { containsArabic } from "@/lib/arabic";
import provenance from "@/data/adhkar/PROVENANCE.json";

export type Dhikr = { id: number; text: string; repeat: number; audio: string | null };
export type AdhkarChapter = { id: number; title: string; items: Dhikr[] };

export const ADHKAR_PROVENANCE = provenance;
export const ADHKAR_CHAPTERS: AdhkarChapter[] = adhkarData as AdhkarChapter[];

export function getAdhkarChapter(id: number): AdhkarChapter | undefined {
  return ADHKAR_CHAPTERS.find((chapter) => chapter.id === id);
}

export function adhkarTotals(): { chapters: number; items: number } {
  return {
    chapters: ADHKAR_CHAPTERS.length,
    items: ADHKAR_CHAPTERS.reduce((sum, chapter) => sum + chapter.items.length, 0),
  };
}

export type AdhkarHit = { chapterId: number; chapterTitle: string; text: string };

/** Diacritic-insensitive search over the stored adhkar text. */
export function searchAdhkar(query: string, limit = 8): AdhkarHit[] {
  const hits: AdhkarHit[] = [];
  for (const chapter of ADHKAR_CHAPTERS) {
    for (const item of chapter.items) {
      if (containsArabic(item.text, query)) {
        hits.push({ chapterId: chapter.id, chapterTitle: chapter.title, text: item.text });
        if (hits.length >= limit) return hits;
      }
    }
  }
  return hits;
}
