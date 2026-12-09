"use client";

import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useEffect, useState } from "react";
import { readAudioDownloads } from "@/lib/audio-downloads";
import { getDict, type Locale } from "@/lib/i18n";
import { STORAGE_KEYS, loadJson, readBookmarks, readReadingDays, readReadingLog, type LastRead, type SurahProgress } from "@/lib/storage";
import { formatNumber } from "@/lib/utils";

export function ReadingStats({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const [state, setState] = useState<{
    days: string[];
    surahs: SurahProgress[];
    bookmarks: number;
    last: LastRead | null;
    downloads: number;
    history: number;
  }>({ days: [], surahs: [], bookmarks: 0, last: null, downloads: 0, history: 0 });

  useEffect(() => {
    const read = () =>
      setState({
        days: readReadingDays(),
        surahs: readReadingLog().sort((a, b) => b.at - a.at),
        bookmarks: readBookmarks().length,
        last: loadJson<LastRead | null>(STORAGE_KEYS.lastRead, null),
        downloads: Object.keys(readAudioDownloads()).length,
        history: loadJson<unknown[]>(STORAGE_KEYS.audioHistory, []).length,
      });
    read();
    // Re-read after a sync pull writes new rows into localStorage.
    window.addEventListener("noor:storage", read);
    return () => window.removeEventListener("noor:storage", read);
  }, []);

  const cards = [
    { label: t["stats.days"], value: state.days.length },
    { label: t["stats.surahs"], value: state.surahs.length },
    { label: t["stats.bookmarks"], value: state.bookmarks },
    { label: t["stats.downloads"], value: state.downloads },
    { label: t["stats.listened"], value: state.history },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-3xl border border-border bg-surface p-5">
            <p className="text-[11px] text-muted">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-primary">{formatNumber(card.value, lang)}</p>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold">{t["stats.progress"]}</h2>
        {state.surahs.length === 0 ? (
          <EmptyState
            bare
            icon={BarChart3}
            title={t["empty.stats.title"]}
            description={t["stats.empty"]}
            action={{ href: `/${lang}/quran/1`, label: t["empty.stats.action"] }}
            className="mt-2"
          />
        ) : (
          <ul className="mt-3 space-y-1.5">
            {state.surahs.slice(0, 12).map((entry) => (
              <li key={entry.surah} className="flex items-center justify-between gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-xs">
                <Link href={`/${lang}/quran/${entry.surah}?ayah=${entry.ayah}`} className="truncate font-medium hover:underline">
                  {t["common.surah"]} {formatNumber(entry.surah, lang)}
                </Link>
                <span className="shrink-0 text-muted">
                  {t["common.ayah"]} <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="tabular-nums">{formatNumber(entry.ayah, lang)}</span>
                  <span className="mx-1.5">·</span>
                  <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="tabular-nums">
                    {new Date(entry.at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {state.last && (
        <p className="text-[11px] text-muted">
          {t["stats.lastRead"]}: {t["common.surah"]} {formatNumber(state.last.surah, lang)} · {t["common.ayah"]}{" "}
          <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="tabular-nums">{formatNumber(state.last.ayah, lang)}</span>
        </p>
      )}
    </div>
  );
}
