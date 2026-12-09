/**
 * Pure merge rules for cross-device sync. No browser APIs, no network: the sync
 * engine feeds these and the tests exercise them directly.
 */

export type BookmarkLike = { surah: number; ayah: number; surahName: string; text: string; at: number };
export type RemoteFavourite = {
  surah: number;
  ayah: number;
  surah_name: string | null;
  text: string | null;
  created_at: string;
};

export type PositionLike = { surah: number; ayah: number; page: number; at: number };
export type RemotePosition = { surah: number; ayah: number; page: number | null; updated_at: string };

/** Union of both sides, earliest save time kept, newest first, capped. */
export function mergeBookmarks(local: BookmarkLike[], remote: RemoteFavourite[], limit = 200): BookmarkLike[] {
  const merged = new Map<string, BookmarkLike>();
  for (const entry of local) merged.set(`${entry.surah}:${entry.ayah}`, entry);
  for (const row of remote) {
    const key = `${row.surah}:${row.ayah}`;
    const at = Date.parse(row.created_at) || Date.now();
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, { surah: row.surah, ayah: row.ayah, surahName: row.surah_name ?? "", text: row.text ?? "", at });
    } else if (at && at < existing.at) {
      merged.set(key, { ...existing, at });
    }
  }
  return [...merged.values()].sort((a, b) => b.at - a.at).slice(0, limit);
}

/** Per-surah: the newer timestamp wins, so the furthest real progress survives. */
export function mergePositions(
  local: Record<string, PositionLike>,
  remote: RemotePosition[],
): { log: Record<string, PositionLike>; added: number } {
  const log: Record<string, PositionLike> = { ...local };
  let added = 0;
  for (const row of remote) {
    const at = Date.parse(row.updated_at) || 0;
    const current = log[String(row.surah)];
    if (!current) {
      log[String(row.surah)] = { surah: row.surah, ayah: row.ayah, page: row.page ?? 0, at };
      added += 1;
    } else if (at > current.at) {
      log[String(row.surah)] = { surah: row.surah, ayah: row.ayah, page: row.page ?? 0, at };
    }
  }
  return { log, added };
}

/** Union of reading days, sorted, capped to the newest `limit` days. */
export function mergeDays(local: string[], remote: string[], limit = 400): { days: string[]; added: number } {
  const set = new Set(local);
  const before = set.size;
  for (const day of remote) if (day) set.add(day);
  return { days: [...set].sort().slice(-limit), added: set.size - before };
}

/** The newest progress row, which becomes "last read". */
export function newestPosition(log: Record<string, PositionLike>): PositionLike | null {
  const rows = Object.values(log);
  if (!rows.length) return null;
  return rows.reduce((best, row) => (row.at > best.at ? row : best), rows[0]);
}

/** Settings travel as one blob: whichever side was edited last wins. */
export function settingsWinner(localAt: number, remoteAt: number, remoteEmpty: boolean): "local" | "remote" {
  if (remoteEmpty) return "local";
  return remoteAt > localAt ? "remote" : "local";
}
