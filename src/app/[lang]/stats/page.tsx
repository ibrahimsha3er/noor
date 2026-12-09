import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { notFound } from "next/navigation";
import { ReadingStats } from "@/components/library/reading-stats";
import { getDict, isLocale } from "@/lib/i18n";

type Params = { lang: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["stats.title"], description: t["stats.subtitle"] };
}

export default async function StatsPage({ params }: { params: Promise<Params> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  return (
    <div className="container-page py-10">
      <PageHero eyebrow={t["brand.name"]} title={t["stats.title"]} subtitle={t["stats.subtitle"]} className="mb-6" />
      <ReadingStats lang={lang} />
    </div>
  );
}
