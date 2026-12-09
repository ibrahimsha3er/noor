import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Compass,
  Database,
  Feather,
  HeartHandshake,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/card";
import { getDict, type DictKey, type Locale } from "@/lib/i18n";
import type { SurahMeta } from "@/lib/quran";
import type { HadithDetail } from "@/lib/hadith";
import { formatNumber } from "@/lib/utils";
import { getAdhkarChapter } from "@/lib/adhkar";
import { surahDisplayName } from "@/lib/surah-display";

function Arrow({ lang }: { lang: Locale }) {
  return lang === "ar" ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  actionLabel,
  lang,
  tone = "default",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  actionLabel?: string;
  lang: Locale;
  tone?: "default" | "onGreen";
}) {
  const onGreen = tone === "onGreen";
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-gold">{eyebrow}</p>}
        <h2 className={cn("text-2xl font-semibold sm:text-[26px]", onGreen && "text-[#f8f4e8]")}>{title}</h2>
        {description && (
          <p className={cn("mt-2 max-w-xl text-sm leading-relaxed", onGreen ? "text-[#f8f4e8]/70" : "text-muted")}>{description}</p>
        )}
      </div>
      {href && actionLabel && (
        <Link
          href={href}
          className={cn(
            "inline-flex items-center gap-1.5 py-1 text-sm font-medium",
            onGreen ? "text-[#e6cf9a] hover:opacity-80" : "text-primary hover:opacity-80",
          )}
        >
          {actionLabel}
          <Arrow lang={lang} />
        </Link>
      )}
    </div>
  );
}

export function FeaturedSurahs({ lang, surahs }: { lang: Locale; surahs: SurahMeta[] }) {
  const t = getDict(lang);
  return (
    <section>
      <SectionHeading
        eyebrow={t["nav.quran"]}
        title={t["home.popular.title"]}
        description={t["home.popular.subtitle"]}
        href={`/${lang}/quran`}
        actionLabel={t["common.viewAll"]}
        lang={lang}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {surahs.map((surah) => (
          <Link
            key={surah.number}
            href={`/${lang}/quran/${surah.number}`}
            className="group surface-card flex items-center gap-4 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30"
          >
            <span className="relative grid h-12 w-12 shrink-0 place-items-center">
              <span className="absolute inset-0 rotate-45 rounded-[0.7rem] border border-gold/40 bg-gold/5 transition-colors group-hover:border-gold/70" />
              <span className="relative text-[13px] font-semibold tabular-nums text-gold">
                {formatNumber(surah.number, lang)}
              </span>
            </span>
            <span className="min-w-0">
              <span className="quran-text block truncate text-[17px] font-medium">{surahDisplayName(surah.number, surah.name)}</span>
              <span className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
                <span className="truncate font-latin">{surah.englishName}</span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">
                  {formatNumber(surah.ayahCount, lang)} {t["common.ayahs"]}
                </span>
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// Real Hisn al-Muslim chapters: 27 = morning + evening (one chapter in the source),
// 28 = sleep, 25 = after the obligatory prayer.
const ADHKAR: Array<{ key: DictKey; icon: typeof Sun; chapter: number }> = [
  { key: "home.adhkar.morning", icon: Sun, chapter: 27 },
  { key: "home.adhkar.evening", icon: Sunset, chapter: 27 },
  { key: "home.adhkar.sleep", icon: Moon, chapter: 28 },
  { key: "home.adhkar.afterPrayer", icon: HeartHandshake, chapter: 25 },
];

export function AdhkarSection({ lang, onGreen }: { lang: Locale; onGreen?: boolean }) {
  const t = getDict(lang);
  return (
    <section>
      <SectionHeading
        eyebrow={t["nav.adhkar"]}
        title={t["home.adhkar.title"]}
        description={t["home.adhkar.subtitle"]}
        href={`/${lang}/adhkar`}
        actionLabel={t["common.viewAll"]}
        lang={lang}
        tone={onGreen ? "onGreen" : "default"}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ADHKAR.map(({ key, icon: Icon, chapter }) => {
          const data = getAdhkarChapter(chapter);
          const count = data?.items.length ?? 0;
          return (
            <Link
              key={key}
              href={`/${lang}/adhkar/${chapter}`}
              className="surface-card group flex flex-col gap-2 p-5 transition-colors hover:border-primary/30"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
              </span>
              <span className="text-sm font-medium">{t[key]}</span>
              <span className="text-[11px] leading-relaxed text-muted">{data?.title}</span>
              <Badge tone="muted" className="mt-auto w-fit">
                {formatNumber(count, lang)} {t["adhkar.items"]}
              </Badge>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function HadithSection({ lang, onGreen, hadith }: { lang: Locale; onGreen?: boolean; hadith?: HadithDetail | null }) {
  const t = getDict(lang);
  return (
    <section>
      <SectionHeading
        eyebrow={t["nav.hadith"]}
        title={t["home.hadith.title"]}
        description={t["home.hadith.subtitle"]}
        href={`/${lang}/hadith`}
        actionLabel={t["common.viewAll"]}
        lang={lang}
        tone={onGreen ? "onGreen" : "default"}
      />
      {hadith ? (
        <div className="surface-card relative overflow-hidden p-7 sm:p-9">
          <div className="pattern-islamic pointer-events-none absolute -end-14 -top-14 h-52 w-52 opacity-[0.06]" aria-hidden="true" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold/10 text-gold">
                <Feather className="h-4 w-4" strokeWidth={1.7} />
              </span>
              {hadith.grade && (
                <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">{hadith.grade}</span>
              )}
              {hadith.attribution && <span className="text-[11px] text-muted">{hadith.attribution}</span>}
            </div>
            <p className="quran-text mt-4 line-clamp-5 text-right text-[clamp(1.1rem,2.3vw,1.4rem)] leading-[2.05]">{hadith.text}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <span className="max-w-md text-[11px] leading-relaxed text-muted">{hadith.reference || hadith.title}</span>
              <Link
                href={`/${lang}/hadith/${hadith.id}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-2"
              >
                {t["home.hadith.read"]}
                <Arrow lang={lang} />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="surface-card relative overflow-hidden p-7 sm:p-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold/10 text-gold">
                <Feather className="h-5 w-5" strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-sm font-medium">{t["home.hadith.title"]}</p>
                <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-muted">{t["hadith.empty"]}</p>
              </div>
            </div>
            <Link
              href={`/${lang}/hadith`}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 sm:self-auto"
            >
              {t["nav.hadith"]}
              <Arrow lang={lang} />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

const FEATURES: Array<{ icon: typeof ShieldCheck; title: DictKey; desc: DictKey }> = [
  { icon: ShieldCheck, title: "home.features.f1.title", desc: "home.features.f1.desc" },
  { icon: BookOpen, title: "home.features.f2.title", desc: "home.features.f2.desc" },
  { icon: BookMarked, title: "home.features.f3.title", desc: "home.features.f3.desc" },
  { icon: Compass, title: "home.features.f4.title", desc: "home.features.f4.desc" },
  { icon: Database, title: "home.features.f5.title", desc: "home.features.f5.desc" },
  { icon: Sparkles, title: "home.features.f6.title", desc: "home.features.f6.desc" },
];

export function Features({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  return (
    <section>
      <SectionHeading eyebrow={t["brand.name"]} title={t["home.features.title"]} description={t["home.features.subtitle"]} lang={lang} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="surface-card p-6">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-gold/25 bg-gold/[0.07] text-gold">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <h3 className="mt-4 text-[15px] font-semibold">{t[title]}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t[desc]}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
