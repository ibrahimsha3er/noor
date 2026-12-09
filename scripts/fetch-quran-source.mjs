#!/usr/bin/env node
/**
 * Downloads the Quran source payloads into scripts/.cache/.
 *
 * Two independent providers are used on purpose:
 *  - Quran.com API v4  -> the Uthmani text (KFGQPC / Madinah-mushaf rasm) and chapter metadata
 *  - AlQuran Cloud API -> the Tanzil Uthmani text (used for cross-checking) and the
 *                         per-ayah page / juz references
 *
 * No Quran text is authored here. The script only downloads.
 */
import fs from "node:fs";
import path from "node:path";

const cache = path.join(process.cwd(), "scripts", ".cache");
fs.mkdirSync(cache, { recursive: true });

const headers = { "User-Agent": "NOOR-build/1.0 (+https://noor.app)", Accept: "application/json" };

async function getJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

const chapters = (await getJson("https://api.quran.com/api/v4/chapters")).chapters;
fs.writeFileSync(path.join(cache, "qurancom-chapters.json"), JSON.stringify(chapters));
console.log(`chapters: ${chapters.length}`);

const verses = {};
for (const c of chapters) {
  const url = `https://api.quran.com/api/v4/verses/by_chapter/${c.id}?fields=text_uthmani,hizb_number,rub_el_hizb_number,sajdah_number&per_page=300`;
  const data = await getJson(url);
  for (const v of data.verses) {
    verses[v.verse_key] = { t: v.text_uthmani, h: v.hizb_number, q: v.rub_el_hizb_number, saj: v.sajdah_number };
  }
  if (data.verses.length !== c.verses_count) {
    throw new Error(`chapter ${c.id}: got ${data.verses.length} verses, expected ${c.verses_count}`);
  }
  process.stdout.write(`\rverses: ${Object.keys(verses).length}`);
}
fs.writeFileSync(path.join(cache, "qurancom-verses.json"), JSON.stringify(verses));
console.log(`\nverses: ${Object.keys(verses).length}`);

const tanzil = await getJson("https://api.alquran.cloud/v1/quran/quran-uthmani");
fs.writeFileSync(path.join(cache, "quran-uthmani.json"), JSON.stringify(tanzil));
console.log(`tanzil surahs: ${tanzil.data.surahs.length}`);
