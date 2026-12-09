"use client";

/**
 * Offline recitation bookkeeping. The audio files themselves live in the service
 * worker cache; here we keep which surahs are downloaded and the exact provider
 * URL of every ayah, so playback never has to call the network for a downloaded
 * surah.
 */

import { loadJson, saveJson } from "@/lib/storage";

export const AUDIO_CACHE = "noor-audio-v1";

export type AudioDownload = {
  recitation: number;
  surah: number;
  name?: string;
  ayahs: number;
  bytes: number;
  at: number;
};

const KEY_DOWNLOADS = "noor:audio-downloads";
const keyUrls = (recitation: number, surah: number) => `noor:audio-urls:${recitation}:${surah}`;

export function readAudioDownloads(): Record<string, AudioDownload> {
  return loadJson<Record<string, AudioDownload>>(KEY_DOWNLOADS, {});
}

export function saveAudioDownload(entry: AudioDownload): void {
  const all = readAudioDownloads();
  all[`${entry.recitation}:${entry.surah}`] = entry;
  saveJson(KEY_DOWNLOADS, all);
}

export function readAyahUrls(recitation: number, surah: number): Record<number, string> {
  return loadJson<Record<number, string>>(keyUrls(recitation, surah), {});
}

export function saveAyahUrls(recitation: number, surah: number, map: Record<number, string>): void {
  saveJson(keyUrls(recitation, surah), map);
}

/** Counts what is really stored for a set of files: present entries and their bytes. */
export async function measureCached(urls: string[]): Promise<{ present: number; bytes: number }> {
  if (typeof caches === "undefined" || !urls.length) return { present: 0, bytes: 0 };
  const cache = await caches.open(AUDIO_CACHE);
  let present = 0;
  let bytes = 0;
  for (const url of urls) {
    const hit = await cache.match(url);
    if (!hit) continue;
    present += 1;
    const length = Number(hit.headers.get("content-length") ?? 0);
    bytes += length > 0 ? length : (await hit.clone().blob()).size;
  }
  return { present, bytes };
}

export async function deleteSurahAudio(recitation: number, surah: number): Promise<void> {
  const urls = Object.values(readAyahUrls(recitation, surah));
  if (typeof caches !== "undefined" && urls.length) {
    const cache = await caches.open(AUDIO_CACHE);
    await Promise.all(urls.map((url) => cache.delete(url).catch(() => false)));
  }
  const all = readAudioDownloads();
  delete all[`${recitation}:${surah}`];
  saveJson(KEY_DOWNLOADS, all);
  saveJson(keyUrls(recitation, surah), {});
}
