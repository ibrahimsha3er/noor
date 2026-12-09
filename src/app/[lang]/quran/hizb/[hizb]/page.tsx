import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReaderShell } from "@/components/quran/reader-shell";
import { getDict, isLocale } from "@/lib/i18n";
import { getRange, versesForHizb } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";

type Params = { lang: string; hizb: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, hizb } = await params;
  const range = getRange("hizb", Number(hizb));
  if (!range) return { title: "—" };
  return {
    title: lang === "ar" ? `الحزب ${range.number}` : `Hizb ${range.number}`,
    description:
      lang === "ar"
        ? `الحزب ${range.number} من القرآن الكريم، من الصفحة ${range.start.page} إلى ${range.end.page}.`
        : `Hizb ${range.number} of the Quran, pages ${range.start.page} to ${range.end.page}.`,
  };
}

export default async function HizbPage({ params }: { params: Promise<Params> }) {
  const { lang, hizb } = await params;
  if (!isLocale(lang)) notFound();
  const number = Number(hizb);
  const range = getRange("hizb", number);
  if (!range) notFound();

  const t = getDict(lang);
  const verses = versesForHizb(number);
  const previous = getRange("hizb", number - 1);
  const following = getRange("hizb", number + 1);

  return (
    <ReaderShell
      lang={lang}
      eyebrow={t["common.hizb"]}
      title={`${t["common.hizb"]} ${formatNumber(number, lang)}`}
      subtitle={`${t["common.page"]} ${formatNumber(range.start.page, lang)} — ${formatNumber(range.end.page, lang)}`}
      meta={[`${formatNumber(range.ayahCount, lang)} ${t["common.ayahs"]}`]}
      verses={verses}
      showSurahName
      lastPage={range.start.page}
      prev={previous ? { href: `/${lang}/quran/hizb/${previous.number}`, label: `${t["common.hizb"]} ${formatNumber(previous.number, lang)}` } : null}
      next={following ? { href: `/${lang}/quran/hizb/${following.number}`, label: `${t["common.hizb"]} ${formatNumber(following.number, lang)}` } : null}
    />
  );
}
