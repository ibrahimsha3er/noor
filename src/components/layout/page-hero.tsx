import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageHeroProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  titleClassName?: string;
  className?: string;
};

/** Deep-green page header used on every interior page, matching the home hero. */
export function PageHero({ eyebrow, title, subtitle, meta, actions, titleClassName, className }: PageHeroProps) {
  return (
    <header className={cn("relative overflow-hidden rounded-[2rem] text-primary-foreground", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(120%_140%_at_50%_-30%,#125844_0%,#0b3a2f_55%,#082a26_100%)]" />
      <div className="pattern-islamic pointer-events-none absolute inset-0 opacity-[0.17]" aria-hidden="true" />
      <div className="pointer-events-none absolute -start-16 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-[#d3ad63]/12 blur-3xl" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#d3ad63]/45 to-transparent" />
      <div className="relative px-6 py-7 sm:px-9 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            {eyebrow && <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#e6cf9a]">{eyebrow}</p>}
            <h1 className={cn("mt-2 text-[clamp(1.7rem,3.6vw,2.4rem)] font-semibold leading-tight text-[#f8f4e8]", titleClassName)}>
              {title}
            </h1>
            {subtitle && <p className="mt-2.5 text-sm leading-relaxed text-[#f8f4e8]/75">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {meta && <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-[#f8f4e8]/75">{meta}</div>}
      </div>
    </header>
  );
}
