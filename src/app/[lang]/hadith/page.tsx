import { BookX, SearchX } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HADITH_SOURCE, getHadithCategories, getHadithList } from "@/lib/hadith";
import { getDict, isLocale } from "@/lib/i18n";
import { cn, formatNumber } from "@/lib/utils";

type Params = { lang: string };
type Search = { category?: string; page?: string; q?: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["hadith.title"], description: t["hadith.subtitle"] };
}

export default async function HadithPage({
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

  const categories = await getHadithCategories(lang);
  const active = categories.find((item) => item.id === search.category) ?? null;
  const page = Math.max(Number(search.page) || 1, 1);
  const filter = (search.q ?? "").trim();
  const items = active ? await getHadithList(lang, active.id, page) : [];
  const visible = filter ? items.filter((item) => item.title.includes(filter)) : items;

  return (
    <div className="container-page py-10">
      <PageHero eyebrow={t["brand.name"]} title={t["hadith.title"]} subtitle={t["hadith.subtitle"]} />

      {categories.length === 0 ? (
        <EmptyState icon={BookX} title={t["empty.hadith.title"]} description={t["hadith.empty"]} className="mt-6" />
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/${lang}/hadith?category=${category.id}`}
                className={cn(
                  "rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
                  active?.id === category.id
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border text-muted hover:bg-surface-2 hover:text-foreground",
                )}
              >
                {category.title}
                <span className="ms-1.5 text-[11px] text-muted">{formatNumber(category.count, lang)}</span>
              </Link>
            ))}
          </div>

          {active && (
            <section className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">{active.title}</h2>
                <form action={`/${lang}/hadith`} method="get" className="flex items-center gap-2">
                  <input type="hidden" name="category" value={active.id} />
                  <input
                    type="search"
                    name="q"
                    defaultValue={filter}
                    placeholder={t["hadith.filter"]}
                    className="w-48 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                  <button type="submit" className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground">
                    {t["common.search"]}
                  </button>
                </form>
              </div>
              <ul className="mt-3 space-y-2">
                {visible.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/${lang}/hadith/${item.id}`}
                      className="block rounded-2xl border border-border bg-surface px-4 py-3 text-sm transition-colors hover:border-gold/40 hover:bg-gold/[0.04]"
                    >
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
              {visible.length === 0 && (
                <EmptyState bare icon={SearchX} title={t["empty.search.title"]} description={t["search.empty"]} className="mt-3" />
              )}
              <div className="mt-4 flex items-center gap-3 text-xs">
                {page > 1 && (
                  <Link href={`/${lang}/hadith?category=${active.id}&page=${page - 1}`} className="text-muted hover:text-foreground">
                    ← {t["hadith.prev"]}
                  </Link>
                )}
                {items.length === 20 && (
                  <Link href={`/${lang}/hadith?category=${active.id}&page=${page + 1}`} className="text-muted hover:text-foreground">
                    {t["hadith.more"]} →
                  </Link>
                )}
              </div>
            </section>
          )}
        </>
      )}

      <p className="mt-8 border-t border-border pt-4 text-[11px] text-muted">
        {t["hadith.note"]} {HADITH_SOURCE.name} · {HADITH_SOURCE.publisher}
      </p>
    </div>
  );
}
