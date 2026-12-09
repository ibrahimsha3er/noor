#!/usr/bin/env node
/**
 * Builds src/data/adhkar/adhkar.json from the official Hisn al-Muslim API.
 *
 * Hisn al-Muslim (حصن المسلم) by Sa'id b. Ali b. Wahf al-Qahtani, published by
 * hisnmuslim.com. The script fetches the chapter index, then every chapter, and keeps
 * the Arabic text exactly as delivered. A chapter is only written if it returns at
 * least one item with real Arabic text, so the app never shows an empty chapter.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BASE = "https://www.hisnmuslim.com/api/ar";
const headers = { "User-Agent": "NOOR-build/1.0", Accept: "application/json" };

const getJson = async (url) => {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`);
  const text = await response.text();
  return JSON.parse(text.replace(/^\uFEFF/, ""));
};

const https = (url) => (typeof url === "string" ? url.replace(/^http:\/\//i, "https://") : url);

const index = await getJson(`${BASE}/husn_ar.json`);
const chapters = index["العربية"];
if (!Array.isArray(chapters) || !chapters.length) throw new Error("chapter index is empty");

const out = [];
for (const chapter of chapters) {
  const number = Number(chapter.ID);
  if (!Number.isInteger(number)) continue;
  const payload = await getJson(`${BASE}/${number}.json`);
  const items = Object.values(payload)[0];
  if (!Array.isArray(items)) continue;

  const kept = items
    .map((item) => ({
      id: Number(item.ID),
      text: String(item.ARABIC_TEXT ?? "").trim(),
      repeat: Number(item.REPEAT) > 0 ? Number(item.REPEAT) : 1,
      audio: https(item.AUDIO),
    }))
    .filter((item) => item.text.length > 20);

  if (!kept.length) {
    console.warn(`skip chapter ${number}: no usable text`);
    continue;
  }

  out.push({
    id: number,
    title: String(chapter.TITLE ?? "").trim(),
    items: kept,
  });
}

if (out.length < 100) throw new Error(`only ${out.length} chapters survived; the source shape changed`);

const totalItems = out.reduce((sum, chapter) => sum + chapter.items.length, 0);
const json = JSON.stringify(out);
const sha256 = crypto.createHash("sha256").update(json).digest("hex");

const dir = path.join(process.cwd(), "src", "data", "adhkar");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "adhkar.json"), json);

fs.writeFileSync(
  path.join(dir, "PROVENANCE.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      work: "حصن المسلم — Hisn al-Muslim",
      author: "سعيد بن علي بن وهف القحطاني — Sa'id b. Ali b. Wahf al-Qahtani",
      publisher: "hisnmuslim.com (official API)",
      endpoints: { index: `${BASE}/husn_ar.json`, chapter: `${BASE}/{id}.json` },
      counts: { chapters: out.length, items: totalItems },
      textSha256: sha256,
      rules: [
        "Arabic text is stored exactly as delivered by the source; nothing is added, shortened or paraphrased.",
        "Chapters with no usable text are dropped instead of shown empty.",
        "Audio links are the source's own files, upgraded to https only.",
      ],
    },
    null,
    2,
  ),
);

console.log(`chapters ${out.length}, items ${totalItems}, sha256 ${sha256.slice(0, 12)}…`);
