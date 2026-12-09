import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { getDict, type Locale } from "@/lib/i18n";
import { getSurah, type Verse } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";

/**
 * Mushaf page view: one page of the Madinah mushaf, framed like paper.
 * Ayah order and page boundaries come from the dataset; the line breaks are the
 * renderer's, not the printed mushaf's (line-faithful layout is a later phase).
 */
export function MushafView({
  lang,
  page,
  verses,
  totalPages,
  bismillah,
}: {
  lang: Locale;
  page: number;
  verses: Verse[];
  totalPages: number;
  bismillah: string;
}) {
  const t = getDict(lang);
  const prev = page > 1 ? page - 1 : null;
  const next = page < totalPages ? page + 1 : null;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-[1.6rem] border border-gold/40 bg-[#f8f1de] p-3 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.45)] sm:p-4 dark:border-gold/25 dark:bg-[#101a16]">
        <div className="rounded-[1.1rem] border border-gold/45 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mb-4 flex items-center justify-between text-[10.5px] tracking-[0.16em] text-[#8a7d5f] dark:text-[#9a917a]">
            <span className="font-latin">NOOR</span>
            <span>
              {t["common.page"]} {formatNumber(page, lang)}
            </span>
          </div>

          <div className="quran-text text-justify text-[clamp(1.1rem,2.4vw,1.5rem)] leading-[2.7] text-[#16211c] dark:text-[#e8dfc8]">
            {verses.map((verse, index) => {
              const surah = getSurah(verse.surah);
              const startsSurah = verse.ayah === 1;
              const startsPage = index === 0;
              return (
                <span key={`${verse.surah}:${verse.ayah}`}>
                  {startsSurah && (
                    <span className="my-3 block rounded-lg border border-gold/45 bg-gold/10 py-1.5 text-center text-[0.85em] leading-normal text-[#6d5a2c] dark:text-[#d9c592]">
                      {t["common.surah"]} {surah?.name}
                    </span>
                  )}
                  {startsSurah && surah?.bismillahPre && (
                    <span className="block text-center text-[0.9em] leading-[2.2] text-[#6d5a2c] dark:text-[#d9c592]">{bismillah}</span>
                  )}
                  <span className={startsPage ? "" : "inline"}>{verse.text}</span>
                  <span className="mx-1 inline-grid h-[1.5em] w-[1.5em] translate-y-[0.1em] place-items-center rounded-full border border-gold/55 text-[0.55em] leading-none text-[#8a6f2e] dark:text-[#d9c592]">
                    {formatNumber(verse.ayah, lang)}
                  </span>{" "}
                </span>
              );
            })}
          </div>

          <div className="mt-6 text-center text-[11px] tabular-nums text-[#8a7d5f] dark:text-[#9a917a]">
            {formatNumber(page, lang)}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        {prev ? (
          <Link
            href={`/${lang}/quran/mushaf/${prev}`}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-xs font-medium transition-colors hover:bg-surface-2"
          >
            {lang === "ar" ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
            {t["common.previous"]}
          </Link>
        ) : (
          <span />
        )}
        <span
          dir="ltr"
          style={{ unicodeBidi: "isolate" }}
          className="inline-flex items-center text-[11px] tabular-nums text-muted"
        >
          <span data-testid="mushaf-page">{formatNumber(page, lang)}</span>
          <span className="px-1" aria-hidden="true">
            /
          </span>
          <span data-testid="mushaf-total">{formatNumber(totalPages, lang)}</span>
        </span>
        {next ? (
          <Link
            href={`/${lang}/quran/mushaf/${next}`}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-xs font-medium transition-colors hover:bg-surface-2"
          >
            {t["common.next"]}
            {lang === "ar" ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
