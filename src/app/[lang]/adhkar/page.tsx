import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ADHKAR_CHAPTERS, ADHKAR_PROVENANCE, adhkarTotals } from "@/lib/adhkar";
import { getDict, isLocale } from "@/lib/i18n";
import { formatNumber } from "@/lib/utils";

type Params = { lang: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["adhkar.title"], description: t["adhkar.subtitle"] };
}

export default async function AdhkarPage({ params }: { params: Promise<Params> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const totals = adhkarTotals();

  return (
    <div className="container-page py-10">
      <PageHero
        eyebrow={t["brand.name"]}
        title={t["adhkar.title"]}
        subtitle={t["adhkar.subtitle"]}
        meta={
          <span>
            {formatNumber(totals.chapters, lang)} {t["adhkar.chapters"]} · {formatNumber(totals.items, lang)} {t["adhkar.items"]} ·{" "}
            {ADHKAR_PROVENANCE.work}
          </span>
        }
      />

      <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {ADHKAR_CHAPTERS.map((chapter) => (
          <Link
            key={chapter.id}
            href={`/${lang}/adhkar/${chapter.id}`}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm transition-colors hover:border-gold/40 hover:bg-gold/[0.04]"
          >
            <span className="truncate font-medium">{chapter.title}</span>
            <span className="shrink-0 text-[11px] tabular-nums text-muted">{formatNumber(chapter.items.length, lang)}</span>
          </Link>
        ))}
      </div>

      {lang === "en" && (
        <p className="mt-6 rounded-2xl border border-border bg-surface-2 px-4 py-3 text-xs leading-relaxed text-foreground/80">
          {t["adhkar.arabicNote"]}
        </p>
      )}
      <p className="mt-6 text-[11px] text-muted">{t["adhkar.note"]}</p>
      <p className="mt-1 text-[11px] text-muted">
        {ADHKAR_PROVENANCE.author} · {ADHKAR_PROVENANCE.publisher}
      </p>
    </div>
  );
}
