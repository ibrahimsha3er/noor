import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MushafView } from "@/components/quran/mushaf-view";
import { getDict, isLocale } from "@/lib/i18n";
import { getRange, getVerse, quran, versesForPage } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";

type Params = { lang: string; page: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, page } = await params;
  const range = getRange("page", Number(page));
  if (!range) return { title: "—" };
  return {
    title: lang === "ar" ? `صفحة ${range.number}` : `Page ${range.number}`,
    description:
      lang === "ar"
        ? `صفحة ${range.number} من مصحف المدينة — من ${range.start.surah}:${range.start.ayah} إلى ${range.end.surah}:${range.end.ayah}.`
        : `Madinah mushaf page ${range.number}, from ${range.start.surah}:${range.start.ayah} to ${range.end.surah}:${range.end.ayah}.`,
  };
}

export default async function MushafPage({ params }: { params: Promise<Params> }) {
  const { lang, page } = await params;
  if (!isLocale(lang)) notFound();

  const number = Number(page);
  const range = getRange("page", number);
  if (!range) notFound();

  const t = getDict(lang);
  const verses = versesForPage(number);
  const bismillah = getVerse(1, 1)?.text ?? "";
  const total = quran().pages.length;

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-gold">{t["quran.mushafView"]}</p>
          <h1 className="mt-1.5 text-xl font-semibold">
            {t["common.page"]} {formatNumber(number, lang)}
          </h1>
        </div>
        <Link href={`/${lang}/quran`} className="text-xs font-medium text-muted hover:text-foreground">
          {t["reader.backToQuran"]}
        </Link>
      </div>

      <MushafView lang={lang} page={number} verses={verses} totalPages={total} bismillah={bismillah} />
    </div>
  );
}
