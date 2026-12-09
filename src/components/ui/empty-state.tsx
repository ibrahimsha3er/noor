import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: { href: string; label: string };
  /** Drop the card chrome when the state already sits inside a card. */
  bare?: boolean;
  align?: "start" | "center";
  className?: string;
};

/** Shared empty / unavailable state: icon, one short title, a reason, and an optional way forward. */
export function EmptyState({ icon: Icon, title, description, action, bare, align = "start", className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" ? "items-center text-center" : "items-start text-start",
        bare ? "py-2" : "surface-card p-6 sm:p-7",
        className,
      )}
    >
      {Icon && (
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </span>
      )}
      <div className="max-w-md">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && <p className="mt-1.5 text-xs leading-relaxed text-muted">{description}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex h-9 items-center rounded-full border border-border px-4 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
