"use client";

import { Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Account and settings in one menu, so the header carries four controls instead
 * of six. Keyboard: Enter/Space opens, Tab walks the links, Escape closes and
 * returns focus to the button, and a click outside closes it.
 */
export function AccountMenu({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const items = [
    { href: `/${lang}/account`, label: t["nav.account"], icon: UserRound },
    { href: `/${lang}/settings`, label: t["nav.settings"], icon: Settings },
  ];
  const active = items.some((item) => pathname.startsWith(item.href));

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t["nav.accountMenu"]}
        title={t["nav.accountMenu"]}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-full border text-muted transition-colors hover:text-foreground",
          active ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-surface/70",
        )}
      >
        <UserRound className="h-4 w-4" strokeWidth={1.8} />
      </button>

      {open && (
        <div
          role="group"
          aria-label={t["nav.accountMenu"]}
          className="absolute end-0 top-11 z-50 w-44 overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-lg"
        >
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-2"
            >
              <Icon className="h-4 w-4 text-muted" strokeWidth={1.8} />
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
