import { CalendarX } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict, isLocale } from "@/lib/i18n";
import { HIJRI_MONTHS, HIJRI_OCCASIONS, hijriMonthDays, hijriParts } from "@/lib/hijri";
import { cn, formatNumber } from "@/lib/utils";

type Params = { lang: string };
type Search = { month?: string; year?: string };

const WEEKDAYS = {
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["calendar.title"], description: t["calendar.subtitle"] };
}

export default async function CalendarPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const search = await searchParams;
  const t = getDict(lang);

  const today = new Date();
  const todayParts = hijriParts(today);
  const month = clamp(Number(search.month) || todayParts.month, 1, 12);
  const year = clamp(Number(search.year) || todayParts.year, 1400, 1600);
  const days = hijriMonthDays(year, month);

  const previous = month === 1 ? { month: 12, year: year - 1 } : { month: month - 1, year };
  const next = month === 12 ? { month: 1, year: year + 1 } : { month: month + 1, year };

  const occasions = HIJRI_OCCASIONS.filter((item) => item.month === month);
  const leading = days[0] ? days[0].gregorian.getUTCDay() : 0;

  return (
    <div className="container-page py-10">
      <PageHero eyebrow={t["brand.name"]} title={t["calendar.title"]} subtitle={t["calendar.subtitle"]} className="mb-6" />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/${lang}/calendar?month=${previous.month}&year=${previous.year}`}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            aria-label={t["calendar.prev"]}
          >
            {lang === "ar" ? "→" : "←"} {t["calendar.prev"]}
          </Link>
          <Link
            href={`/${lang}/calendar`}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            {t["calendar.today"]}
          </Link>
        </div>
        <p className="text-sm font-semibold">
          {HIJRI_MONTHS[lang][month - 1]} <span className="tabular-nums">{formatNumber(year, lang)}</span> {lang === "ar" ? "هـ" : "AH"}
        </p>
        <Link
          href={`/${lang}/calendar?month=${next.month}&year=${next.year}`}
          className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          aria-label={t["calendar.next"]}
        >
          {t["calendar.next"]} {lang === "ar" ? "←" : "→"}
        </Link>
      </div>

      <div className="mt-4 overflow-hidden rounded-3xl border border-border bg-surface">
        <div className="grid grid-cols-7 border-b border-border bg-surface-2/60 text-center text-[11px] font-medium text-muted">
          {WEEKDAYS[lang].map((day) => (
            <div key={day} className="py-2">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: leading }).map((_, index) => (
            <div key={`pad-${index}`} className="min-h-[74px] border-b border-e border-border/60" />
          ))}
          {days.map((day) => {
            const occasion = occasions.find((item) => item.day === day.hijri.day);
            const whiteDay = day.hijri.day >= 13 && day.hijri.day <= 15;
            const weekday = day.gregorian.getUTCDay();
            const fastDay = weekday === 1 || weekday === 4;
            const isToday = day.hijri.day === todayParts.day && day.hijri.month === todayParts.month && day.hijri.year === todayParts.year;
            return (
              <div
                key={day.hijri.day}
                className={cn(
                  "min-h-[74px] border-b border-e border-border/60 p-2 text-xs",
                  isToday && "bg-primary/[0.07]",
                  occasion && "bg-gold/[0.07]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn("text-base font-semibold tabular-nums", isToday ? "text-primary" : "text-foreground")}>
                    {formatNumber(day.hijri.day, lang)}
                  </span>
                  <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="text-[10px] tabular-nums text-muted">
                    {day.gregorian.getUTCDate()}/{day.gregorian.getUTCMonth() + 1}
                  </span>
                </div>
                <div className="mt-1 space-y-0.5">
                  {occasion && <p className="text-[10px] font-medium text-gold">{lang === "ar" ? occasion.ar : occasion.en}</p>}
                  {whiteDay && <p className="text-[10px] text-muted">{t["calendar.whiteDays"]}</p>}
                  {fastDay && !whiteDay && <p className="text-[10px] text-muted">{t["calendar.fastDay"]}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <section className="rounded-3xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">{t["calendar.occasions"]}</h2>
          {occasions.length === 0 ? (
            <EmptyState bare icon={CalendarX} title={t["calendar.occasions"]} description={t["calendar.noOccasions"]} className="mt-2" />
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {occasions.map((item) => (
                <li key={`${item.month}-${item.day}`} className="flex items-center justify-between gap-2">
                  <span>{lang === "ar" ? item.ar : item.en}</span>
                  <span className="tabular-nums text-muted">
                    {formatNumber(item.day, lang)} {HIJRI_MONTHS[lang][item.month - 1]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">{t["calendar.legend"]}</h2>
          <ul className="mt-2 space-y-1.5 text-xs text-muted">
            <li>{t["calendar.whiteDays"]}: {t["calendar.whiteDaysNote"]}</li>
            <li>{t["calendar.fastDay"]}: {t["calendar.fastDayNote"]}</li>
          </ul>
          <p className="mt-3 text-[11px] text-muted">{t["calendar.sighting"]}</p>
        </section>
      </div>

      <p className="mt-5 text-[11px] text-muted">{t["calendar.note"]}</p>
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
