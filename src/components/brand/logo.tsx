import { cn } from "@/lib/utils";

/**
 * The mark: two overlapping squares forming an eight-fold star (rub' al-hizb),
 * the geometric motif the whole design system is built on.
 */
export function Logo({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("text-gold", className)}
    >
      <rect x="8.5" y="8.5" width="23" height="23" stroke="currentColor" strokeWidth="1.4" opacity="0.85" />
      <rect
        x="8.5"
        y="8.5"
        width="23"
        height="23"
        stroke="currentColor"
        strokeWidth="1.4"
        transform="rotate(45 20 20)"
        opacity="0.55"
      />
      <circle cx="20" cy="20" r="3.4" fill="currentColor" />
    </svg>
  );
}

export function BrandMark({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Logo size={compact ? 30 : 34} />
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-semibold tracking-tight">نور</span>
        {!compact && <span className="mt-0.5 text-[10px] tracking-[0.18em] text-muted">NOOR</span>}
      </span>
    </span>
  );
}
