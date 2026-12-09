#!/usr/bin/env node
/**
 * Builds src/data/tafsir/sources.json from the Quran.com API v4 tafsir catalogue.
 *
 * Only sources whose text is actually returned for the sample ayahs are kept, so the
 * app never offers a tafsir it cannot display. Nothing is written by hand: every name,
 * author and id comes from the provider response.
 */
import fs from "node:fs";
import path from "node:path";

const headers = { "User-Agent": "NOOR-build/1.0", Accept: "application/json" };
const SAMPLES = ["1:1", "2:255", "112:1"];
const WANTED_LANGUAGES = ["arabic", "english"];

const getJson = async (url) => {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`);
  return response.json();
};

const plain = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const catalogue = (await getJson("https://api.quran.com/api/v4/resources/tafsirs?language=ar")).tafsirs ?? [];
const verified = [];

for (const entry of catalogue) {
  if (!WANTED_LANGUAGES.includes(entry.language_name)) continue;
  const samples = [];
  let ok = true;
  for (const key of SAMPLES) {
    try {
      const data = await getJson(`https://api.quran.com/api/v4/tafsirs/${entry.id}/by_ayah/${key}`);
      const text = data.tafsir?.text ?? "";
      if (plain(text).length < 60) {
        ok = false;
        break;
      }
      samples.push({ key, chars: plain(text).length });
    } catch {
      ok = false;
      break;
    }
  }
  if (!ok) continue;

  verified.push({
    id: entry.id,
    name: entry.translated_name?.name ?? entry.name,
    originalName: entry.name,
    author: entry.author_name,
    language: entry.language_name,
    verifiedSamples: samples,
  });
}

if (!verified.length) throw new Error("no tafsir source passed verification");

const outDir = path.join(process.cwd(), "src", "data", "tafsir");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "sources.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      source: {
        catalogue: "https://api.quran.com/api/v4/resources/tafsirs?language=ar",
        text: "https://api.quran.com/api/v4/tafsirs/{id}/by_ayah/{surah}:{ayah}",
        note: "Every tafsir shown in the app is fetched from this endpoint at request time; nothing is stored or paraphrased.",
      },
      samples: SAMPLES,
      sources: verified,
    },
    null,
    2,
  ),
);

console.log(`verified ${verified.length} tafsir sources`);
for (const source of verified) console.log(` ${source.id} ${source.language.padEnd(8)} ${source.name}`);
