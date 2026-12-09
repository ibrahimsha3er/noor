"use client";

import { Check, Moon, Sun, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { RECITERS, useAudio } from "@/components/audio/audio-provider";
import { deleteSurahAudio, readAudioDownloads, type AudioDownload } from "@/lib/audio-downloads";
import { getDict, type Locale } from "@/lib/i18n";
import { DEFAULT_PREFS, STORAGE_KEYS, loadJson, readBookmarks, saveJson, type ReaderPrefs } from "@/lib/storage";
import { cn, formatNumber } from "@/lib/utils";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function SettingsPanel({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const audio = useAudio();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [prefs, setPrefs] = useState<ReaderPrefs>(DEFAULT_PREFS);
  const [downloads, setDownloads] = useState<Array<AudioDownload & { key: string }>>([]);
  const [bookmarks, setBookmarks] = useState(0);

  useEffect(() => {
    setMounted(true);
    setPrefs(loadJson<ReaderPrefs>(STORAGE_KEYS.prefs, DEFAULT_PREFS));
    setBookmarks(readBookmarks().length);
    setDownloads(Object.entries(readAudioDownloads()).map(([key, entry]) => ({ ...entry, key })));
  }, []);

  const updatePrefs = (next: ReaderPrefs) => {
    setPrefs(next);
    saveJson(STORAGE_KEYS.prefs, next);
  };

  const removeDownload = async (entry: AudioDownload) => {
    await deleteSurahAudio(entry.recitation, entry.surah);
    setDownloads((list) => list.filter((item) => !(item.recitation === entry.recitation && item.surah === entry.surah)));
  };

  const themes = [
    { id: "light", label: t["settings.themeLight"], icon: Sun },
    { id: "dark", label: t["settings.themeDark"], icon: Moon },
    { id: "system", label: t["settings.themeSystem"], icon: Check },
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className="rounded-3xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold">{t["settings.appearance"]}</h2>
        <p className="mt-1 text-xs text-muted">{t["settings.theme"]}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {themes.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              aria-pressed={mounted && theme === id}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
                mounted && theme === id
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border text-muted hover:bg-surface-2 hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold">{t["settings.reading"]}</h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="flex items-center justify-between text-xs text-muted">
              {t["settings.fontSize"]}
              <span className="tabular-nums text-foreground">{formatNumber(prefs.size, lang)}</span>
            </span>
            <input
              type="range"
              min={24}
              max={46}
              step={2}
              value={prefs.size}
              onChange={(event) => updatePrefs({ ...prefs, size: Number(event.target.value) })}
              className="mt-2 h-1 w-full cursor-pointer appearance-none rounded-full bg-surface-2 accent-primary"
            />
          </label>
          <label className="block">
            <span className="flex items-center justify-between text-xs text-muted">
              {t["settings.lineHeight"]}
              <span className="tabular-nums text-foreground">{formatNumber(Number(prefs.leading.toFixed(1)), lang)}</span>
            </span>
            <input
              type="range"
              min={1.6}
              max={2.8}
              step={0.1}
              value={prefs.leading}
              onChange={(event) => updatePrefs({ ...prefs, leading: Number(event.target.value) })}
              className="mt-2 h-1 w-full cursor-pointer appearance-none rounded-full bg-surface-2 accent-primary"
            />
          </label>
          <button
            type="button"
            onClick={() => updatePrefs({ ...prefs, night: !prefs.night })}
            aria-pressed={prefs.night}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
              prefs.night
                ? "border-gold/40 bg-gold/10 text-gold"
                : "border-border text-muted hover:bg-surface-2 hover:text-foreground",
            )}
          >
            <Moon className="h-3.5 w-3.5" strokeWidth={1.8} />
            {t["settings.nightMode"]}
            <span className="text-[11px] text-muted">{prefs.night ? t["settings.on"] : t["settings.off"]}</span>
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold">{t["settings.audio"]}</h2>
        <div className="mt-4 space-y-4">
          <label className="block text-xs text-muted">
            {t["settings.reciter"]}
            <select
              value={audio.reciter.id}
              onChange={(event) => audio.setReciterId(Number(event.target.value))}
              className="mt-1.5 w-full rounded-full border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground outline-none"
            >
              {RECITERS.map((reciter) => (
                <option key={reciter.id} value={reciter.id}>
                  {lang === "ar" ? reciter.nameAr : reciter.nameEn}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-muted">
            {t["settings.speed"]}
            <select
              value={audio.speed}
              onChange={(event) => audio.setSpeed(Number(event.target.value))}
              className="mt-1.5 w-full rounded-full border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground outline-none"
            >
              {SPEEDS.map((value) => (
                <option key={value} value={value}>
                  {value}x
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-muted">
            <span className="flex items-center justify-between">
              {t["settings.volume"]}
              <span className="tabular-nums text-foreground">{formatNumber(Math.round(audio.volume * 100), lang)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.volume}
              onChange={(event) => audio.setVolume(Number(event.target.value))}
              className="mt-2 h-1 w-full cursor-pointer appearance-none rounded-full bg-surface-2 accent-primary"
            />
          </label>
          <button
            type="button"
            onClick={() => audio.setRepeat(!audio.repeat)}
            aria-pressed={audio.repeat}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
              audio.repeat
                ? "border-gold/40 bg-gold/10 text-gold"
                : "border-border text-muted hover:bg-surface-2 hover:text-foreground",
            )}
          >
            {t["settings.repeatAyah"]}
            <span className="text-[11px] text-muted">{audio.repeat ? t["settings.on"] : t["settings.off"]}</span>
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold">{t["settings.data"]}</h2>

        <p className="mt-4 text-xs text-muted">{t["settings.downloads"]}</p>
        {downloads.length === 0 ? (
          <p className="mt-2 text-xs text-muted">{t["settings.noDownloads"]}</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {downloads.map((entry) => (
              <li key={entry.key} className="flex items-center justify-between gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-xs">
                <span className="truncate">
                  {entry.name ?? `${t["common.surah"]} ${formatNumber(entry.surah, lang)}`}
                  <span className="ms-2 text-muted">{formatSize(entry.bytes, lang)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => removeDownload(entry)}
                  aria-label={t["settings.delete"]}
                  className="rounded-full p-1 text-muted transition-colors hover:bg-surface hover:text-foreground"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5 text-xs text-muted">{t["settings.history"]}</p>
        {audio.history.length === 0 ? (
          <p className="mt-2 text-xs text-muted">{t["settings.noHistory"]}</p>
        ) : (
          <>
            <ul className="mt-2 space-y-1 text-xs">
              {audio.history.slice(0, 6).map((entry) => (
                <li
                  key={`${entry.surah}:${entry.ayah}:${entry.at}`}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-surface-2 px-3 py-2"
                >
                  <span className="truncate">
                    {entry.surahName}
                    <span className="ms-2 text-muted">
                      {t["common.ayah"]}{" "}
                      <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="tabular-nums">
                        {formatNumber(entry.ayah, lang)}
                      </span>
                    </span>
                  </span>
                  <span
                    dir="ltr"
                    style={{ unicodeBidi: "isolate" }}
                    className="shrink-0 text-[11px] tabular-nums text-muted"
                  >
                    {new Date(entry.at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => audio.clearHistory()}
              className="mt-2 text-[11px] font-medium text-muted underline-offset-4 hover:text-foreground hover:underline"
            >
              {t["settings.clearHistory"]}
            </button>
          </>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs">
          <span className="text-muted">
            {t["settings.bookmarks"]}: <span className="tabular-nums text-foreground">{formatNumber(bookmarks, lang)}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              saveJson(STORAGE_KEYS.bookmarks, []);
              setBookmarks(0);
            }}
            className="inline-flex items-center py-1.5 text-[11px] font-medium text-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            {t["settings.clearBookmarks"]}
          </button>
        </div>
      </section>
    </div>
  );
}

function formatSize(bytes: number, lang: Locale): string {
  const t = getDict(lang);
  if (bytes >= 1024 * 1024) {
    return `${formatNumber(Number((bytes / (1024 * 1024)).toFixed(1)), lang)} ${t["audio.mb"]}`;
  }
  return `${formatNumber(Math.round(bytes / 1024), lang)} ${t["audio.kb"]}`;
}
