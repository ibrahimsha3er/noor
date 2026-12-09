import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContinueReadingCard } from "@/components/home/continue-reading";
import { ScriptureFont } from "@/components/layout/scripture-font";
import { Hero } from "@/components/home/hero";
import { AdhkarSection, FeaturedSurahs, Features, HadithSection, SectionHeading } from "@/components/home/sections";
import { PrayerCard } from "@/components/prayer/prayer-card";
import { getDict, isLocale } from "@/lib/i18n";
import { getFeaturedHadith } from "@/lib/hadith";
import { DEFAULT_CITY, computeSchedule } from "@/lib/prayer";
import { FEATURED_SURAHS, surahMetaList, totals } from "@/lib/quran";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return {
    title: ar ? "نور — منصة قرآنية متكاملة" : "NOOR — a Quran platform",
    description: ar
      ? "اقرأ القرآن بالرسم العثماني، تابع وردك، واعرف مواقيت صلاتك في مكان واحد."
      : "Read the Quran in the Uthmani script, keep your place, and follow your prayer times.",
  };
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  const featuredHadith = await getFeaturedHadith(lang);
  const allSurahs = surahMetaList();
  const featured = FEATURED_SURAHS.map((number) => allSurahs[number - 1]).filter(Boolean);
  const counts = totals();
  const initialSchedule = computeSchedule({
    lat: DEFAULT_CITY.lat,
    lng: DEFAULT_CITY.lng,
    tz: DEFAULT_CITY.tz,
    method: DEFAULT_CITY.method,
  });

  return (
    <ScriptureFont>
      <Hero lang={lang} />

      <div className="container-page space-y-20 py-16">
        <section>
          <SectionHeading
            eyebrow={t["brand.tagline"]}
            title={t["home.continue.title"]}
            lang={lang}
          />
          <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
            <ContinueReadingCard lang={lang} surahs={allSurahs} totalPages={counts.pages} />
            <PrayerCard lang={lang} initialSchedule={initialSchedule} />
          </div>
        </section>

        <div className="band-green rounded-[2rem] px-5 py-9 sm:px-8 sm:py-10">
          <AdhkarSection lang={lang} onGreen />
        </div>
        <FeaturedSurahs lang={lang} surahs={featured} />
        <div className="band-green rounded-[2rem] px-5 py-9 sm:px-8 sm:py-10">
          <HadithSection lang={lang} onGreen hadith={featuredHadith} />
        </div>
        <Features lang={lang} />
      </div>
    </ScriptureFont>
  );
}
