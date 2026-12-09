import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { containsArabic, findMatch, normalizeArabic } from "../src/lib/arabic.ts";

const dataset = JSON.parse(fs.readFileSync(new URL("../src/data/quran/quran.json", import.meta.url), "utf8"));

test("normalizeArabic drops diacritics and unifies letter variants", () => {
  assert.equal(normalizeArabic("ٱلرَّحْمَٰنِ"), "الرحمن");
  assert.equal(normalizeArabic("مُحَمَّدٌ"), "محمد");
  assert.equal(normalizeArabic("صَلَاة"), "صلاه");
  assert.equal(normalizeArabic("إِبْرَاهِيم"), "ابراهيم");
});

test("search finds a verse written with full diacritics from a plain query", () => {
  const ayah = dataset.surahs[1].ayahs[254].t; // 2:255
  assert.ok(containsArabic(ayah, "الحي القيوم"));
  assert.ok(containsArabic(ayah, "لا تأخذه سنة"));
  assert.equal(containsArabic(ayah, "زيارة"), false);
});

test("findMatch returns the original Uthmani slice around the match", () => {
  const ayah = dataset.surahs[0].ayahs[0].t;
  const match = findMatch(ayah, "الرحمن");
  assert.ok(match, "match found");
  assert.equal(normalizeArabic(match.match), "الرحمن");
  assert.equal(`${match.before}${match.match}${match.after}`, ayah);
});

test("queries shorter than two letters are ignored", () => {
  assert.equal(findMatch("بسم الله", "ب"), null);
  assert.equal(containsArabic("بسم الله", ""), false);
});
