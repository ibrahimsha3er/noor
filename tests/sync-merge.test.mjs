import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeBookmarks, mergeDays, mergePositions, newestPosition, settingsWinner } from "../src/lib/sync-merge.ts";

const bookmark = (surah, ayah, at) => ({ surah, ayah, surahName: `S${surah}`, text: "نص", at });
const remoteFav = (surah, ayah, iso) => ({ surah, ayah, surah_name: `S${surah}`, text: "نص", created_at: iso });

test("bookmarks: union of local and remote without duplicates", () => {
  const merged = mergeBookmarks(
    [bookmark(1, 1, 1000), bookmark(1, 2, 2000)],
    [remoteFav(1, 2, new Date(500).toISOString()), remoteFav(2, 255, new Date(3000).toISOString())],
  );
  assert.equal(merged.length, 3);
  assert.deepEqual(merged.map((b) => `${b.surah}:${b.ayah}`), ["2:255", "1:1", "1:2"]);
});

test("bookmarks: the earliest save time wins for a shared bookmark", () => {
  const merged = mergeBookmarks([bookmark(1, 1, 9000)], [remoteFav(1, 1, new Date(1000).toISOString())]);
  assert.equal(merged[0].at, 1000);
});

test("bookmarks: list is capped and newest first", () => {
  const local = Array.from({ length: 5 }, (_, i) => bookmark(1, i + 1, i + 1));
  const merged = mergeBookmarks(local, [], 3);
  assert.deepEqual(merged.map((b) => b.ayah), [5, 4, 3]);
});

test("bookmarks: an empty remote never removes local rows", () => {
  assert.equal(mergeBookmarks([bookmark(1, 1, 1)], []).length, 1);
});

test("positions: newer timestamp wins per surah, older remote is ignored", () => {
  const local = { "2": { surah: 2, ayah: 10, page: 3, at: 5000 } };
  const { log, added } = mergePositions(local, [
    { surah: 2, ayah: 4, page: 1, updated_at: new Date(1000).toISOString() },
    { surah: 3, ayah: 9, page: 2, updated_at: new Date(4000).toISOString() },
  ]);
  assert.equal(log["2"].ayah, 10);
  assert.equal(log["3"].ayah, 9);
  assert.equal(added, 1);
});

test("positions: a newer remote row replaces the local one", () => {
  const local = { "5": { surah: 5, ayah: 2, page: 1, at: 1000 } };
  const { log } = mergePositions(local, [{ surah: 5, ayah: 40, page: 9, updated_at: new Date(9000).toISOString() }]);
  assert.equal(log["5"].ayah, 40);
});

test("newestPosition picks the most recent surah", () => {
  const log = { "1": { surah: 1, ayah: 7, page: 1, at: 10 }, "9": { surah: 9, ayah: 3, page: 2, at: 99 } };
  assert.equal(newestPosition(log).surah, 9);
  assert.equal(newestPosition({}), null);
});

test("days: union, sorted, capped", () => {
  const { days, added } = mergeDays(["2026-01-02", "2026-01-01"], ["2026-01-02", "2026-01-03"]);
  assert.deepEqual(days, ["2026-01-01", "2026-01-02", "2026-01-03"]);
  assert.equal(added, 1);
  assert.equal(mergeDays(["2026-01-01"], [], 400).days.length, 1);
});

test("settings: the newer edit wins, empty remote never overwrites local", () => {
  assert.equal(settingsWinner(100, 200, false), "remote");
  assert.equal(settingsWinner(200, 100, false), "local");
  assert.equal(settingsWinner(100, 0, true), "local");
});
