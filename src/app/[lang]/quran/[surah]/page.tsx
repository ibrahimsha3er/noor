import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReaderShell } from "@/components/quran/reader-shell";
import { getDict, isLocale } from "@/lib/i18n";
import { getSurah, getVerse, surahVerses } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";
import { surahDisplayName } from "@/lib/surah-display";

type Params = { lang: string; surah: string };
type Search = { ayah?: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, surah } = await params;
  const s = getSurah(Number(surah));
  if (!s) return { title: "—" };
  return {
    title: `${surahDisplayName(s.number, s.name)} — ${s.englishName}`,
    description:
      lang === "ar"
        ? `سورة ${surahDisplayName(s.number, s.name)} كاملة بالرسم العثماني، ${s.ayahCount} آية، الصفحات ${s.pages[0]}–${s.pages[1]}.`
        : `Surah ${s.englishName} in the Uthmani script, ${s.ayahCount} ayahs, pages ${s.pages[0]}–${s.pages[1]}.`,
  };
}

export default async function SurahPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { lang, surah } = await params;
  const { ayah } = await searchParams;
  if (!isLocale(lang)) notFound();

  const number = Number(surah);
  if (!Number.isInteger(number) || number < 1 || number > 114) notFound();
  const s = getSurah(number);
  if (!s) notFound();

  const t = getDict(lang);
  const verses = surahVerses(number);
  const bismillah = s.bismillahPre ? (getVerse(1, 1)?.text ?? null) : null;
  const target = Number(ayah);
  const initialAyah = Number.isInteger(target) && target >= 1 && target <= s.ayahCount ? target : undefined;

  const previous = number > 1 ? getSurah(number - 1) : null;
  const following = number < 114 ? getSurah(number + 1) : null;

  return (
    <ReaderShell
      lang={lang}
      eyebrow={`${t["common.surah"]} ${formatNumber(number, lang)}`}
      title={surahDisplayName(number, s.name)}
      subtitle={`${s.englishName} — ${s.englishNameTranslation}`}
      meta={[
        `${formatNumber(s.ayahCount, lang)} ${t["common.ayahs"]}`,
        s.revelationType === "Meccan" ? t["common.meccan"] : t["common.medinan"],
        `${t["quran.pages"]} ${formatNumber(s.pages[0], lang)}–${formatNumber(s.pages[1], lang)}`,
      ]}
      verses={verses}
      bismillah={bismillah}
      initialAyah={initialAyah}
      lastPage={s.pages[0]}
      surahNumber={number}
      prev={previous ? { href: `/${lang}/quran/${previous.number}`, label: previous.name } : null}
      next={following ? { href: `/${lang}/quran/${following.number}`, label: following.name } : null}
    />
  );
}
