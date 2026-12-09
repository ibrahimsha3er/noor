import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { notFound } from "next/navigation";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { getDict, isLocale } from "@/lib/i18n";

type Params = { lang: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["settings.title"], description: t["settings.subtitle"] };
}

export default async function SettingsPage({ params }: { params: Promise<Params> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  return (
    <div className="container-page py-10">
      <PageHero eyebrow={t["brand.name"]} title={t["settings.title"]} subtitle={t["settings.subtitle"]} className="mb-8" />
      <SettingsPanel lang={lang} />
    </div>
  );
}
