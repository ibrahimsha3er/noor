"use client";

import { Languages } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Swaps the first path segment (/ar/... <-> /en/...) and keeps the rest of the URL. */
export function LocaleSwitch({ lang, className }: { lang: Locale; className?: string }) {
  const t = getDict(lang);
  const pathname = usePathname() || `/${lang}`;
  const target: Locale = lang === "ar" ? "en" : "ar";
  const rest = pathname.replace(/^\/(ar|en)(?=\/|$)/, "");
  const href = `/${target}${rest}`;

  return (
    <Link
      href={href}
      aria-label={t["common.languageLabel"]}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 text-xs font-medium text-muted transition-colors hover:text-foreground",
        className,
      )}
    >
      <Languages className="h-3.5 w-3.5" strokeWidth={1.8} />
      {t["common.language"]}
    </Link>
  );
}
