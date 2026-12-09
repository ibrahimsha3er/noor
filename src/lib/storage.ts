"use client";

/**
 * Local-first persistence. No account is required to read: the reading position,
 * bookmarks and reader preferences live in this browser until accounts land in
 * phase 7, then the same shapes sync to Supabase.
 */

export const STORAGE_KEYS = {
  lastRead: "noor:last-read",
  bookmarks: "noor:bookmarks",
  prefs: "noor:reader-prefs",
  city: "noor:city",
  method: "noor:method",
  reciter: "noor:reciter",
  speed: "noor:audio-speed",
  volume: "noor:audio-volume",
  audioHistory: "noor:audio-history",
  audioPosition: "noor:audio-position",
  readingLog: "noor:reading-log",
  readingDays: "noor:reading-days",
} as const;

export type LastRead = { surah: number; ayah: number; page: number; at: number };

export type Bookmark = {
  surah: number;
  ayah: number;
  surahName: string;
  text: string;
  at: number;
};

export type ReaderPrefs = { size: number; leading: number; night: boolean };

export const DEFAULT_PREFS: ReaderPrefs = { size: 30, leading: 2.1, night: false };

export function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("noor:storage", { detail: { key } }));
  } catch {
    /* storage full or blocked: reading still works */
  }
}

export function saveLastRead(value: LastRead): void {
  saveJson(STORAGE_KEYS.lastRead, value);
  recordReading(value.surah, value.ayah, value.page);
}

export type SurahProgress = { surah: number; ayah: number; page: number; at: number };

/** Per-surah furthest position plus the days this browser actually read something. */
export function recordReading(surah: number, ayah: number, page: number): void {
  const log = loadJson<Record<string, SurahProgress>>(STORAGE_KEYS.readingLog, {});
  const existing = log[String(surah)];
  if (!existing || ayah >= existing.ayah) {
    log[String(surah)] = { surah, ayah, page, at: Date.now() };
    saveJson(STORAGE_KEYS.readingLog, log);
  }
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const days = loadJson<string[]>(STORAGE_KEYS.readingDays, []);
  if (!days.includes(today)) saveJson(STORAGE_KEYS.readingDays, [...days, today].slice(-400));
}

export function readReadingLog(): SurahProgress[] {
  return Object.values(loadJson<Record<string, SurahProgress>>(STORAGE_KEYS.readingLog, {}));
}

export function readReadingDays(): string[] {
  return loadJson<string[]>(STORAGE_KEYS.readingDays, []);
}

export function removeBookmark(surah: number, ayah: number): void {
  saveJson(
    STORAGE_KEYS.bookmarks,
    readBookmarks().filter((entry) => !(entry.surah === surah && entry.ayah === ayah)),
  );
}

export function readBookmarks(): Bookmark[] {
  return loadJson<Bookmark[]>(STORAGE_KEYS.bookmarks, []);
}

export function toggleBookmark(entry: Bookmark): boolean {
  const list = readBookmarks();
  const index = list.findIndex((b) => b.surah === entry.surah && b.ayah === entry.ayah);
  if (index >= 0) {
    list.splice(index, 1);
    saveJson(STORAGE_KEYS.bookmarks, list);
    return false;
  }
  list.unshift(entry);
  saveJson(STORAGE_KEYS.bookmarks, list.slice(0, 200));
  return true;
}

export function isBookmarked(surah: number, ayah: number): boolean {
  return readBookmarks().some((b) => b.surah === surah && b.ayah === ayah);
}
