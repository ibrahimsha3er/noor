import { BookOpen } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui/empty-state";
import { ADHKAR_PROVENANCE, getAdhkarChapter } from "@/lib/adhkar";
import { getDict, isLocale } from "@/lib/i18n";
import { formatNumber } from "@/lib/utils";

type Params = { lang: string; id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const chapter = getAdhkarChapter(Number(id));
  return { title: chapter ? chapter.title : "—" };
}

export default async function AdhkarChapterPage({ params }: { params: Promise<Params> }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const chapter = getAdhkarChapter(Number(id));
  if (!chapter) notFound();
  const t = getDict(lang);

  return (
    <div className="container-page py-10">
      <Link href={`/${lang}/adhkar`} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground">
        ← {t["adhkar.all"]}
      </Link>

      <PageHero
        eyebrow={t["adhkar.title"]}
        title={chapter.title}
        meta={
          <span>
            {formatNumber(chapter.items.length, lang)} {t["adhkar.items"]} · {ADHKAR_PROVENANCE.work}
          </span>
        }
        className="mt-5 mb-7"
      />

      {chapter.items.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={t["empty.adhkar.title"]}
          action={{ href: `/${lang}/adhkar`, label: t["empty.adhkar.action"] }}
        />
      ) : (
      <ol className="space-y-4">
        {chapter.items.map((item, index) => (
          <li key={item.id} className="rounded-3xl border border-border bg-surface p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="grid h-7 min-w-7 place-items-center rounded-full border border-gold/35 bg-gold/[0.08] px-2 text-[11px] font-semibold tabular-nums text-gold">
                {formatNumber(index + 1, lang)}
              </span>
              {item.repeat > 1 && (
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                  {t["adhkar.repeat"]} {formatNumber(item.repeat, lang)}
                </span>
              )}
            </div>
            <p className="quran-text text-right text-[clamp(1.15rem,2.4vw,1.45rem)] leading-[2.1]">{item.text}</p>
            {item.audio && (
              <audio controls preload="none" src={item.audio} className="mt-4 h-9 w-full max-w-md" aria-label={`${chapter.title} ${index + 1}`} />
            )}
          </li>
        ))}
      </ol>
      )}

      <p className="mt-8 border-t border-border pt-4 text-[11px] text-muted">
        {t["adhkar.source"]}: {ADHKAR_PROVENANCE.work} — {ADHKAR_PROVENANCE.author} · {ADHKAR_PROVENANCE.publisher}
      </p>
    </div>
  );
}
