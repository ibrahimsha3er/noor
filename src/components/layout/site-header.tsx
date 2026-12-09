"use client";

import { Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { BrandMark } from "@/components/brand/logo";
import { LocaleSwitch } from "@/components/layout/locale-switch";
import { ThemeCycle } from "@/components/layout/theme-cycle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { DictKey, Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type NavItem = { key: DictKey; href: string };

function navItems(lang: Locale): NavItem[] {
  return [
    { key: "nav.home", href: `/${lang}` },
    { key: "nav.quran", href: `/${lang}/quran` },
    { key: "nav.tafsir", href: `/${lang}/tafsir` },
    { key: "nav.adhkar", href: `/${lang}/adhkar` },
    { key: "nav.hadith", href: `/${lang}/hadith` },
    { key: "nav.prayer", href: `/${lang}/prayer-times` },
    { key: "nav.about", href: `/${lang}/about` },
  ];
}

/**
 * Header controls, kept to four on desktop: search, the account menu (account +
 * settings), the language switch and the theme button. Everything stays a real
 * link or button, so the tab order and the focus ring are unchanged.
 */
export function SiteHeader({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const pathname = usePathname() || "";
  const [open, setOpen] = useState(false);
  const items = navItems(lang);

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === `/${lang}` ? pathname === href : pathname.startsWith(href));

  return (
    <header
      data-chrome="true"
      className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70"
    >
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link href={`/${lang}`} aria-label={t["brand.name"]} className="shrink-0">
          <BrandMark />
        </Link>

        <nav aria-label={t["nav.main"]} className="hidden items-center lg:flex">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "relative rounded-full px-2.5 py-2 text-[13px] font-medium transition-colors after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] xl:px-3",
                isActive(item.href) ? "bg-surface-2 text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {t[item.key]}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/${lang}/search`}
            aria-label={t["common.search"]}
            className="grid h-9 w-9 place-items-center rounded-full border border-border bg-surface/70 text-muted transition-colors hover:text-foreground"
          >
            <Search className="h-4 w-4" strokeWidth={1.8} />
          </Link>
          <AccountMenu lang={lang} />
          <LocaleSwitch lang={lang} className="hidden sm:inline-flex" />
          <ThemeCycle lang={lang} />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? t["nav.closeMenu"] : t["nav.openMenu"]}
            className="grid h-9 w-9 place-items-center rounded-full border border-border bg-surface/70 text-foreground lg:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-surface lg:hidden">
          <nav className="container-page flex flex-col py-3">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-xl px-3 py-3 text-sm font-medium",
                  isActive(item.href) ? "bg-surface-2 text-foreground" : "text-muted",
                )}
              >
                {t[item.key]}
              </Link>
            ))}
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
              <LocaleSwitch lang={lang} />
              <ThemeToggle lang={lang} />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
