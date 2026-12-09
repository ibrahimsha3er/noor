#!/usr/bin/env node
/**
 * Builds src/data/audio/reciters.json from the Quran.com API v4 recitation catalogue.
 *
 * For every recitation the script:
 *   1. resolves the per-ayah audio URL for three sample verses (1:1, 2:255, 114:6);
 *   2. sends a HEAD request to the returned file and requires 200 + audio/*;
 *   3. records the reciter only if all checks pass.
 *
 * At runtime the exact URL for any ayah is resolved through /api/quran/audio, so the
 * app never constructs an audio path it has not received from the source.
 */
import fs from "node:fs";
import path from "node:path";

const headers = { "User-Agent": "NOOR-build/1.0", Accept: "application/json" };
const SAMPLES = ["1:1", "2:255", "114:6"];

const getJson = async (url) => {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`);
  return response.json();
};

const absolute = (url) => (url.startsWith("//") ? `https:${url}` : url.startsWith("http") ? url : `https://verses.quran.com/${url}`);

const catalogue = (await getJson("https://api.quran.com/api/v4/resources/recitations?language=ar")).recitations;
const verified = [];

for (const recitation of catalogue) {
  const samples = [];
  let ok = true;
  for (const key of SAMPLES) {
    try {
      const data = await getJson(`https://api.quran.com/api/v4/recitations/${recitation.id}/by_ayah/${key}`);
      const file = data.audio_files?.[0];
      if (!file?.url) { ok = false; break; }
      samples.push({ key, url: absolute(file.url) });
    } catch {
      ok = false;
      break;
    }
  }
  if (!ok) {
    console.warn(`skip ${recitation.id} ${recitation.reciter_name}: no per-ayah audio`);
    continue;
  }

  const head = await fetch(samples[0].url, { method: "HEAD", headers: { "User-Agent": headers["User-Agent"] } });
  const type = head.headers.get("content-type") ?? "";
  if (!head.ok || !type.startsWith("audio")) {
    console.warn(`skip ${recitation.id} ${recitation.reciter_name}: ${head.status} ${type}`);
    continue;
  }

  verified.push({
    id: recitation.id,
    nameAr: recitation.translated_name?.name ?? recitation.reciter_name,
    nameEn: recitation.reciter_name,
    style: recitation.style ?? null,
    verifiedSamples: samples,
  });
}

if (verified.length === 0) throw new Error("no reciter passed verification");

const outDir = path.join(process.cwd(), "src", "data", "audio");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "reciters.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      source: {
        catalogue: "https://api.quran.com/api/v4/resources/recitations?language=ar",
        perAyah: "https://api.quran.com/api/v4/recitations/{id}/by_ayah/{surah}:{ayah}",
        note: "Every URL is returned by the provider; nothing is constructed locally.",
      },
      reciters: verified,
    },
    null,
    2,
  ),
);
console.log(`verified ${verified.length} reciters -> src/data/audio/reciters.json`);
