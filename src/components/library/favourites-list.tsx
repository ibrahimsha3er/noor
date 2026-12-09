"use client";

import Link from "next/link";
import { Bookmark as BookmarkIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useEffect, useState } from "react";
import { getDict, type Locale } from "@/lib/i18n";
import { readBookmarks, removeBookmark, type Bookmark } from "@/lib/storage";
import { formatNumber } from "@/lib/utils";

export function FavouritesList({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  // The server renders the empty state, so the page has real content on first paint;
  // the effect only fills in stored bookmarks.
  const [items, setItems] = useState<Bookmark[]>([]);

  useEffect(() => {
    const read = () => setItems(readBookmarks());
    read();
    // Re-read after a sync pull writes new rows into localStorage.
    window.addEventListener("noor:storage", read);
    return () => window.removeEventListener("noor:storage", read);
  }, []);

  if (!items.length) {
    return (
      <EmptyState
        icon={BookmarkIcon}
        title={t["empty.favourites.title"]}
        description={t["favourites.empty"]}
        action={{ href: `/${lang}/quran/1`, label: t["empty.favourites.action"] }}
      />
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((entry) => (
        <li key={`${entry.surah}:${entry.ayah}`} className="rounded-3xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/${lang}/quran/${entry.surah}?ayah=${entry.ayah}`}
              className="text-xs font-medium text-gold hover:underline"
            >
              {entry.surahName} · {t["common.ayah"]} {formatNumber(entry.ayah, lang)}
            </Link>
            <button
              type="button"
              onClick={() => {
                removeBookmark(entry.surah, entry.ayah);
                setItems(readBookmarks());
              }}
              className="text-[11px] font-medium text-muted underline-offset-4 hover:text-foreground hover:underline"
            >
              {t["favourites.remove"]}
            </button>
          </div>
          <p className="quran-text mt-2 line-clamp-3 text-right text-[1.15rem] leading-[2]">{entry.text}</p>
        </li>
      ))}
    </ul>
  );
}
