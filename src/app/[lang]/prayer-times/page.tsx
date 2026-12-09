import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { Compass } from "lucide-react";
import { notFound } from "next/navigation";
import { PrayerCard } from "@/components/prayer/prayer-card";
import { gregorianLabel, hijriLabel } from "@/lib/hijri";
import { getDict, isLocale } from "@/lib/i18n";
import { DEFAULT_CITY, computeSchedule } from "@/lib/prayer";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "ar" ? "مواقيت الصلاة" : "Prayer times",
    description:
      lang === "ar"
        ? "مواقيت الصلاة محسوبة فلكياً حسب مدينتك وطريقة الحساب التي تختارها، مع التاريخ الهجري."
        : "Prayer times computed astronomically for your city and calculation method, with the Hijri date.",
  };
}

export default async function PrayerTimesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const today = new Date();
  const initialSchedule = computeSchedule({
    lat: DEFAULT_CITY.lat,
    lng: DEFAULT_CITY.lng,
    tz: DEFAULT_CITY.tz,
    method: DEFAULT_CITY.method,
  });

  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <PageHero
        eyebrow={t["brand.name"]}
        title={t["prayer.title"]}
        subtitle={t["prayer.subtitle"]}
        className="mb-8"
        meta={
          <>
            <span className="rounded-full border border-[#f8f4e8]/25 bg-[#f8f4e8]/10 px-3 py-1 text-[11px] text-[#f8f4e8]/85">
              {gregorianLabel(today, lang)}
            </span>
            <span className="rounded-full border border-[#d3ad63]/40 bg-[#d3ad63]/15 px-3 py-1 text-[11px] font-medium text-[#e6cf9a]">
              {hijriLabel(today, lang)}
            </span>
          </>
        }
      />

      <PrayerCard lang={lang} initialSchedule={initialSchedule} variant="full" />

      <div className="surface-card mt-4 flex items-start gap-3 p-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <Compass className="h-4 w-4" strokeWidth={1.8} />
        </span>
        <div>
          <p className="text-sm font-medium">{lang === "ar" ? "اتجاه القبلة" : "Qibla direction"}</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            {lang === "ar"
              ? "اتجاه القبلة بالبوصلة يحتاج قراءة حساس الجهاز، وسيُضاف مع صفحة القبلة لاحقاً."
              : "A live compass needs the device sensor; the Qibla page will come with that feature."}
          </p>
        </div>
      </div>
    </div>
  );
}
