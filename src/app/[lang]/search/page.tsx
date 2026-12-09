import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { notFound } from "next/navigation";
import { QuranSearch, type SearchPayload } from "@/components/quran/quran-search";
import { getDict, isLocale } from "@/lib/i18n";
import { searchSurahs, searchVerses } from "@/lib/quran";
import { searchAdhkar } from "@/lib/adhkar";
import Link from "next/link";
import { surahDisplayName } from "@/lib/surah-display";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "ar" ? "البحث في القرآن" : "Search the Quran",
    description:
      lang === "ar"
        ? "ابحث في آيات القرآن الكريم دون تشكيل، مع نتائج مرتبة وروابط مباشرة."
        : "Search every verse of the Quran, diacritics ignored, with direct links.",
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { lang } = await params;
  const { q } = await searchParams;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  const query = (q ?? "").slice(0, 120).trim();
  const initial: SearchPayload =
    query.length >= 2
      ? (() => {
          const { total, hits } = searchVerses(query, 24);
          return {
            query,
            total,
            hits: hits.map((hit) => ({ ...hit.verse, match: hit.match })),
            surahs: searchSurahs(query)
              .slice(0, 6)
              .map((s) => ({ number: s.number, name: surahDisplayName(s.number, s.name), englishName: s.englishName, ayahCount: s.ayahCount })),
          };
        })()
      : { query, total: 0, hits: [], surahs: [] };

  const adhkar = query.length >= 2 ? searchAdhkar(query, 6) : [];

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <PageHero eyebrow={t["brand.name"]} title={t["search.title"]} className="mb-7" />
      <QuranSearch lang={lang} initial={initial} />
      {adhkar.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold">{t["search.adhkar"]}</h2>
          <ul className="mt-3 space-y-2">
            {adhkar.map((hit, index) => (
              <li key={`${hit.chapterId}-${index}`}>
                <Link
                  href={`/${lang}/adhkar/${hit.chapterId}`}
                  className="block rounded-2xl border border-border bg-surface px-4 py-3 transition-colors hover:border-gold/40 hover:bg-gold/[0.04]"
                >
                  <p className="text-[11px] font-medium text-gold">{hit.chapterTitle}</p>
                  <p className="quran-text mt-1 line-clamp-2 text-right text-[1.05rem] leading-[1.9]">{hit.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

    </div>
  );
}
