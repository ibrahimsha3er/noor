import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReaderShell } from "@/components/quran/reader-shell";
import { getDict, isLocale } from "@/lib/i18n";
import { getRange, versesForJuz } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";

type Params = { lang: string; juz: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, juz } = await params;
  const range = getRange("juz", Number(juz));
  if (!range) return { title: "—" };
  return {
    title: lang === "ar" ? `الجزء ${range.number}` : `Juz ${range.number}`,
    description:
      lang === "ar"
        ? `الجزء ${range.number} من القرآن الكريم، من الصفحة ${range.start.page} إلى ${range.end.page}.`
        : `Juz ${range.number} of the Quran, pages ${range.start.page} to ${range.end.page}.`,
  };
}

export default async function JuzPage({ params }: { params: Promise<Params> }) {
  const { lang, juz } = await params;
  if (!isLocale(lang)) notFound();
  const number = Number(juz);
  const range = getRange("juz", number);
  if (!range) notFound();

  const t = getDict(lang);
  const verses = versesForJuz(number);
  const previous = getRange("juz", number - 1);
  const following = getRange("juz", number + 1);

  return (
    <ReaderShell
      lang={lang}
      eyebrow={t["common.juz"]}
      title={`${t["common.juz"]} ${formatNumber(number, lang)}`}
      subtitle={`${t["common.page"]} ${formatNumber(range.start.page, lang)} — ${formatNumber(range.end.page, lang)}`}
      meta={[`${formatNumber(range.ayahCount, lang)} ${t["common.ayahs"]}`]}
      verses={verses}
      showSurahName
      lastPage={range.start.page}
      prev={previous ? { href: `/${lang}/quran/juz/${previous.number}`, label: `${t["common.juz"]} ${formatNumber(previous.number, lang)}` } : null}
      next={following ? { href: `/${lang}/quran/juz/${following.number}`, label: `${t["common.juz"]} ${formatNumber(following.number, lang)}` } : null}
    />
  );
}
