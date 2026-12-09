"use client";

import { Check, Download, Loader2, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAudio } from "@/components/audio/audio-provider";
import {
  AUDIO_CACHE,
  deleteSurahAudio,
  measureCached,
  readAyahUrls,
  saveAudioDownload,
  saveAyahUrls,
} from "@/lib/audio-downloads";
import { getDict, type Locale } from "@/lib/i18n";
import { formatNumber } from "@/lib/utils";

type Phase = "idle" | "working" | "done" | "error";

/**
 * Downloads the recitation of one surah into the service worker cache so it plays
 * with no connection. Files come from the provider through /api/quran/audio/surah.
 */
export function DownloadAudio({ lang, surah, surahName }: { lang: Locale; surah: number; surahName?: string }) {
  const t = getDict(lang);
  const { reciter } = useAudio();
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [bytes, setBytes] = useState(0);

  // A surah already in the cache shows as downloaded after a reload.
  useEffect(() => {
    let active = true;
    (async () => {
      if (typeof caches === "undefined") return;
      const urls = Object.values(readAyahUrls(reciter.id, surah));
      if (!urls.length) return;
      const { present, bytes: stored } = await measureCached(urls);
      if (active && present === urls.length) {
        setPhase("done");
        setProgress(100);
        setBytes(stored);
      }
    })().catch(() => undefined);
    return () => {
      active = false;
    };
  }, [reciter.id, surah]);

  const start = useCallback(async () => {
    setPhase("working");
    setProgress(0);
    setBytes(0);
    try {
      const response = await fetch(`/api/quran/audio/surah?recitation=${reciter.id}&surah=${surah}`);
      if (!response.ok) throw new Error("no-list");
      const data = (await response.json()) as { files?: Array<{ ayah: number; url: string }> };
      const files = data.files ?? [];
      if (!files.length) throw new Error("empty");

      const cache = await caches.open(AUDIO_CACHE);
      const map: Record<number, string> = {};
      const queue = [...files];
      let done = 0;
      let total = 0;

      const worker = async () => {
        for (;;) {
          const next = queue.shift();
          if (!next) return;
          const file = await fetch(next.url, { cache: "force-cache" });
          if (!file.ok) throw new Error(`file ${next.url}`);
          total += (await file.clone().blob()).size;
          await cache.put(next.url, file);
          map[next.ayah] = next.url;
          done += 1;
          setProgress(Math.round((done / files.length) * 100));
          setBytes(total);
        }
      };

      await Promise.all([worker(), worker(), worker()]);

      saveAyahUrls(reciter.id, surah, map);
      // Report what is actually stored, not what the requests happened to return.
      const stored = await measureCached(files.map((file) => file.url));
      saveAudioDownload({ recitation: reciter.id, surah, name: surahName, ayahs: files.length, bytes: stored.bytes, at: Date.now() });
      setPhase("done");
      setProgress(100);
      setBytes(stored.bytes);
    } catch {
      setPhase("error");
    }
  }, [reciter.id, surah, surahName]);

  const remove = useCallback(async () => {
    await deleteSurahAudio(reciter.id, surah);
    setPhase("idle");
    setProgress(0);
    setBytes(0);
  }, [reciter.id, surah]);

  const size = bytes > 0 ? formatSize(bytes, lang) : null;

  if (phase === "working") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-muted">
        <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.8} />
        {t["audio.downloading"]} <span className="tabular-nums">{formatNumber(progress, lang)}%</span>
      </span>
    );
  }

  if (phase === "done") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-4 py-2 text-xs font-medium text-primary">
        <Check className="h-3.5 w-3.5" strokeWidth={2} />
        {t["audio.downloaded"]}
        {size && <span className="text-muted">· {size}</span>}
        <button
          type="button"
          onClick={remove}
          aria-label={t["audio.downloadRemove"]}
          title={t["audio.downloadRemove"]}
          className="ms-1 rounded-full p-1 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={start}
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-2"
    >
      <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
      {phase === "error" ? t["audio.downloadFailed"] : t["audio.download"]}
    </button>
  );
}

function formatSize(bytes: number, lang: Locale): string {
  if (bytes >= 1024 * 1024) {
    return `${formatNumber(Number((bytes / (1024 * 1024)).toFixed(1)), lang)} ${getDict(lang)["audio.mb"]}`;
  }
  return `${formatNumber(Math.round(bytes / 1024), lang)} ${getDict(lang)["audio.kb"]}`;
}
