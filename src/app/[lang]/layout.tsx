import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AudioBar } from "@/components/audio/audio-bar";
import { AuthProvider } from "@/components/auth/auth-provider";
import { AudioProvider } from "@/components/audio/audio-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker";
import { SiteHeader } from "@/components/layout/site-header";
import { ThemeProvider } from "@/components/providers";
import { dirFor, getDict, isLocale, locales, type Locale } from "@/lib/i18n";
import "../globals.css";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "ar";
  const t = getDict(locale);
  const isAr = locale === "ar";

  const title = isAr ? "نور — منصة قرآنية متكاملة" : "NOOR — a Quran platform";
  const description = isAr
    ? "اقرأ القرآن الكريم بالرسم العثماني، تابع وردك، واعرف مواقيت صلاتك — منصة نور الإسلامية."
    : "Read the Quran in the Uthmani script, keep your daily portion, and follow your prayer times.";

  return {
    title: { default: title, template: isAr ? "%s · نور" : "%s · NOOR" },
    description,
    applicationName: "NOOR",
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    alternates: { languages: { ar: "/ar", en: "/en" } },
    openGraph: {
      title,
      description,
      siteName: "NOOR",
      locale: isAr ? "ar_EG" : "en_US",
      type: "website",
    },
    icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
    robots: { index: true, follow: true },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  return (
    <html lang={lang} dir={dirFor(lang)} suppressHydrationWarning className={`${plex.variable} ${inter.variable}`}>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <ThemeProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-5 focus:py-2 focus:text-sm focus:text-primary-foreground"
          >
            {t["a11y.skipToContent"]}
          </a>
          <AuthProvider lang={lang}>
            <AudioProvider>
              <SiteHeader lang={lang} />
              <main id="main">{children}</main>
              <SiteFooter lang={lang} />
              <AudioBar lang={lang} />
              <ServiceWorkerRegistration />
            </AudioProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
