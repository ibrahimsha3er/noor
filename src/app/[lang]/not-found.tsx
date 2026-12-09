"use client";

import { Compass } from "lucide-react";
import { usePathname } from "next/navigation";
import { EmptyState } from "@/components/ui/empty-state";
import { getDict } from "@/lib/i18n";

/** 404 inside a locale: keeps the site shell and points back to the reader's own language. */
export default function LocaleNotFound() {
  const pathname = usePathname();
  const lang = pathname?.startsWith("/en") ? "en" : "ar";
  const t = getDict(lang);

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-20">
      <div className="w-full max-w-xl">
        <p className="text-center text-[11px] font-medium uppercase tracking-[0.18em] text-gold">404</p>
        <EmptyState
          align="center"
          icon={Compass}
          title={t["notFound.title"]}
          description={t["notFound.body"]}
          action={{ href: `/${lang}`, label: t["notFound.back"] }}
          className="mt-4"
        />
      </div>
    </div>
  );
}
