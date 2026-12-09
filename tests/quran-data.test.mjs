import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const dataset = JSON.parse(fs.readFileSync(new URL("../src/data/quran/quran.json", import.meta.url), "utf8"));

const stripMarks = (value) =>
  value
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();

test("dataset shape: 114 surahs and 6236 ayahs", () => {
  assert.equal(dataset.surahs.length, 114);
  const total = dataset.surahs.reduce((sum, surah) => sum + surah.ayahs.length, 0);
  assert.equal(total, 6236);
  for (const surah of dataset.surahs) assert.equal(surah.ayahs.length, surah.ayahCount, `surah ${surah.number}`);
});

test("every ayah has text, a page in 1..604 and a juz in 1..30", () => {
  for (const surah of dataset.surahs) {
    surah.ayahs.forEach((ayah, index) => {
      assert.equal(ayah.i, index + 1, `surah ${surah.number} numbering`);
      assert.ok(ayah.t && ayah.t.trim().length > 0, `surah ${surah.number}:${ayah.i} text`);
      assert.ok(ayah.p >= 1 && ayah.p <= 604, `surah ${surah.number}:${ayah.i} page`);
      assert.ok(ayah.j >= 1 && ayah.j <= 30, `surah ${surah.number}:${ayah.i} juz`);
      assert.ok(ayah.h >= 1 && ayah.h <= 60, `surah ${surah.number}:${ayah.i} hizb`);
    });
  }
});

test("no duplicate verse text or numbering across the mushaf", () => {
  const seen = new Set();
  for (const surah of dataset.surahs) {
    for (const ayah of surah.ayahs) {
      const key = `${surah.number}:${ayah.i}`;
      assert.ok(!seen.has(key), `duplicate ${key}`);
      seen.add(key);
    }
  }
  assert.equal(seen.size, 6236);
});

test("navigation indexes cover every juz, hizb and page", () => {
  assert.equal(dataset.juz.length, 30);
  assert.equal(dataset.hizb.length, 60);
  assert.equal(dataset.pages.length, 604);
  for (const page of dataset.pages) {
    assert.ok(page.start.surah >= 1 && page.end.surah <= 114);
    assert.ok(page.ayahCount > 0, `page ${page.number} has ayahs`);
  }
  const juzTotal = dataset.juz.reduce((sum, juz) => sum + juz.ayahCount, 0);
  const hizbTotal = dataset.hizb.reduce((sum, hizb) => sum + hizb.ayahCount, 0);
  assert.equal(juzTotal, 6236);
  assert.equal(hizbTotal, 6236);
});

test("known verses read as expected", () => {
  const first = dataset.surahs[0].ayahs[0].t;
  assert.match(stripMarks(first), /^بسم الله الرحمن الرحيم$/);

  const kursi = dataset.surahs[1].ayahs[254];
  assert.equal(kursi.i, 255);
  assert.ok(stripMarks(kursi.t).includes("الله لا اله الا هو الحي القيوم"));

  // Al-Baqarah opens with the disjoint letters only: the basmala is not part of verse 1.
  const baqarah = dataset.surahs[1].ayahs[0].t;
  assert.equal(stripMarks(baqarah), "الم");

  // At-Tawbah has no basmala.
  assert.equal(dataset.surahs[8].bismillahPre, false);
  assert.equal(dataset.surahs[0].bismillahPre, false);
  assert.equal(dataset.surahs[1].bismillahPre, true);
});
