import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/card";
import { getDict, isLocale } from "@/lib/i18n";
import { totals } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "من نحن" : "About" };
}

const SOURCES = [
  {
    name: "HadeethEnc (IslamHouse)",
    href: "https://hadeethenc.com",
    what: { ar: "نصوص الأحاديث ودرجتها ومرجعها", en: "Hadith text with its grade and reference" },
    note: { ar: "كل حديث معروض بدرجته", en: "Every hadith shown with its grade" },
  },
  {
    name: "Hisn al-Muslim",
    href: "https://www.hisnmuslim.com",
    what: { ar: "أذكار وأدعية اليوم والليلة", en: "Daily adhkar and supplications" },
    note: { ar: "للقحطاني، عبر واجهة الموقع الرسمي", en: "by al-Qahtani, via the official API" },
  },
  {
    name: "Quran.com API v4",
    href: "https://api.quran.com",
    what: { ar: "نص القرآن بالرسم العثماني وبيانات السور", en: "Uthmani verse text and chapter metadata" },
    note: { ar: "KFGQPC / رسم مصحف المدينة", en: "KFGQPC / Madinah-mushaf rasm" },
  },
  {
    name: "AlQuran Cloud",
    href: "https://alquran.cloud",
    what: { ar: "مراجع الصفحات والأجزاء والأحزاب، ونص تنسيلي للمقارنة", en: "Page, juz and hizb references, plus the Tanzil text used for cross-checking" },
    note: { ar: "٦٠٤ صفحة، ٣٠ جزءاً، ٦٠ حزباً", en: "604 pages, 30 juz, 60 hizb" },
  },
  {
    name: "Tanzil.net",
    href: "https://www.tanzil.net",
    what: { ar: "المصدر الأصلي للنص العثماني المستخدم في المقارنة", en: "Upstream Uthmani text behind the comparison copy" },
    note: { ar: "مقارنة آلية لكل آية", en: "Automated per-verse comparison" },
  },
  {
    name: "adhan",
    href: "https://github.com/batoulapps/adhan-js",
    what: { ar: "حساب مواقيت الصلاة فلكياً على الجهاز", en: "Prayer-time astronomy computed on device" },
    note: { ar: "دون خدمة خارجية", en: "No external service" },
  },
];

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const counts = totals();

  const working = [
    { ar: "قراءة القرآن كاملاً بالرسم العثماني (١١٤ سورة)", en: "Full Quran reading in the Uthmani script (114 surahs)" },
    { ar: "التصفح حسب السورة والجزء والحزب والصفحة (٦٠٤ صفحة)", en: "Browse by surah, juz, hizb and page (604 pages)" },
    { ar: "البحث داخل المصحف دون تشكيل، مع تمييز نتيجة البحث", en: "Search inside the mushaf, diacritics ignored, with highlights" },
    { ar: "حفظ آخر موضع قراءة والمحفوظات على جهازك", en: "Reading position and bookmarks saved on your device" },
    { ar: "مواقيت الصلاة محسوبة محلياً مع عداد الصلاة القادمة", en: "Prayer times computed locally with a next-prayer countdown" },
    { ar: "واجهة عربية RTL وإنجليزية LTR، ووضع ليلي", en: "Arabic RTL and English LTR interface, with dark mode" },
    { ar: "تلاوة صوتية بـ١٢ قارئ، مع التكرار وتحديد نطاق الآيات", en: "Audio recitation with 12 reciters, repeat and ayah ranges" },
    { ar: "التفسير من ١٠ مصادر موثّقة، والأذكار من حصن المسلم، والأحاديث من HadeethEnc", en: "Tafsir from 10 verified sources, adhkar from Hisn al-Muslim, hadith from HadeethEnc" },
    { ar: "يعمل دون اتصال (PWA) مع حفظ التلاوات للاستماع بلا إنترنت", en: "Works offline (PWA), with recitations saved for listening without a connection" },
  ];

  const pending = [
    { phase: 6, ar: "Supabase: قاعدة البيانات والمزامنة بين الأجهزة", en: "Supabase: database and cross-device sync" },
    { phase: 7, ar: "الحسابات ولوحة الإدارة بصلاحيات حقيقية", en: "Accounts and an admin dashboard with real permissions" },
  ];

  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <PageHero
        eyebrow={t["brand.name"]}
        title={t["about.title"]}
        subtitle={t["about.lead"]}
        className="mb-8"
        meta={
          <>
            <span className="rounded-full border border-[#f8f4e8]/25 bg-[#f8f4e8]/10 px-3 py-1 text-[11px] font-medium text-[#f8f4e8]/85">
              {formatNumber(counts.ayahs, lang)} {t["common.ayahs"]}
            </span>
            <span className="rounded-full border border-[#f8f4e8]/25 bg-[#f8f4e8]/10 px-3 py-1 text-[11px] font-medium text-[#f8f4e8]/85">
              {formatNumber(counts.pages, lang)} {t["quran.pages"]}
            </span>
            <span className="rounded-full border border-[#d3ad63]/40 bg-[#d3ad63]/15 px-3 py-1 text-[11px] font-semibold text-[#e6cf9a]">
              100%
            </span>
          </>
        }
      />

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{t["about.sourcesTitle"]}</h2>
        <p className="mt-1.5 text-sm text-muted">{t["about.sourcesNote"]}</p>
        <div className="mt-4 space-y-2">
          {SOURCES.map((source) => (
            <div key={source.name} className="surface-card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <a href={source.href} target="_blank" rel="noreferrer noopener" className="text-sm font-medium hover:text-primary">
                  {source.name}
                </a>
                <p className="mt-1 text-[12.5px] text-muted">{source.what[lang]}</p>
              </div>
              <Badge tone="muted">{source.note[lang]}</Badge>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{t["about.phaseTitle"]}</h2>
        <p className="mt-1.5 text-sm text-muted">{t["about.phaseNote"]}</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {working.map((item) => (
            <li key={item.en} className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-3.5 text-[13px]">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              {item[lang]}
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-2xl border border-dashed border-border p-4">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{t["about.pending"]}</p>
          <ul className="mt-3 space-y-2 text-[13px] text-muted">
            {pending.map((item) => (
              <li key={item.phase} className="flex items-start gap-2.5">
                <span className="mt-0.5 rounded-full border border-border px-2 py-0.5 text-[10px] tabular-nums">
                  {t["about.phase"]} {formatNumber(item.phase, lang)}
                </span>
                {item[lang]}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mt-10">
        <Link href={`/${lang}/quran`} className="text-sm font-medium text-primary hover:opacity-80">
          {t["quran.title"]} →
        </Link>
      </div>
    </div>
  );
}
