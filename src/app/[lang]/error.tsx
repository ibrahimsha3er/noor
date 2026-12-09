"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { getDict } from "@/lib/i18n";

/** Route-level error boundary: keeps the shell, explains the failure, offers retry and a way home. */
export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname();
  const lang = pathname?.startsWith("/en") ? "en" : "ar";
  const t = getDict(lang);

  useEffect(() => {
    console.error("NOOR route error", error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="w-full max-w-xl">
        <EmptyState icon={AlertTriangle} title={t["error.title"]} description={t["error.body"]} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.8} />
            {t["error.retry"]}
          </button>
          <Link
            href={`/${lang}`}
            className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            {t["error.home"]}
          </Link>
          {error.digest && (
            <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="font-latin text-[11px] text-muted">
              {t["error.digest"]}: {error.digest}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
