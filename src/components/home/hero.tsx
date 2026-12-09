import { ArrowLeft, ArrowRight, BookOpen, Headphones, Sparkles } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getDict, type Locale } from "@/lib/i18n";
import { totals, verseOfDay } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";

export function Hero({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const verse = verseOfDay();
  const counts = totals();
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="absolute inset-0 bg-[radial-gradient(125%_115%_at_50%_-15%,#125844_0%,#0a2f2a_42%,#061620_100%)]" />
      <div className="pattern-islamic pattern-fade absolute inset-0 opacity-[0.16]" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#d3ad63]/50 to-transparent" />

      <div className="container-page relative grid gap-14 py-16 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:py-24">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#d3ad63]/30 bg-[#d3ad63]/10 px-4 py-1.5 text-[11.5px] font-medium tracking-wide text-[#e6cf9a]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
            {t["home.hero.badge"]}
          </span>

          <h1 className="mt-6 text-[clamp(2.1rem,5.4vw,3.6rem)] font-semibold leading-[1.15] text-[#f7f1e1] text-balance-ar">
            {t["home.hero.title"]}
          </h1>
          <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-[#cfd8cf]">{t["home.hero.subtitle"]}</p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href={`/${lang}/quran/1`} className={buttonVariants({ variant: "gold", size: "lg" })}>
              <BookOpen className="h-4 w-4" strokeWidth={1.9} />
              {t["home.hero.ctaRead"]}
              <Arrow className="h-4 w-4" strokeWidth={1.9} />
            </Link>
            <Link
              href={`/${lang}/quran/1`}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-[#e8dcc0]/30 px-7 text-[15px] font-medium text-[#f0e8d5] transition-colors hover:bg-white/5"
            >
              <Headphones className="h-4 w-4" strokeWidth={1.9} />
              {t["home.hero.ctaListen"]}
            </Link>
          </div>

          <dl className="mt-12 flex flex-wrap items-center gap-x-9 gap-y-4 text-[#e6dfcd]">
            {[
              { value: counts.surahs, label: t["common.surahs"] },
              { value: counts.ayahs, label: t["common.ayahs"] },
              { value: counts.pages, label: t["quran.pages"] },
            ].map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-2">
                <dt className="text-2xl font-semibold tabular-nums">{formatNumber(stat.value, lang)}</dt>
                <dd className="text-xs tracking-wide text-[#a9bdb4]">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="animate-fade-up [animation-delay:120ms]">
          <div className="relative rounded-[1.75rem] border border-[#d3ad63]/25 bg-[#04121a]/55 p-7 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)] backdrop-blur-md sm:p-9">
            <div className="pointer-events-none absolute inset-2 rounded-[1.4rem] border border-[#d3ad63]/15" />
            <div className="flex items-center justify-between text-[11px] tracking-[0.16em] text-[#c8b284]">
              <span>{t["home.hero.verseOfDay"]}</span>
              <span className="font-latin">
                {verse.surah}:{verse.ayah}
              </span>
            </div>

            <p className="quran-text mt-7 text-[clamp(1.35rem,2.5vw,1.75rem)] leading-[2.15] text-[#f8f3e4]">
              {verse.text}
            </p>

            <div className="mt-7 flex items-center justify-between gap-4 border-t border-[#d3ad63]/15 pt-5">
              <div>
                <p className="text-sm font-medium text-[#f0e8d5]">{verse.surahName}</p>
                <p className="mt-0.5 text-[11px] text-[#a9bdb4]">
                  {t["common.ayah"]} {formatNumber(verse.ayah, lang)} · {t["common.page"]} {formatNumber(verse.page, lang)}
                </p>
              </div>
              <Link
                href={`/${lang}/quran/${verse.surah}?ayah=${verse.ayah}#ayah-${verse.ayah}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#e6cf9a] transition-opacity hover:opacity-80 py-1"
              >
                {t["common.viewAll"]}
                <Arrow className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
