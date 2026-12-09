import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { Search } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuranBrowser } from "@/components/quran/quran-browser";
import { getDict, isLocale } from "@/lib/i18n";
import { quran, surahMetaList, totals } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return {
    title: ar ? "القرآن الكريم" : "The Holy Quran",
    description: ar
      ? "١١٤ سورة، ٣٠ جزءاً، ٦٠ حزباً، ٦٠٤ صفحات — تصفح بالرسم العثماني الموثّق."
      : "114 surahs, 30 juz, 60 hizb, 604 pages — browse the verified Uthmani text.",
  };
}

export default async function QuranIndexPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const data = quran();
  const counts = totals();

  return (
    <div className="container-page py-10 sm:py-14">
      <PageHero
        eyebrow={t["brand.name"]}
        title={t["quran.title"]}
        titleClassName="quran-text"
        subtitle={t["quran.subtitle"]}
        className="mb-8"
        actions={
          <Link
            href={`/${lang}/search`}
            className="inline-flex items-center gap-2 rounded-full bg-[#d3ad63] px-5 py-2.5 text-[13px] font-semibold text-[#0a1a2b] transition-opacity hover:opacity-90"
          >
            <Search className="h-4 w-4" strokeWidth={1.8} />
            {t["quran.searchInQuran"]}
          </Link>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
        {[
          `${formatNumber(counts.surahs, lang)} ${t["common.surahs"]}`,
          `${formatNumber(counts.juz, lang)} ${t["common.juz"]}`,
          `${formatNumber(counts.hizb, lang)} ${t["common.hizb"]}`,
          `${formatNumber(counts.pages, lang)} ${t["quran.pages"]}`,
        ].map((item) => (
          <span key={item} className="rounded-full border border-border bg-surface px-3 py-1">
            {item}
          </span>
        ))}
      </div>

      <QuranBrowser lang={lang} surahs={surahMetaList()} juz={data.juz} hizb={data.hizb} pages={data.pages} />
    </div>
  );
}
