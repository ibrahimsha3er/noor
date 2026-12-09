"use client";

import { ArrowLeft, ArrowRight, Bookmark, BookOpen, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { getDict, type Locale } from "@/lib/i18n";
import { loadJson, readBookmarks, STORAGE_KEYS, type LastRead } from "@/lib/storage";
import { cn, formatNumber } from "@/lib/utils";
import { surahDisplayName } from "@/lib/surah-display";

type SurahRef = { number: number; name: string; englishName: string; ayahCount: number; pages: [number, number] };

export function ContinueReadingCard({
  lang,
  surahs,
  totalPages,
}: {
  lang: Locale;
  surahs: SurahRef[];
  totalPages: number;
}) {
  const t = getDict(lang);
  // Server renders the real empty card, so the first paint already has the final
  // height; the effect only swaps in the stored reading position (same min-height),
  // which keeps the layout stable (no skeleton -> content jump).
  const [state, setState] = useState<{ last: LastRead | null; bookmarks: number }>({
    last: null,
    bookmarks: 0,
  });
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const sync = () =>
      setState({
        last: loadJson<LastRead | null>(STORAGE_KEYS.lastRead, null),
        bookmarks: readBookmarks().length,
      });
    sync();
    window.addEventListener("noor:storage", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("noor:storage", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const surah = state.last ? surahs.find((s) => s.number === state.last?.surah) : undefined;
  const progress = state.last ? Math.min(100, Math.round((state.last.page / totalPages) * 100)) : 0;

  if (!state.last || !surah) {
    return (
      <div className="surface-card relative flex min-h-[489px] flex-col items-start justify-center gap-4 overflow-hidden p-7">
        <div className="pattern-islamic absolute -end-10 -top-10 h-40 w-40 opacity-[0.07]" aria-hidden="true" />
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
          <BookOpen className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <div>
          <h3 className="text-lg font-semibold">{t["home.continue.title"]}</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{t["home.continue.empty"]}</p>
        </div>
        <Link href={`/${lang}/quran/1`} className={buttonVariants({ variant: "primary", size: "sm" })}>
          {t["home.continue.start"]}
          <Arrow className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="surface-card relative flex min-h-[489px] flex-col justify-center overflow-hidden p-7">
      <div className="pattern-islamic absolute -end-10 -top-10 h-40 w-40 opacity-[0.07]" aria-hidden="true" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{t["home.continue.title"]}</p>
          <h3 className="mt-2 text-xl font-semibold">{surahDisplayName(surah.number, surah.name)}</h3>
          <p className="mt-1 text-xs text-muted">
            {surah.englishName} · {t["home.continue.lastAyah"]} {formatNumber(state.last.ayah, lang)}
          </p>
        </div>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[11px] font-medium text-gold">
          {formatNumber(progress, lang)}%
        </span>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span>{t["common.page"]}</span>
            <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="inline-flex items-center tabular-nums">
              <span data-testid="continue-page">{formatNumber(state.last.page, lang)}</span>
              <span className="px-1" aria-hidden="true">
                /
              </span>
              <span data-testid="continue-total">{formatNumber(totalPages, lang)}</span>
            </span>
          </span>
          <span>{t["home.continue.progress"]}</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-gold transition-[width] duration-500"
            style={{ width: `${Math.max(progress, 2)}%` }}
          />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <Link
          href={`/${lang}/quran/${surah.number}?ayah=${state.last.ayah}#ayah-${state.last.ayah}`}
          className={cn(buttonVariants({ variant: "primary", size: "sm" }), "gap-2")}
        >
          {t["home.continue.resume"]}
          <Arrow className="h-3.5 w-3.5" />
        </Link>
        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
          {state.bookmarks > 0 ? (
            <>
              <Bookmark className="h-3.5 w-3.5" strokeWidth={1.8} />
              {formatNumber(state.bookmarks, lang)}
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5" strokeWidth={1.8} />
              {t["home.continue.title"]}
            </>
          )}
        </span>
      </div>
    </div>
  );
}
