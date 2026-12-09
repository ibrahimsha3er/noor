import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountPanel } from "@/components/auth/account-panel";
import { PageHero } from "@/components/layout/page-hero";
import { getDict, isLocale } from "@/lib/i18n";

type Params = { lang: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "ar");
  return { title: t["account.title"], description: t["account.subtitle"] };
}

export default async function AccountPage({ params }: { params: Promise<Params> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  return (
    <div className="container-page py-10">
      <PageHero eyebrow={t["brand.name"]} title={t["account.title"]} subtitle={t["account.subtitle"]} className="mb-8" />
      <AccountPanel lang={lang} />
    </div>
  );
}
