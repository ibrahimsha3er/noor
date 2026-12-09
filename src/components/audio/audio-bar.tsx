"use client";

import { Loader2, Pause, Play, Repeat, Repeat2, SkipBack, SkipForward, Volume2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { RECITERS, useAudio } from "@/components/audio/audio-provider";
import { getDict, type Locale } from "@/lib/i18n";
import { clamp, cn } from "@/lib/utils";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

/** Fixed bottom player. Renders nothing until an ayah is chosen. */
export function AudioBar({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const {
    current,
    playing,
    loading,
    speed,
    repeat,
    volume,
    reciter,
    progress,
    duration,
    toggle,
    next,
    previous,
    seek,
    setSpeed,
    setRepeat,
    range,
    setRange,
    queue,
    setVolume,
    setReciterId,
    stop,
    error,
  } = useAudio();

  const [showRange, setShowRange] = useState(false);
  const [rangeDraft, setRangeDraft] = useState({ from: 1, to: 1 });
  const maxAyah = queue.length ? queue[queue.length - 1].ayah : (current?.ayah ?? 1);
  const rangeActive = Boolean(range && current && range.surah === current.surah);

  useEffect(() => {
    document.body.classList.toggle("has-audio-bar", Boolean(current));
    return () => document.body.classList.remove("has-audio-bar");
  }, [current]);

  if (!current) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-xl">
      <div className="container-page flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t["audio.pause"] : t["audio.play"]}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-[1.03]"
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 rtl:-scale-x-100" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-[12.5px] font-medium">
              <span className="quran-text text-[15px]">{current.surahName}</span>
              <span className="mx-1.5 text-muted">·</span>
              <span className="text-muted">
                {t["common.ayah"]} {current.ayah}
              </span>
            </p>
            <span
              dir="ltr"
              style={{ unicodeBidi: "isolate" }}
              className="flex shrink-0 items-center font-latin text-[11px] tabular-nums text-muted"
            >
              <span data-testid="audio-elapsed">{clock(progress)}</span>
              <span className="px-1" aria-hidden="true">
                /
              </span>
              <span data-testid="audio-total">{clock(duration)}</span>
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.5}
            value={Math.min(progress, duration || 0)}
            onChange={(event) => seek(Number(event.target.value))}
            aria-label={t["audio.nowPlaying"]}
            className="mt-1.5 h-1 w-full cursor-pointer appearance-none rounded-full bg-surface-2 accent-primary"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={previous}
            aria-label={t["common.previous"]}
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <SkipBack className="h-4 w-4 rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label={t["common.next"]}
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <SkipForward className="h-4 w-4 rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            onClick={() => setRepeat(!repeat)}
            aria-pressed={repeat}
            aria-label={t["audio.repeat"]}
            title={t["audio.repeat"]}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full transition-colors",
              repeat ? "bg-gold/15 text-gold" : "text-muted hover:bg-surface-2 hover:text-foreground",
            )}
          >
            <Repeat className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!current) return;
              setRangeDraft({
                from: range && range.surah === current.surah ? range.from : current.ayah,
                to: range && range.surah === current.surah ? range.to : queue[queue.length - 1]?.ayah ?? current.ayah,
              });
              setShowRange((value) => !value);
            }}
            aria-pressed={rangeActive}
            aria-label={t["audio.range"]}
            title={t["audio.range"]}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full transition-colors",
              rangeActive ? "bg-primary/10 text-primary" : "text-muted hover:bg-surface-2 hover:text-foreground",
            )}
          >
            <Repeat2 className="h-4 w-4" />
          </button>
          {showRange && current && (
            <div className="flex w-full flex-wrap items-center gap-2 border-t border-border pt-2 text-[11px] text-muted sm:w-auto sm:border-0 sm:pt-0">
              <span>{t["audio.rangeFrom"]}</span>
              <input
                dir="ltr"
                type="number"
                min={1}
                max={maxAyah}
                value={rangeDraft.from}
                onChange={(event) =>
                  setRangeDraft((draft) => ({ ...draft, from: clamp(Number(event.target.value) || 1, 1, maxAyah) }))
                }
                aria-label={t["audio.rangeFrom"]}
                className="w-14 rounded-full border border-border bg-surface px-2 py-1 text-center tabular-nums text-foreground outline-none"
              />
              <span>{t["audio.rangeTo"]}</span>
              <input
                dir="ltr"
                type="number"
                min={1}
                max={maxAyah}
                value={rangeDraft.to}
                onChange={(event) =>
                  setRangeDraft((draft) => ({ ...draft, to: clamp(Number(event.target.value) || 1, 1, maxAyah) }))
                }
                aria-label={t["audio.rangeTo"]}
                className="w-14 rounded-full border border-border bg-surface px-2 py-1 text-center tabular-nums text-foreground outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setRange({
                    surah: current.surah,
                    from: Math.min(rangeDraft.from, rangeDraft.to),
                    to: Math.max(rangeDraft.from, rangeDraft.to),
                  });
                  setShowRange(false);
                }}
                className="rounded-full bg-primary px-3 py-1 font-medium text-primary-foreground"
              >
                {t["audio.rangeApply"]}
              </button>
              {rangeActive && (
                <button
                  type="button"
                  onClick={() => {
                    setRange(null);
                    setShowRange(false);
                  }}
                  className="rounded-full border border-border px-3 py-1 font-medium text-foreground"
                >
                  {t["audio.rangeClear"]}
                </button>
              )}
            </div>
          )}

          <label className="hidden items-center gap-1 rounded-full border border-border px-2 py-1 text-[11px] text-muted sm:flex">
            <span className="sr-only">{t["audio.speed"]}</span>
            <select
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              className="cursor-pointer appearance-none bg-transparent font-latin text-[11px] font-medium text-foreground outline-none"
            >
              {SPEEDS.map((value) => (
                <option key={value} value={value}>
                  {value}x
                </option>
              ))}
            </select>
          </label>

          <label className="hidden items-center gap-1.5 text-muted lg:flex">
            <Volume2 className="h-4 w-4" strokeWidth={1.8} />
            <span className="sr-only">{t["audio.volume"]}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              className="h-1 w-16 cursor-pointer appearance-none rounded-full bg-surface-2 accent-primary"
            />
          </label>

          <label className="flex items-center gap-1 rounded-full border border-border px-2 py-1">
            <span className="sr-only">{t["audio.reciter"]}</span>
            <select
              value={reciter.id}
              onChange={(event) => setReciterId(Number(event.target.value))}
              className="max-w-[8.5rem] cursor-pointer appearance-none bg-transparent text-[11px] font-medium text-foreground outline-none"
            >
              {RECITERS.map((item) => (
                <option key={item.id} value={item.id}>
                  {lang === "ar" ? item.nameAr : item.nameEn}
                  {item.style ? ` · ${item.style}` : ""}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={stop}
            aria-label={t["audio.close"]}
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      {error && (
        <p role="status" className="w-full pt-1 text-[11px] leading-relaxed text-gold">
          {t["audio.error"]}
        </p>
      )}
    </div>
  );
}
