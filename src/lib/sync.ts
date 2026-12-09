"use client";

/**
 * Local-first sync with Supabase.
 *
 * localStorage is always the source the UI reads. When a user is signed in, a
 * sync round pulls the server rows, merges them into localStorage, then pushes
 * the merged result back. Every step degrades to "local only" on failure: no
 * account, no network and no Supabase env all leave reading untouched.
 */

import { getSupabaseBrowser } from "./supabase";
import { mergeBookmarks, mergeDays, mergePositions, newestPosition, settingsWinner } from "./sync-merge";
import {
  STORAGE_KEYS,
  loadJson,
  saveJson,
  type Bookmark,
  type LastRead,
  type SurahProgress,
} from "./storage";

export const SYNC_META_KEY = "noor:sync-meta";

export type SyncMeta = { settingsAt: number; lastSyncAt: number | null; lastError: string | null };

export const DEFAULT_SYNC_META: SyncMeta = { settingsAt: 0, lastSyncAt: null, lastError: null };

export function readSyncMeta(): SyncMeta {
  return { ...DEFAULT_SYNC_META, ...loadJson<Partial<SyncMeta>>(SYNC_META_KEY, {}) };
}

export function writeSyncMeta(patch: Partial<SyncMeta>): SyncMeta {
  const next = { ...readSyncMeta(), ...patch };
  saveJson(SYNC_META_KEY, next);
  return next;
}

/** localStorage keys that travel as one settings blob. */
export const SETTING_KEYS: string[] = [
  STORAGE_KEYS.prefs,
  STORAGE_KEYS.city,
  STORAGE_KEYS.method,
  STORAGE_KEYS.reciter,
  STORAGE_KEYS.speed,
  STORAGE_KEYS.volume,
];

export function isSettingKey(key: string): boolean {
  return SETTING_KEYS.includes(key);
}

export function collectSettings(): Record<string, unknown> {
  const blob: Record<string, unknown> = {};
  for (const key of SETTING_KEYS) {
    const value = loadJson<unknown>(key, null);
    if (value !== null && value !== undefined) blob[key] = value;
  }
  return blob;
}

function applySettings(blob: Record<string, unknown>): void {
  for (const key of SETTING_KEYS) {
    const value = blob[key];
    if (value === undefined || value === null) continue;
    saveJson(key, value);
  }
}

type FavouriteRow = { surah: number; ayah: number; surah_name: string | null; text: string | null; created_at: string };
type PositionRow = { surah: number; ayah: number; page: number | null; updated_at: string };
type DayRow = { day: string };
type SettingsRow = { prefs: Record<string, unknown> | null; updated_at: string };

export type SyncResult = { ok: boolean; error?: string; pulled: number; pushed: number };

/**
 * While pulled rows are being written into localStorage we must not treat those
 * writes as local edits, or a sync would schedule the next sync forever.
 */
let applying = false;

export function syncApplying(): boolean {
  return applying;
}

export async function syncNow(userId: string): Promise<SyncResult> {
  const supabase = getSupabaseBrowser();
  if (!supabase) return { ok: false, error: "not-configured", pulled: 0, pushed: 0 };

  try {
    const [favRes, posRes, dayRes, setRes] = await Promise.all([
      supabase.from("noor_favourites").select("surah,ayah,surah_name,text,created_at").eq("user_id", userId),
      supabase.from("noor_positions").select("surah,ayah,page,updated_at").eq("user_id", userId),
      supabase.from("noor_days").select("day").eq("user_id", userId),
      supabase.from("noor_settings").select("prefs,updated_at").eq("user_id", userId).maybeSingle(),
    ]);

    const failure = favRes.error ?? posRes.error ?? dayRes.error ?? setRes.error;
    if (failure) throw new Error(failure.message);

    const remoteFavourites = (favRes.data ?? []) as FavouriteRow[];
    const remotePositions = (posRes.data ?? []) as PositionRow[];
    const remoteDays = (dayRes.data ?? []) as DayRow[];
    const remoteSettings = (setRes.data ?? null) as SettingsRow | null;

    let pulled = 0;

    applying = true;
    try {
      // 1. Favourites: union of both sides, keeping the earliest save time.
      const localBookmarks = loadJson<Bookmark[]>(STORAGE_KEYS.bookmarks, []);
      const mergedList = mergeBookmarks(localBookmarks, remoteFavourites);
      pulled += Math.max(0, mergedList.length - localBookmarks.length);
      if (mergedList.length || localBookmarks.length) saveJson(STORAGE_KEYS.bookmarks, mergedList);

      // 2. Per-surah progress: newest timestamp wins, per surah.
      const log = loadJson<Record<string, SurahProgress>>(STORAGE_KEYS.readingLog, {});
      const positions = mergePositions(log, remotePositions);
      pulled += positions.added;
      saveJson(STORAGE_KEYS.readingLog, positions.log);

      // 3. Last read = the newest progress row.
      const newest = newestPosition(positions.log);
      const localLast = loadJson<LastRead | null>(STORAGE_KEYS.lastRead, null);
      if (newest && (!localLast || newest.at > localLast.at)) {
        saveJson(STORAGE_KEYS.lastRead, { surah: newest.surah, ayah: newest.ayah, page: newest.page, at: newest.at });
      }

      // 4. Reading days: union, capped like the local list.
      const days = mergeDays(loadJson<string[]>(STORAGE_KEYS.readingDays, []), remoteDays.map((row) => row.day));
      pulled += days.added;
      saveJson(STORAGE_KEYS.readingDays, days.days);

      // 5. Settings: the newer side wins as a whole blob.
      const meta = readSyncMeta();
      const remoteAt = remoteSettings ? Date.parse(remoteSettings.updated_at) || 0 : 0;
      const remotePrefs = (remoteSettings?.prefs ?? {}) as Record<string, unknown>;
      const winner = settingsWinner(meta.settingsAt, remoteAt, Object.keys(remotePrefs).length === 0);
      if (winner === "remote") {
        applySettings(remotePrefs);
        writeSyncMeta({ settingsAt: remoteAt });
        pulled += 1;
      }
    } finally {
      applying = false;
    }

    // ---- push the merged state back -------------------------------------
    let pushed = 0;
    const bookmarks = loadJson<Bookmark[]>(STORAGE_KEYS.bookmarks, []);
    if (bookmarks.length) {
      const rows = bookmarks.map((entry) => ({
        user_id: userId,
        surah: entry.surah,
        ayah: entry.ayah,
        surah_name: entry.surahName,
        text: entry.text,
        created_at: new Date(entry.at || Date.now()).toISOString(),
      }));
      const { error } = await supabase.from("noor_favourites").upsert(rows, { onConflict: "user_id,surah,ayah" });
      if (error) throw new Error(error.message);
      pushed += rows.length;
    }
    const localKeys = new Set(bookmarks.map((entry) => `${entry.surah}:${entry.ayah}`));
    for (const row of remoteFavourites) {
      if (localKeys.has(`${row.surah}:${row.ayah}`)) continue;
      const { error } = await supabase
        .from("favourites")
        .delete()
        .eq("user_id", userId)
        .eq("surah", row.surah)
        .eq("ayah", row.ayah);
      if (error) throw new Error(error.message);
    }

    const log = loadJson<Record<string, SurahProgress>>(STORAGE_KEYS.readingLog, {});
    const positionRows = Object.values(log).map((entry) => ({
      user_id: userId,
      surah: entry.surah,
      ayah: entry.ayah,
      page: entry.page,
      updated_at: new Date(entry.at || Date.now()).toISOString(),
    }));
    if (positionRows.length) {
      const { error } = await supabase.from("noor_positions").upsert(positionRows, { onConflict: "user_id,surah" });
      if (error) throw new Error(error.message);
      pushed += positionRows.length;
    }

    const dayRows = loadJson<string[]>(STORAGE_KEYS.readingDays, []).map((day) => ({ user_id: userId, day }));
    if (dayRows.length) {
      const { error } = await supabase.from("noor_days").upsert(dayRows, { onConflict: "user_id,day" });
      if (error) throw new Error(error.message);
      pushed += dayRows.length;
    }

    const meta = readSyncMeta();
    const { error: settingsError } = await supabase.from("noor_settings").upsert(
      {
        user_id: userId,
        prefs: collectSettings(),
        updated_at: new Date(meta.settingsAt || Date.now()).toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (settingsError) throw new Error(settingsError.message);

    writeSyncMeta({ lastSyncAt: Date.now(), lastError: null });
    return { ok: true, pulled, pushed };
  } catch (error) {
    const message = error instanceof Error ? error.message : "sync-failed";
    writeSyncMeta({ lastError: message });
    return { ok: false, error: message, pulled: 0, pushed: 0 };
  }
}

/** Local writes that should trigger a sync round. */
export const SYNC_TRIGGER_KEYS: string[] = [
  STORAGE_KEYS.bookmarks,
  STORAGE_KEYS.lastRead,
  STORAGE_KEYS.readingLog,
  STORAGE_KEYS.readingDays,
  ...SETTING_KEYS,
];

export function isSyncTriggerKey(key: string): boolean {
  return SYNC_TRIGGER_KEYS.includes(key);
}
