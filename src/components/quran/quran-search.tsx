"use client";

import { Search, SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Match } from "@/lib/arabic";
import { getDict, type Locale } from "@/lib/i18n";
import { formatNumber } from "@/lib/utils";

export type SearchHitDto = {
  surah: number;
  surahName: string;
  surahEnglishName: string;
  ayah: number;
  text: string;
  page: number;
  number: number;
  match: Match;
};

export type SearchPayload = {
  query: string;
  total: number;
  hits: SearchHitDto[];
  surahs: Array<{ number: number; name: string; englishName: string; ayahCount: number }>;
};

export function QuranSearch({ lang, initial }: { lang: Locale; initial: SearchPayload }) {
  const t = getDict(lang);
  const [query, setQuery] = useState(initial.query);
  const [payload, setPayload] = useState<SearchPayload>(initial);
  const [pending, setPending] = useState(false);
  const lastRequested = useRef(initial.query);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === lastRequested.current) return;
    if (trimmed.length < 2) {
      setPayload({ query: trimmed, total: 0, hits: [], surahs: [] });
      return;
    }
    const controller = new AbortController();
    setPending(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/quran/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data = (await response.json()) as SearchPayload;
        lastRequested.current = trimmed;
        setPayload(data);
      } catch {
        /* aborted or offline: keep the previous results on screen */
      } finally {
        setPending(false);
      }
    }, 280);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
      setPending(false);
    };
  }, [query]);

  return (
    <div>
      <form
        onSubmit={(event) => event.preventDefault()}
        className="flex h-12 items-center gap-2.5 rounded-full border border-border bg-surface px-5 shadow-sm"
      >
        <Search className="h-4 w-4 text-muted" strokeWidth={1.8} />
        <label htmlFor="quran-search" className="sr-only">
          {t["search.title"]}
        </label>
        <input
          id="quran-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t["search.placeholder"]}
          autoFocus
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted"
        />
        {pending && <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-border border-t-primary" />}
      </form>
      <p className="mt-2.5 px-2 text-[11.5px] text-muted">{t["search.hint"]}</p>

      {payload.surahs.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {payload.surahs.map((surah) => (
            <Link
              key={surah.number}
              href={`/${lang}/quran/${surah.number}`}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40"
            >
              <span className="quran-text">{surah.name}</span>
              <span className="text-muted">
                {formatNumber(surah.ayahCount, lang)} {t["common.ayahs"]}
              </span>
            </Link>
          ))}
        </div>
      )}

      {payload.query.length >= 2 && (
        <p className="mt-7 text-xs text-muted">
          {formatNumber(payload.total, lang)} {t["common.results"]} — {t["search.resultsFor"]} «{payload.query}»
        </p>
      )}

      <div className="mt-3 space-y-2.5">
        {payload.hits.map((hit) => (
          <Link
            key={`${hit.surah}:${hit.ayah}`}
            href={`/${lang}/quran/${hit.surah}?ayah=${hit.ayah}#ayah-${hit.ayah}`}
            className="surface-card block p-5 transition-colors hover:border-primary/30"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-medium text-gold">
                {hit.surahName} · {formatNumber(hit.surah, lang)}:{formatNumber(hit.ayah, lang)}
              </span>
              <span className="text-[10.5px] text-muted">
                {t["common.page"]} {formatNumber(hit.page, lang)}
              </span>
            </div>
            <p className="quran-text mt-2 text-[19px] leading-[2.1]">
              {hit.match.before}
              <mark className="rounded bg-gold/25 px-0.5 text-foreground">{hit.match.match}</mark>
              {hit.match.after}
            </p>
          </Link>
        ))}
      </div>

      {payload.query.length >= 2 && payload.hits.length === 0 && !pending && (
        <EmptyState
          align="center"
          icon={SearchX}
          title={t["empty.search.title"]}
          description={t["search.empty"]}
          className="mt-4"
        />
      )}

      {payload.query.length < 2 && (
        <div className="surface-card mt-6 p-8 text-center text-sm text-muted">{t["search.prompt"]}</div>
      )}
    </div>
  );
}
