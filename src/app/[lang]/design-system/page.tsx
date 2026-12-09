import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getDict, isLocale, type Locale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Design system" };

const COLORS = [
  { token: "primary", name: "Deep Emerald", value: "#0E4F3C", dark: "#2A8A68" },
  { token: "navy", name: "Dark Navy", value: "#0A1A2B", dark: "#04101A" },
  { token: "background", name: "Soft Cream", value: "#FBF8F1", dark: "#05121B" },
  { token: "gold", name: "Muted Gold", value: "#B28A41", dark: "#D3AD63" },
  { token: "surface", name: "White", value: "#FFFFFF", dark: "#0A1D28" },
  { token: "foreground", name: "Ink", value: "#0C1D28", dark: "#F1EBDC" },
];

export default async function DesignSystemPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);

  return (
    <div className="container-page max-w-5xl py-10 sm:py-14">
      <header className="border-b border-border pb-7">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-gold">Design system</p>
        <h1 className="mt-2 text-[clamp(1.8rem,4.2vw,2.4rem)] font-semibold leading-tight">
          {L("نظام التصميم", "Design system")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          {L(
            "الألوان والخطوط والمكوّنات التي تُبنى بها كل صفحة في نور. القيم هنا هي نفس المتغيّرات المستخدمة في الكود.",
            "The colours, type and components every NOOR page is built from. These are the same tokens the code uses.",
          )}
        </p>
      </header>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{L("الألوان", "Colour")}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLORS.map((color) => (
            <div key={color.token} className="surface-card overflow-hidden">
              <div className="h-16 w-full" style={{ backgroundColor: color.value }} />
              <div className="p-4">
                <p className="text-sm font-medium">{color.name}</p>
                <p className="mt-1 font-mono text-[11px] text-muted">
                  --{color.token} · {color.value}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-muted">
                  dark · {color.dark}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{L("الخطوط", "Typography")}</h2>
        <div className="mt-4 space-y-3">
          <Card>
            <CardContent className="pt-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted">IBM Plex Sans Arabic / Inter</p>
              <p className="mt-2 text-3xl font-semibold leading-tight">نورٌ يرافق قلبك</p>
              <p className="mt-1 text-lg text-muted">A light that stays with your heart</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Amiri Quran — Quran text only</p>
              <p className="quran-text mt-2 text-[26px] leading-[2.2]">ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{L("المكوّنات", "Components")}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{L("الأزرار", "Buttons")}</CardTitle>
              <CardDescription>{L("أربعة أنماط فقط، بحجمين.", "Four variants, two sizes.")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <span className={buttonVariants({ variant: "primary", size: "sm" })}>{t["common.next"]}</span>
              <span className={buttonVariants({ variant: "gold", size: "sm" })}>{t["common.share"]}</span>
              <span className={buttonVariants({ variant: "outline", size: "sm" })}>{t["common.copy"]}</span>
              <span className={buttonVariants({ variant: "soft", size: "sm" })}>{t["common.bookmark"]}</span>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{L("الشارات", "Badges")}</CardTitle>
              <CardDescription>{L("للحالة والمصدر والنوع.", "Status, source and type.")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge tone="emerald">{t["common.meccan"]}</Badge>
              <Badge tone="gold">{t["common.medinan"]}</Badge>
              <Badge tone="muted">{L("شارة محايدة", "Neutral badge")}</Badge>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{L("الزخرفة", "Pattern")}</h2>
        <div className="pattern-islamic mt-4 h-40 rounded-2xl border border-border bg-surface-2" />
        <p className="mt-2 text-xs text-muted">
          {L(
            "نجمة ثمانية (رُبع الحزب) بشفافية منخفضة جداً، تُستخدم في الخلفيات فقط.",
            "An eight-fold star (rub' al-hizb) at very low opacity, used only in backgrounds.",
          )}
        </p>
      </section>
    </div>
  );
}
