import { BookX } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HADITH_SOURCE, getHadith } from "@/lib/hadith";
import { getDict, isLocale } from "@/lib/i18n";

type Params = { lang: string; id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `حديث ${id}` };
}

export default async function HadithDetailPage({ params }: { params: Promise<Params> }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const hadith = await getHadith(lang, id);

  if (!hadith) {
    return (
      <div className="container-page py-10">
        <Link href={`/${lang}/hadith`} className="text-xs font-medium text-muted hover:text-foreground">
          ← {t["hadith.title"]}
        </Link>
        <EmptyState
          icon={BookX}
          title={t["empty.hadith.title"]}
          description={t["hadith.empty"]}
          action={{ href: `/${lang}/hadith`, label: t["empty.hadith.action"] }}
          className="mt-6"
        />
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <Link href={`/${lang}/hadith`} className="text-xs font-medium text-muted hover:text-foreground">
        ← {t["hadith.title"]}
      </Link>

      <article className="mt-5 rounded-3xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          {hadith.grade && (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">{hadith.grade}</span>
          )}
          {hadith.attribution && <span className="text-[11px] text-muted">{hadith.attribution}</span>}
        </div>

        <h1 className="mt-4 text-[clamp(1.2rem,2.4vw,1.5rem)] font-semibold leading-relaxed">{hadith.title}</h1>
        {hadith.intro && !hadith.text.includes(hadith.intro.trim()) && (
          <p className="mt-3 text-sm text-muted">{hadith.intro}</p>
        )}
        <p className="quran-text mt-4 text-right text-[clamp(1.2rem,2.6vw,1.55rem)] leading-[2.1]">{hadith.text}</p>

        {hadith.explanation && (
          <section className="mt-6 border-t border-border pt-4">
            <h2 className="text-xs font-semibold text-muted">{t["hadith.explanation"]}</h2>
            <p className="mt-2 text-[15px] leading-[2]">{hadith.explanation}</p>
          </section>
        )}

        {hadith.hints.length > 0 && (
          <section className="mt-5">
            <h2 className="text-xs font-semibold text-muted">{t["hadith.hints"]}</h2>
            <ul className="mt-2 list-disc space-y-1 ps-5 text-sm leading-relaxed">
              {hadith.hints.map((hint, index) => (
                <li key={index}>{hint}</li>
              ))}
            </ul>
          </section>
        )}

        {hadith.reference && (
          <section className="mt-5 border-t border-border pt-4">
            <h2 className="text-xs font-semibold text-muted">{t["hadith.reference"]}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">{hadith.reference}</p>
          </section>
        )}

        <p className="mt-6 text-[11px] text-muted">
          {t["hadith.source"]}: {HADITH_SOURCE.name} · {HADITH_SOURCE.publisher}
        </p>
      </article>
    </div>
  );
}
