import type { CSSProperties } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";

export function SiteFooter({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const year = new Date().getFullYear();

  const links: Array<{ label: string; href: string }> = [
    { label: t["nav.quran"], href: `/${lang}/quran` },
    { label: t["nav.prayer"], href: `/${lang}/prayer-times` },
    { label: t["nav.search"], href: `/${lang}/search` },
    { label: t["nav.about"], href: `/${lang}/about` },
    { label: t["nav.calendar"], href: `/${lang}/calendar` },
    { label: t["nav.favourites"], href: `/${lang}/favourites` },
    { label: t["nav.stats"], href: `/${lang}/stats` },
    { label: t["nav.settings"], href: `/${lang}/settings` },
  ];

  return (
    <footer
      data-chrome="true"
      className="relative mt-24 overflow-hidden border-t border-[#d3ad63]/25 bg-[radial-gradient(120%_140%_at_50%_-20%,#0f4a39_0%,#0a2f2a_55%,#061620_100%)] text-[#f8f4e8]"
      style={{ "--muted": "#a9bdb4", "--foreground": "#f8f4e8", "--border": "rgba(248,244,232,0.14)" } as CSSProperties}
    >
      <div className="pattern-islamic pointer-events-none absolute inset-0 opacity-[0.10]" aria-hidden="true" />
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <div className="flex items-center gap-3">
            <Logo size={32} />
            <div>
              <p className="text-base font-semibold">نور · NOOR</p>
              <p className="text-xs text-muted">{t["brand.tagline"]}</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">{t["footer.note"]}</p>
        </div>

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{t["footer.links"]}</p>
          <ul className="space-y-2 text-sm">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-block py-1 text-foreground/80 transition-colors hover:text-[#e6cf9a]">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{t["footer.sources"]}</p>
          <ul className="space-y-2 text-sm text-foreground/80">
            <li>
              <a
                href="https://api.quran.com"
                target="_blank"
                rel="noreferrer noopener"
                className="transition-colors hover:text-[#e6cf9a]"
              >
                Quran.com API — Uthmani text
              </a>
            </li>
            <li>
              <a href="https://hadeethenc.com" target="_blank" rel="noreferrer noopener" className="transition-colors hover:text-[#e6cf9a]">
                HadeethEnc — hadith with grade and reference
              </a>
            </li>
            <li>
              <a href="https://www.hisnmuslim.com" target="_blank" rel="noreferrer noopener" className="transition-colors hover:text-[#e6cf9a]">
                Hisn al-Muslim — adhkar
              </a>
            </li>
            <li>
              <a
                href="https://alquran.cloud"
                target="_blank"
                rel="noreferrer noopener"
                className="transition-colors hover:text-[#e6cf9a]"
              >
                AlQuran Cloud — Tanzil text, page &amp; juz map
              </a>
            </li>
            <li>
              <a
                href="https://www.tanzil.net"
                target="_blank"
                rel="noreferrer noopener"
                className="transition-colors hover:text-[#e6cf9a]"
              >
                Tanzil.net — Uthmani source
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-muted sm:flex-row">
          <p>
            © {year} NOOR — {t["footer.rights"]}
          </p>
          <p>{t["footer.builtWith"]}</p>
        </div>
      </div>
    </footer>
  );
}
