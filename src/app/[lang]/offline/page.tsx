import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict, isLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Offline" };

export default async function OfflinePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-gold">NOOR</p>
      <h1 className="mt-3 text-2xl font-semibold">
        {lang === "ar" ? "لا يوجد اتصال بالإنترنت" : "You are offline"}
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        {lang === "ar"
          ? "الصفحات التي زرتها محفوظة على جهازك ويمكنك فتحها من جديد. سيعود كل شيء عند رجوع الاتصال."
          : "Pages you visited are saved on your device and still open. Everything else returns when you are back online."}
      </p>
      <Link href={`/${lang}/quran`} className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground">
        {t["nav.quran"]}
      </Link>
    </div>
  );
}
