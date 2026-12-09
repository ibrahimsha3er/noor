#!/usr/bin/env node
/**
 * Builds src/data/quran/quran.json from the cached source payloads.
 *
 * Inputs (see scripts/fetch-quran-source.mjs):
 *   scripts/.cache/qurancom-chapters.json  chapter metadata (names, revelation place, page ranges)
 *   scripts/.cache/qurancom-verses.json    Uthmani verse text + hizb / rub' al-hizb / sajda
 *   scripts/.cache/quran-uthmani.json      Tanzil Uthmani text + per-ayah page & juz references
 *
 * Output: one bundled dataset, plus PROVENANCE.json describing where it came from.
 *
 * The build fails if the data is not complete:
 *   - 114 surahs, 6236 ayahs, no duplicate or empty verse
 *   - per-surah ayah counts match the chapter metadata
 *   - every ayah has a page in 1..604 and a juz in 1..30
 *   - all 604 pages, 30 juz and 60 hizb are populated
 *   - the text is cross-checked against the second provider at letter-skeleton level
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const cache = path.join(process.cwd(), "scripts", ".cache");
const read = (f) => JSON.parse(fs.readFileSync(path.join(cache, f), "utf8"));

const chapters = read("qurancom-chapters.json");
const verses = read("qurancom-verses.json");
const tanzil = read("quran-uthmani.json");

const problems = [];

/* ---------- page / juz references from the second provider ---------- */
const tanzilText = new Map();
const pageJuz = new Map();
for (const s of tanzil.data.surahs) {
  for (const a of s.ayahs) {
    const key = `${s.number}:${a.numberInSurah}`;
    tanzilText.set(key, a.text);
    pageJuz.set(key, { page: a.page, juz: a.juz });
  }
}

if (chapters.length !== 114) problems.push(`expected 114 chapters, got ${chapters.length}`);
if (Object.keys(verses).length !== 6236) problems.push(`expected 6236 verses, got ${Object.keys(verses).length}`);

/* ---------- cross-check the text against the second provider ---------- */
const DROP = new Set([0x0621, 0x0640, 0x200c, 0x200d, 0x200f, 0x06e9, 0x0670]);
for (let i = 0x064b; i <= 0x065f; i++) DROP.add(i);
for (let i = 0x06d6; i <= 0x06ed; i++) DROP.add(i);

function skeleton(text) {
  let out = "";
  for (const ch of text.replace(/\uFEFF/g, "")) if (!DROP.has(ch.codePointAt(0))) out += ch;
  for (const [a, b] of [
    ["أ", "ا"], ["إ", "ا"], ["آ", "ا"], ["ٱ", "ا"],
    ["ى", "ي"], ["ؤ", "و"], ["ئ", "ي"], ["ة", "ه"],
  ]) {
    out = out.split(a).join(b);
  }
  return out.replace(/\s+/g, " ").trim();
}

const basmalaSkeleton = skeleton("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ");
const textDiffs = [];
for (const [key, v] of Object.entries(verses)) {
  let other = skeleton(tanzilText.get(key) ?? "");
  const mine = skeleton(v.t);
  if (other.startsWith(basmalaSkeleton) && other !== mine) other = other.slice(basmalaSkeleton.length).trim();
  if (other !== mine) textDiffs.push(key);
}

// Verses where the two editions use different but equally standard orthography
// (word spacing "بعدما / بعد ما" and KFGQPC alef-maqsura forms). No missing text.
const KNOWN_ORTHOGRAPHIC = new Set(["2:181", "8:6", "12:39", "12:41", "13:37"]);
const unexpected = textDiffs.filter((k) => !KNOWN_ORTHOGRAPHIC.has(k));
if (unexpected.length) {
  problems.push(`text differs from second provider in ${unexpected.length} verses: ${unexpected.slice(0, 8).join(", ")}`);
}

/* ---------- assemble ---------- */
const surahs = chapters.map((c) => {
  const ayahs = [];
  for (let i = 1; i <= c.verses_count; i++) {
    const key = `${c.id}:${i}`;
    const v = verses[key];
    const ref = pageJuz.get(key);
    if (!v) { problems.push(`missing verse ${key}`); continue; }
    if (!v.t || !v.t.trim()) problems.push(`empty text ${key}`);
    if (!ref) { problems.push(`missing page/juz reference ${key}`); continue; }
    ayahs.push({
      i,
      t: v.t,
      p: ref.page,
      j: ref.juz,
      h: v.h,
      q: v.q,
      ...(v.saj ? { s: 1 } : {}),
    });
  }
  if (ayahs.length !== c.verses_count) problems.push(`surah ${c.id}: assembled ${ayahs.length}/${c.verses_count}`);
  return {
    number: c.id,
    name: c.name_arabic,
    englishName: c.name_simple,
    englishNameTranslation: c.translated_name?.name ?? "",
    revelationType: c.revelation_place === "makkah" ? "Meccan" : "Medinan",
    ayahCount: c.verses_count,
    bismillahPre: Boolean(c.bismillah_pre),
    pages: c.pages,
    ayahs,
  };
});

/* ---------- integrity checks ---------- */
const allAyahs = surahs.flatMap((s) => s.ayahs.map((a) => ({ ...a, surah: s.number })));
if (allAyahs.length !== 6236) problems.push(`expected 6236 ayahs, got ${allAyahs.length}`);

const pages = new Set(allAyahs.map((a) => a.p));
const juzs = new Set(allAyahs.map((a) => a.j));
const hizbs = new Set(allAyahs.map((a) => a.h));
if (pages.size !== 604) problems.push(`expected 604 pages, saw ${pages.size}`);
if (juzs.size !== 30) problems.push(`expected 30 juz, saw ${juzs.size}`);
if (hizbs.size !== 60) problems.push(`expected 60 hizb, saw ${hizbs.size}`);
for (const a of allAyahs) {
  if (a.p < 1 || a.p > 604) problems.push(`page out of range at ${a.surah}:${a.i}`);
  if (a.j < 1 || a.j > 30) problems.push(`juz out of range at ${a.surah}:${a.i}`);
  if (a.h < 1 || a.h > 60) problems.push(`hizb out of range at ${a.surah}:${a.i}`);
}

// Chapter page ranges must agree with the per-ayah pages.
for (const s of surahs) {
  const ps = s.ayahs.map((a) => a.p);
  const range = [Math.min(...ps), Math.max(...ps)];
  if (range[0] !== s.pages[0] || range[1] !== s.pages[1]) {
    problems.push(`surah ${s.number}: page range ${range.join("-")} vs metadata ${s.pages.join("-")}`);
  }
}

if (problems.length) {
  console.error("VALIDATION FAILED:\n - " + problems.join("\n - "));
  process.exit(1);
}

/* ---------- navigation indexes ---------- */
function ranges(key, max, label) {
  const out = [];
  for (let value = 1; value <= max; value++) {
    let start = null;
    let end = null;
    let ayahCount = 0;
    for (const s of surahs) {
      for (const a of s.ayahs) {
        if (a[key] !== value) continue;
        if (!start) start = { surah: s.number, ayah: a.i, page: a.p };
        end = { surah: s.number, ayah: a.i, page: a.p };
        ayahCount++;
      }
    }
    if (!start) throw new Error(`${label} ${value} has no ayahs`);
    out.push({ number: value, start, end, ayahCount });
  }
  return out;
}

const juz = ranges("j", 30, "juz");
const hizb = ranges("h", 60, "hizb");
const pagesIndex = ranges("p", 604, "page");

const payload = { surahs, juz, hizb, pages: pagesIndex };

const outDir = path.join(process.cwd(), "src", "data", "quran");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "quran.json");
fs.writeFileSync(outFile, JSON.stringify(payload));

const textHash = crypto
  .createHash("sha256")
  .update(surahs.flatMap((s) => s.ayahs.map((a) => a.t)).join("\n"))
  .digest("hex");

const provenance = {
  generatedAt: new Date().toISOString(),
  text: {
    provider: "Quran.com API v4",
    endpoint: "https://api.quran.com/api/v4/verses/by_chapter/{n}?fields=text_uthmani,hizb_number,rub_el_hizb_number,sajdah_number",
    edition: "Uthmani (KFGQPC / Madinah-mushaf rasm, as served by Quran.com)",
  },
  structure: {
    provider: "AlQuran Cloud API",
    endpoint: "https://api.alquran.cloud/v1/quran/quran-uthmani",
    note: "Per-ayah page (1-604, Madinah mushaf) and juz (1-30) references, plus the Tanzil Uthmani text used for cross-checking",
  },
  chapters: {
    provider: "Quran.com API v4",
    endpoint: "https://api.quran.com/api/v4/chapters",
  },
  verification: {
    ayahCount: allAyahs.length,
    surahCount: surahs.length,
    pages: pages.size,
    juz: juzs.size,
    hizb: hizbs.size,
    crossCheckedVerses: Object.keys(verses).length,
    letterSkeletonIdentical: Object.keys(verses).length - textDiffs.length,
    knownOrthographicDifferences: textDiffs,
    chapterPageRangesMatched: surahs.length,
  },
  textSha256: textHash,
  bytes: fs.statSync(outFile).size,
};
fs.writeFileSync(path.join(outDir, "PROVENANCE.json"), JSON.stringify(provenance, null, 2));

console.log(JSON.stringify(provenance.verification, null, 2));
console.log(`wrote ${path.relative(process.cwd(), outFile)} (${(provenance.bytes / 1024 / 1024).toFixed(2)} MB)`);
