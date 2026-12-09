"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function ThemeToggle({ lang, className }: { lang: Locale; className?: string }) {
  const t = getDict(lang);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const options = [
    { id: "light", icon: Sun, label: t["common.light"] },
    { id: "dark", icon: Moon, label: t["common.dark"] },
    { id: "system", icon: Monitor, label: t["common.system"] },
  ];

  return (
    <div
      role="group"
      aria-label={t["common.theme"]}
      className={cn("inline-flex items-center gap-0.5 rounded-full border border-border bg-surface/70 p-1", className)}
    >
      {options.map(({ id, icon: Icon, label }) => {
        const active = mounted && theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-label={label}
            aria-pressed={active}
            title={label}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-full transition-colors",
              active ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
            )}
          >
            <Icon className="h-[15px] w-[15px]" strokeWidth={1.8} />
          </button>
        );
      })}
    </div>
  );
}
