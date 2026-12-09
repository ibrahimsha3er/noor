import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/card";
import { getDict, type Locale } from "@/lib/i18n";
import type { Verse } from "@/lib/quran";
import { AyahList } from "./ayah-list";
import { DownloadAudio } from "./download-audio";
import { Reader } from "./reader";

type NavLink = { href: string; label: string };

export function ReaderShell({
  lang,
  eyebrow,
  title,
  subtitle,
  meta,
  verses,
  bismillah,
  showSurahName,
  initialAyah,
  lastPage,
  surahNumber,
  prev,
  next,
  children,
}: {
  lang: Locale;
  eyebrow: string;
  title: string;
  subtitle?: string;
  meta?: string[];
  verses: Verse[];
  bismillah?: string | null;
  showSurahName?: boolean;
  initialAyah?: number;
  lastPage: number;
  surahNumber?: number;
  prev?: NavLink | null;
  next?: NavLink | null;
  children?: ReactNode;
}) {
  const t = getDict(lang);
  const Back = lang === "ar" ? ArrowRight : ArrowLeft;

  return (
    <div className="container-page py-8 sm:py-10">
      <Link href={`/${lang}/quran`} className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-muted hover:text-foreground">
        <Back className="h-3.5 w-3.5" />
        {t["reader.backToQuran"]}
      </Link>

      <PageHero
        eyebrow={eyebrow}
        title={title}
        titleClassName="quran-text"
        subtitle={subtitle}
        className="mt-5"
        meta={
          meta
            ? meta.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-[#f8f4e8]/25 bg-[#f8f4e8]/10 px-3 py-1 text-[11px] font-medium text-[#f8f4e8]/85"
                >
                  {item}
                </span>
              ))
            : undefined
        }
      />

      <div className="mb-7 mt-4 flex flex-wrap items-center justify-end gap-2">
        {surahNumber ? <DownloadAudio lang={lang} surah={surahNumber} surahName={title} /> : null}
        <Link
          href={`/${lang}/quran/mushaf/${lastPage}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-2"
        >
          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
          {t["quran.mushafView"]}
        </Link>
      </div>

      {/* The cards are server markup and stay outside the client component, so the
          verse text is never serialised into the RSC payload twice. */}
      <div id="reader-root" className="reader">
        <Reader
          lang={lang}
          verses={verses.map(({ surah, ayah, surahName, page }) => ({ surah, ayah, surahName, page }))}
          bismillah={bismillah}
          initialAyah={initialAyah}
        />
        <div id="ayah-list" className="space-y-2.5">
          <AyahList lang={lang} verses={verses} showSurahName={showSurahName} />
        </div>
      </div>

      {children}

      <nav className="mt-10 flex items-center justify-between gap-3 border-t border-border pt-6">
        {prev ? (
          <Link
            href={prev.href}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-xs font-medium transition-colors hover:bg-surface-2"
          >
            {lang === "ar" ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
            {prev.label}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={next.href}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-xs font-medium transition-colors hover:bg-surface-2"
          >
            {next.label}
            {lang === "ar" ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
