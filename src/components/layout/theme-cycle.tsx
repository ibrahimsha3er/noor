"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";

const ORDER = ["light", "dark", "system"] as const;
type Mode = (typeof ORDER)[number];

/**
 * One button that cycles light → dark → system, for the header where a
 * three-button group is too wide. The explicit three-way control stays on the
 * settings page and in the mobile menu.
 */
export function ThemeCycle({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current: Mode = mounted && (ORDER as readonly string[]).includes(theme ?? "") ? ((theme ?? "system") as Mode) : "system";
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
  const labels: Record<Mode, string> = {
    light: t["common.light"],
    dark: t["common.dark"],
    system: t["common.system"],
  };
  const Icon = current === "light" ? Sun : current === "dark" ? Moon : Monitor;

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`${t["common.theme"]}: ${labels[current]}`}
      title={`${t["common.theme"]}: ${labels[current]}`}
      className="grid h-9 w-9 place-items-center rounded-full border border-border bg-surface/70 text-muted transition-colors hover:text-foreground"
    >
      <Icon className="h-4 w-4" strokeWidth={1.8} />
    </button>
  );
}
