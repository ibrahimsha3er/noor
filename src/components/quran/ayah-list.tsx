import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import type { Verse } from "@/lib/quran";
import { formatNumber } from "@/lib/utils";
import { IconSprite } from "./icon-sprite";

/**
 * The ayah list is server-rendered on purpose: 286 cards of client components
 * (five buttons each) is what made Al-Baqarah block the main thread for 651ms on
 * a weak phone. The markup is identical to before; only the handlers moved, to a
 * single delegated listener in <Reader> (see reader.tsx), which reads
 * data-action / data-ayah off the element that was clicked.
 *
 * State that changes a card's look is carried by classes and data attributes
 * (.is-active, .is-playing, [data-saved="true"]) so React never has to own 286
 * component instances.
 */
/** A sprite reference: the path data lives once in icon-sprite.tsx, not 286 times. */
function Ic({ icon, as, className }: { icon: string; as?: string; className?: string }) {
  return (
    <svg data-icon={as ?? icon} className={className ?? "h-4 w-4"} aria-hidden="true" focusable="false">
      <use href={`#ic-${icon}`} />
    </svg>
  );
}

export function AyahList({
  lang,
  verses,
  showSurahName = false,
}: {
  lang: Locale;
  verses: Verse[];
  showSurahName?: boolean;
}) {
  const t = getDict(lang);

  return (
    <>
      <IconSprite />
      {verses.map((verse) => (
        <article
          key={`${verse.surah}:${verse.ayah}`}
          id={`ayah-${verse.ayah}`}
          data-ayah={verse.ayah}
          data-surah={verse.surah}
          data-saved="false"
          className="reader-ayah-card group rounded-2xl border px-4 py-4 transition-colors sm:px-5"
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <span className="mt-2 grid h-8 min-w-8 shrink-0 place-items-center rounded-full border border-gold/35 bg-gold/[0.08] px-2 text-[11px] font-semibold tabular-nums text-gold">
              {formatNumber(verse.ayah, lang)}
            </span>
            <div className="min-w-0 flex-1">
              {showSurahName && (
                <p className="mb-1 text-[11px] font-medium tracking-wide text-muted">
                  {verse.surahName} · {formatNumber(verse.surah, lang)}:{formatNumber(verse.ayah, lang)}
                </p>
              )}
              <p className="quran-text reader-ayah text-foreground">{verse.text}</p>

              <div className="mt-3 flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  data-action="play"
                  aria-label={t["audio.play"]}
                  title={t["audio.play"]}
                  className="ayah-play grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-surface-2"
                >
                  <Ic icon="play" />
                  <Ic icon="pause" />
                </button>
                <button
                  type="button"
                  data-action="bookmark"
                  aria-pressed="false"
                  aria-label={t["common.bookmark"]}
                  title={t["common.bookmark"]}
                  className="ayah-bookmark grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2"
                >
                  <Ic icon="bookmark" as="unsaved" />
                  <Ic icon="star" as="saved" />
                </button>
                <button
                  type="button"
                  data-action="copy"
                  aria-label={t["common.copy"]}
                  title={t["common.copy"]}
                  className="grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  <Ic icon="copy" />
                </button>
                <button
                  type="button"
                  data-action="share"
                  aria-label={t["common.share"]}
                  title={t["common.share"]}
                  className="grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  <Ic icon="share" />
                </button>
                <Link
                  href={`/${lang}/tafsir?surah=${verse.surah}&ayah=${verse.ayah}`}
                  aria-label={t["reader.tafsir"]}
                  title={t["reader.tafsir"]}
                  className="grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  <Ic icon="tafsir" />
                </Link>
                <span className="ms-auto text-[10.5px] text-muted/70">
                  {t["common.page"]} {formatNumber(verse.page, lang)}
                </span>
              </div>
            </div>
          </div>
        </article>
      ))}
    </>
  );
}
