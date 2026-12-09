import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { notFound } from "next/navigation";
import { FavouritesList } from "@/components/library/favourites-list";
import { getDict, isLocale } from "@/lib/i18n";

type Params = { lang: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["favourites.title"], description: t["favourites.subtitle"] };
}

export default async function FavouritesPage({ params }: { params: Promise<Params> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  return (
    <div className="container-page py-10">
      <PageHero eyebrow={t["brand.name"]} title={t["favourites.title"]} subtitle={t["favourites.subtitle"]} className="mb-6" />
      <FavouritesList lang={lang} />
    </div>
  );
}
