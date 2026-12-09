import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { quran } from "@/lib/quran";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const data = quran();
  const entries: MetadataRoute.Sitemap = [];

  for (const lang of locales) {
    entries.push({ url: `${base}/${lang}`, changeFrequency: "weekly", priority: 1 });
    for (const path of ["quran", "search", "prayer-times", "about", "tafsir", "adhkar", "hadith"]) {
      entries.push({ url: `${base}/${lang}/${path}`, changeFrequency: "weekly", priority: 0.8 });
    }
    for (const surah of data.surahs) {
      entries.push({ url: `${base}/${lang}/quran/${surah.number}`, changeFrequency: "monthly", priority: 0.7 });
    }
    for (const page of data.pages) {
      entries.push({ url: `${base}/${lang}/quran/mushaf/${page.number}`, changeFrequency: "yearly", priority: 0.5 });
    }
  }

  return entries;
}
