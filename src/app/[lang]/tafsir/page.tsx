import { FileQuestion } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict, isLocale, type Locale } from "@/lib/i18n";
import { getSurah, getVerse, surahMetaList } from "@/lib/quran";
import { DEFAULT_TAFSIR, findTafsirSource, getTafsir, sourcesFor, TAFSIR_PROVENANCE } from "@/lib/tafsir";
import { formatNumber } from "@/lib/utils";

type Params = { lang: string };
type Search = { surah?: string; ayah?: string; source?: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["tafsir.title"], description: t["tafsir.subtitle"] };
}

export default async function TafsirPage({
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

  const surahNumber = clampInt(search.surah, 1, 114, 1);
  const surah = getSurah(surahNumber);
  const ayahNumber = clampInt(search.ayah, 1, surah?.ayahCount ?? 1, 1);
  const verse = getVerse(surahNumber, ayahNumber);
  const sources = sourcesFor(lang);
  const source = findTafsirSource(Number(search.source) || DEFAULT_TAFSIR[lang] || sources[0].id, lang);
  const tafsir = source ? await getTafsir(source.id, surahNumber, ayahNumber, lang) : null;

  const surahs = surahMetaList();

  return (
    <div className="container-page py-10">
      <PageHero eyebrow={t["brand.name"]} title={t["tafsir.title"]} subtitle={t["tafsir.subtitle"]} />

      <form action={`/${lang}/tafsir`} method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded-3xl border border-border bg-surface p-4">
        <label className="flex min-w-[13rem] flex-1 flex-col gap-1.5 text-xs text-muted">
          {t["tafsir.source"]}
          <select
            name="source"
            defaultValue={source?.id ?? sources[0].id}
            className="rounded-full border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground outline-none"
          >
            {sources.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[12rem] flex-1 flex-col gap-1.5 text-xs text-muted">
          {t["tafsir.surah"]}
          <select
            name="surah"
            defaultValue={surahNumber}
            className="rounded-full border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground outline-none"
          >
            {surahs.map((item) => (
              <option key={item.number} value={item.number}>
                {formatNumber(item.number, lang)} · {lang === "ar" ? item.name : item.englishName}
              </option>
            ))}
          </select>
        </label>
        <label className="flex w-24 flex-col gap-1.5 text-xs text-muted">
          {t["tafsir.ayah"]}
          <input
            type="number"
            name="ayah"
            min={1}
            max={surah?.ayahCount ?? 1}
            defaultValue={ayahNumber}
            dir="ltr"
            className="rounded-full border border-border bg-surface px-3 py-2 text-center text-xs tabular-nums text-foreground outline-none"
          />
        </label>
        <button type="submit" className="rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground">
          {t["tafsir.show"]}
        </button>
      </form>

      {verse && (
        <section className="mt-6 rounded-3xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-gold">
              {surah?.name} · {t["common.ayah"]} {formatNumber(ayahNumber, lang)}
            </p>
            <div className="flex items-center gap-3 text-[11px]">
              <Link
                href={`/${lang}/quran/${surahNumber}?ayah=${ayahNumber}`}
                className="font-medium text-muted underline-offset-4 hover:text-foreground hover:underline"
              >
                {t["tafsir.openVerse"]}
              </Link>
              <a
                href={`https://quran.com/${surahNumber}/${ayahNumber}`}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-muted underline-offset-4 hover:text-foreground hover:underline"
              >
                {t["tafsir.onQuran"]}
              </a>
            </div>
          </div>
          <p className="quran-text mt-4 text-right text-[clamp(1.4rem,3vw,1.9rem)] leading-[2.1]">{verse.text}</p>
        </section>
      )}

      <section className="mt-4 rounded-3xl border border-border bg-surface p-6">
        {tafsir ? (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <p className="text-sm font-semibold">{tafsir.source.name}</p>
              <p className="text-[11px] text-muted">{tafsir.source.author}</p>
            </div>
            <div className="space-y-4 text-[15px] leading-[2] text-foreground">
              {tafsir.paragraphs.map((paragraph, index) => (
                <p key={`${tafsir.source.id}-${index}`} dir={tafsir.source.language === "arabic" ? "rtl" : "ltr"} className={tafsir.source.language === "arabic" ? "text-right" : "text-left"}>
                  {paragraph}
                </p>
              ))}
            </div>
            <p className="mt-6 border-t border-border pt-3 text-[11px] text-muted">
              {t["tafsir.attribution"]}: {tafsir.source.name} — {tafsir.source.author} · {t["tafsir.via"]}
            </p>
          </>
        ) : (
          <EmptyState bare icon={FileQuestion} title={t["empty.tafsir.title"]} description={t["tafsir.empty"]} />
        )}
      </section>

      <p className="mt-4 text-[11px] text-muted">{t["tafsir.note"]}</p>
      <p className="mt-1 text-[11px] text-muted">
        {TAFSIR_PROVENANCE.catalogue} · {TAFSIR_PROVENANCE.text}
      </p>
    </div>
  );
}

function clampInt(value: string | undefined, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}
