"use client";

import { BookOpen, Layers, LayoutGrid, ScrollText, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { getDict, type Locale } from "@/lib/i18n";
import { normalizeArabic } from "@/lib/arabic";
import type { Range, SurahMeta } from "@/lib/quran";
import { cn, formatNumber } from "@/lib/utils";
import { surahDisplayName } from "@/lib/surah-display";

type View = "surah" | "juz" | "hizb" | "page";

export function QuranBrowser({
  lang,
  surahs,
  juz,
  hizb,
  pages,
}: {
  lang: Locale;
  surahs: SurahMeta[];
  juz: Range[];
  hizb: Range[];
  pages: Range[];
}) {
  const t = getDict(lang);
  const [view, setView] = useState<View>("surah");
  const [query, setQuery] = useState("");

  const tabs: Array<{ id: View; label: string; icon: typeof BookOpen }> = [
    { id: "surah", label: t["quran.bySurah"], icon: BookOpen },
    { id: "juz", label: t["quran.byJuz"], icon: Layers },
    { id: "hizb", label: t["quran.byHizb"], icon: ScrollText },
    { id: "page", label: t["quran.byPage"], icon: LayoutGrid },
  ];

  const filteredSurahs = useMemo(() => {
    const needle = normalizeArabic(query).toLowerCase();
    if (!needle) return surahs;
    return surahs.filter(
      (s) =>
        String(s.number) === needle ||
        normalizeArabic(s.name).includes(needle) ||
        normalizeArabic(surahDisplayName(s.number, s.name)).includes(needle) ||
        s.englishName.toLowerCase().includes(needle),
    );
  }, [query, surahs]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-surface p-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                view === id ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
              {label}
            </button>
          ))}
        </div>

        {view === "surah" && (
          <label className="flex h-10 w-full items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm sm:w-64">
            <Search className="h-3.5 w-3.5 text-muted" strokeWidth={1.8} />
            <span className="sr-only">{t["quran.searchPlaceholder"]}</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t["quran.searchPlaceholder"]}
              className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted"
            />
          </label>
        )}
      </div>

      <div className="mt-6">
        {view === "surah" && (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSurahs.map((surah) => (
              <Link
                key={surah.number}
                href={`/${lang}/quran/${surah.number}`}
                className="surface-card group flex items-center gap-4 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30"
              >
                <span className="relative grid h-11 w-11 shrink-0 place-items-center">
                  <span className="absolute inset-0 rotate-45 rounded-[0.65rem] border border-gold/40 bg-gold/5 transition-colors group-hover:border-gold/70" />
                  <span className="relative text-[12px] font-semibold tabular-nums text-gold">
                    {formatNumber(surah.number, lang)}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="quran-text block truncate text-[16.5px] font-medium">{surahDisplayName(surah.number, surah.name)}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted">
                    {surah.englishName} · {formatNumber(surah.ayahCount, lang)} {t["common.ayahs"]} ·{" "}
                    {surah.revelationType === "Meccan" ? t["common.meccan"] : t["common.medinan"]}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}

        {view === "juz" && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {juz.map((range) => (
              <Link
                key={range.number}
                href={`/${lang}/quran/juz/${range.number}`}
                className="surface-card p-4 transition-colors hover:border-primary/30"
              >
                <p className="text-[11px] text-muted">{t["common.juz"]}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatNumber(range.number, lang)}</p>
                <p className="mt-1 text-[11px] text-muted">
                  {t["common.page"]} {formatNumber(range.start.page, lang)}
                </p>
              </Link>
            ))}
          </div>
        )}

        {view === "hizb" && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {hizb.map((range) => (
              <Link
                key={range.number}
                href={`/${lang}/quran/hizb/${range.number}`}
                className="surface-card p-4 transition-colors hover:border-primary/30"
              >
                <p className="text-[11px] text-muted">{t["common.hizb"]}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatNumber(range.number, lang)}</p>
                <p className="mt-1 text-[11px] text-muted">
                  {t["common.page"]} {formatNumber(range.start.page, lang)}
                </p>
              </Link>
            ))}
          </div>
        )}

        {view === "page" && (
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 lg:grid-cols-12">
            {pages.map((range) => (
              <Link
                key={range.number}
                href={`/${lang}/quran/mushaf/${range.number}`}
                className="grid h-11 place-items-center rounded-xl border border-border bg-surface text-[12.5px] font-medium tabular-nums transition-colors hover:border-primary/40 hover:bg-surface-2"
              >
                {formatNumber(range.number, lang)}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
