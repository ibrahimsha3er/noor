"use client";

import {
  Check,
  Keyboard,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  MoveVertical,
  Play,
  Plus,
  Sun,
  Type,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAudio } from "@/components/audio/audio-provider";
import { getDict, type Locale } from "@/lib/i18n";
import { DEFAULT_PREFS, STORAGE_KEYS, loadJson, readBookmarks, saveJson, saveLastRead, toggleBookmark } from "@/lib/storage";
import { cn, clamp, formatNumber } from "@/lib/utils";

/** Only what the reader shell needs per ayah: no text, so the flight payload stays small. */
export type Track = { surah: number; ayah: number; surahName: string; page: number };

type Props = {
  lang: Locale;
  verses: Track[];
  bismillah?: string | null;
  initialAyah?: number;
};

/**
 * Reading shell: toolbar, keyboard shortcuts, progress and the delegated
 * handlers for the server-rendered ayah cards.
 *
 * The cards themselves are not client components. One click listener on the list
 * container reads data-action / data-ayah, and the visual state (active card,
 * playing card, bookmarked star) is applied straight to the DOM node, which is
 * what keeps hydration cheap on long surahs.
 */
export function Reader({ lang, verses, bismillah, initialAyah }: Props) {
  const t = getDict(lang);
  const audio = useAudio();
  const queue = useMemo(
    () => verses.map((v) => ({ surah: v.surah, ayah: v.ayah, surahName: v.surahName })),
    [verses],
  );
  const [size, setSize] = useState(DEFAULT_PREFS.size);
  const [leading, setLeading] = useState(DEFAULT_PREFS.leading);
  const [night, setNight] = useState(false);
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState<number | null>(initialAyah ?? null);
  const [toast, setToast] = useState<string | null>(null);
  const [shortcuts, setShortcuts] = useState(false);
  const [jump, setJump] = useState("");
  const saveTimer = useRef<number | null>(null);
  const [listEl, setListEl] = useState<HTMLElement | null>(null);
  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);

  const cardFor = (ayah: number) => listEl?.querySelector<HTMLElement>(`[data-ayah="${ayah}"]`) ?? null;

  /* ---------- the cards are server markup: adopt them by id, once ---------- */
  useEffect(() => {
    setListEl(document.getElementById("ayah-list"));
    setRootEl(document.getElementById("reader-root"));
  }, []);

  /* ---------- preferences ---------- */
  useEffect(() => {
    const prefs = loadJson(STORAGE_KEYS.prefs, DEFAULT_PREFS);
    setSize(prefs.size);
    setLeading(prefs.leading);
    setNight(prefs.night);
  }, []);

  useEffect(() => {
    saveJson(STORAGE_KEYS.prefs, { size, leading, night });
  }, [size, leading, night]);

  useEffect(() => {
    if (!rootEl) return;
    rootEl.style.setProperty("--reader-size", `${size}px`);
    rootEl.style.setProperty("--reader-leading", String(leading));
    rootEl.classList.toggle("reader-night", night);
  }, [rootEl, size, leading, night]);

  useEffect(() => {
    document.body.classList.toggle("focus-mode", focus);
    return () => document.body.classList.remove("focus-mode");
  }, [focus]);

  /* ---------- bookmarks: one storage read for the whole surah ---------- */
  useEffect(() => {
    const root = listEl;
    if (!root) return;
    const saved = new Set(readBookmarks().map((b) => `${b.surah}:${b.ayah}`));
    for (const card of root.querySelectorAll<HTMLElement>("[data-ayah]")) {
      const on = saved.has(`${card.dataset.surah}:${card.dataset.ayah}`);
      card.dataset.saved = on ? "true" : "false";
      card.querySelector('[data-action="bookmark"]')?.setAttribute("aria-pressed", String(on));
    }
  }, [verses, listEl]);

  /* ---------- active + playing state, applied to the DOM ---------- */
  useEffect(() => {
    const root = listEl;
    if (!root) return;
    for (const card of root.querySelectorAll<HTMLElement>("[data-ayah]")) {
      const ayah = Number(card.dataset.ayah);
      const playing = audio.current?.surah === Number(card.dataset.surah) && audio.current?.ayah === ayah;
      card.classList.toggle("is-playing", Boolean(playing) && Boolean(audio.playing));
      card.classList.toggle("is-active", !playing && ayah === active);
    }
  }, [active, audio.current, audio.playing, listEl]);

  /* ---------- jump to a verse ---------- */
  const scrollTo = useCallback((surah: number, ayah: number) => {
    const el = cardFor(ayah);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("ayah-target");
    window.setTimeout(() => el.classList.remove("ayah-target"), 3600);
    setActive(ayah);
  }, [listEl]);

  /* ---------- keyboard: move between ayahs, play, open the shortcut list ---------- */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const index = verses.findIndex((verse) => verse.ayah === active);

      if (event.key === "?" || (event.key === "/" && event.shiftKey)) {
        event.preventDefault();
        setShortcuts((value) => !value);
        return;
      }
      if (event.key === "Escape") {
        setShortcuts(false);
        return;
      }
      if (event.key === "ArrowDown" || event.key === "j") {
        const next = verses[Math.min(index + 1, verses.length - 1)];
        if (next) {
          event.preventDefault();
          scrollTo(next.surah, next.ayah);
        }
        return;
      }
      if (event.key === "ArrowUp" || event.key === "k") {
        const previous = verses[Math.max(index - 1, 0)];
        if (previous) {
          event.preventDefault();
          scrollTo(previous.surah, previous.ayah);
        }
        return;
      }
      if (event.key === " ") {
        const verse = verses[index];
        if (!verse) return;
        event.preventDefault();
        if (audio.current && audio.current.ayah === verse.ayah && audio.current.surah === verse.surah) {
          audio.toggle();
        } else {
          audio.playVerse(queue, index);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, audio, queue, scrollTo, verses]);

  useEffect(() => {
    if (!initialAyah) return;
    const id = window.setTimeout(() => scrollTo(verses[0]?.surah ?? 1, initialAyah), 350);
    return () => window.clearTimeout(id);
  }, [initialAyah, scrollTo, verses]);

  /* ---------- track the verse being read ---------- */
  useEffect(() => {
    const root = listEl;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const value = Number((entry.target as HTMLElement).dataset.ayah);
          if (Number.isFinite(value)) setActive(value);
        }
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );
    for (const el of root.querySelectorAll("[data-ayah]")) observer.observe(el);
    return () => observer.disconnect();
  }, [verses, listEl]);

  /* ---------- persist the reading position ---------- */
  useEffect(() => {
    if (active === null) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      const verse = verses.find((v) => v.ayah === active);
      if (!verse) return;
      saveLastRead({ surah: verse.surah, ayah: verse.ayah, page: verse.page, at: Date.now() });
    }, 700);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [active, verses]);

  const progress = useMemo(() => {
    if (active === null || verses.length === 0) return 0;
    const index = verses.findIndex((v) => v.ayah === active);
    return index < 0 ? 0 : Math.round(((index + 1) / verses.length) * 100);
  }, [active, verses]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 1800);
  }

  async function copyVerse(verse: Track, ayahText: string) {
    const text = `${ayahText}\n\n${verse.surahName} — ${t["common.ayah"]} ${verse.ayah}\n${window.location.origin}/${lang}/quran/${verse.surah}?ayah=${verse.ayah}`;
    try {
      await navigator.clipboard.writeText(text);
      flash(t["common.copied"]);
    } catch {
      flash(t["common.noResults"]);
    }
  }

  async function shareVerse(verse: Track, ayahText: string) {
    const url = `${window.location.origin}/${lang}/quran/${verse.surah}?ayah=${verse.ayah}`;
    const payload = { title: `${verse.surahName} ${verse.ayah}`, text: ayahText, url };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        return;
      } catch {
        /* user cancelled: fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      flash(t["common.linkCopied"]);
    } catch {
      flash(t["common.noResults"]);
    }
  }

  function bookmark(verse: Track, ayahText: string) {
    const added = toggleBookmark({
      surah: verse.surah,
      ayah: verse.ayah,
      surahName: verse.surahName,
      text: ayahText,
      at: Date.now(),
    });
    const card = cardFor(verse.ayah);
    if (card) {
      card.dataset.saved = added ? "true" : "false";
      card.querySelector('[data-action="bookmark"]')?.setAttribute("aria-pressed", String(added));
    }
    flash(added ? t["reader.saved"] : t["common.bookmark"]);
  }

  /* ---------- one listener for every card ---------- */
  useEffect(() => {
    if (!listEl) return;
    const onListClick = (event: MouseEvent) => {
    const trigger = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!trigger) return;
    const card = trigger.closest<HTMLElement>("[data-ayah]");
    if (!card) return;
    const surah = Number(card.dataset.surah);
    const ayah = Number(card.dataset.ayah);
    const index = verses.findIndex((v) => v.surah === surah && v.ayah === ayah);
    const verse = verses[index];
    if (!verse) return;
    const ayahText = card.querySelector(".reader-ayah")?.textContent?.trim() ?? "";

    switch (trigger.dataset.action) {
      case "play": {
        const current = audio.current?.surah === surah && audio.current?.ayah === ayah;
        if (current) audio.toggle();
        else audio.playVerse(queue, index);
        break;
      }
      case "bookmark":
        bookmark(verse, ayahText);
        break;
      case "copy":
        void copyVerse(verse, ayahText);
        break;
      case "share":
        void shareVerse(verse, ayahText);
        break;
    }
    };
    listEl.addEventListener("click", onListClick);
    return () => listEl.removeEventListener("click", onListClick);
  });

  return (
    <>
      {/* toolbar */}
      <div data-chrome="true" className="sticky top-16 z-30 -mx-1 mb-6 rounded-2xl border border-border bg-background/90 px-3 py-2 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-1 rounded-full border border-border px-2 py-1 text-[11px] text-muted sm:flex">
              <Type className="h-3.5 w-3.5" strokeWidth={1.8} />
              {t["common.fontSize"]}
            </span>
            <button
              type="button"
              onClick={() => setSize((v) => clamp(v - 2, 20, 46))}
              aria-label={`${t["common.fontSize"]} -`}
              className="grid h-8 w-8 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center text-xs tabular-nums text-muted">{formatNumber(size, lang)}</span>
            <button
              type="button"
              onClick={() => setSize((v) => clamp(v + 2, 20, 46))}
              aria-label={`${t["common.fontSize"]} +`}
              className="grid h-8 w-8 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>

            {audio.position && audio.position.surah === (verses[0]?.surah ?? 0) ? (
              <button
                type="button"
                onClick={() => {
                  const at = queue.findIndex((track) => track.ayah === audio.position?.ayah);
                  if (at >= 0) audio.playVerse(queue, at);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-[11px] font-medium text-gold transition-colors hover:bg-gold/15"
              >
                <Play className="h-3 w-3" strokeWidth={2} />
                {t["reader.resumeAudio"]} {formatNumber(audio.position.ayah, lang)}
              </button>
            ) : null}

            <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />

            <span className="hidden items-center gap-1.5 sm:flex">
              <MoveVertical className="h-3.5 w-3.5 text-muted" strokeWidth={1.8} aria-label={t["common.lineHeight"]} />
              <button
                type="button"
                onClick={() => setLeading((v) => clamp(Number((v - 0.15).toFixed(2)), 1.6, 3.2))}
                aria-label={`${t["common.lineHeight"]} -`}
                className="grid h-8 w-8 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLeading((v) => clamp(Number((v + 0.15).toFixed(2)), 1.6, 3.2))}
                aria-label={`${t["common.lineHeight"]} +`}
                className="grid h-8 w-8 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setNight((v) => !v)}
              aria-pressed={night}
              title={t["common.nightMode"]} aria-label={t["common.nightMode"]}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full border transition-colors",
                night ? "border-gold/50 bg-gold/15 text-gold" : "border-border text-muted hover:text-foreground",
              )}
            >
              {night ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setFocus((v) => !v)}
              aria-pressed={focus}
              title={focus ? t["common.exitFocus"] : t["common.focusMode"]} aria-label={focus ? t["common.exitFocus"] : t["common.focusMode"]}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full border transition-colors",
                focus ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted hover:text-foreground",
              )}
            >
              {focus ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setShortcuts(true)}
              aria-label={t["reader.shortcuts"]}
              aria-keyshortcuts="?"
              title={`${t["reader.shortcuts"]} (?)`}
              className="grid h-8 w-8 place-items-center rounded-full border border-border text-muted transition-colors hover:text-foreground"
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                const value = Number(jump);
                const target = verses.find((v) => v.ayah === value);
                if (target) scrollTo(target.surah, target.ayah);
              }}
              className="flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-2 py-1"
            >
              <label htmlFor="jump-ayah" className="sr-only">
                {t["common.jumpToAyah"]}
              </label>
              <input
                id="jump-ayah"
                inputMode="numeric"
                value={jump}
                onChange={(event) => setJump(event.target.value.replace(/[^\d]/g, ""))}
                placeholder={t["common.ayah"]}
                className="h-6 w-14 bg-transparent text-center text-xs outline-none placeholder:text-muted"
              />
              <button type="submit" className="px-1 py-1 text-[11px] font-medium text-primary hover:opacity-80">
                {t["common.go"]}
              </button>
            </form>
          </div>
        </div>

        <div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-gold transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {bismillah && (
        <p className="quran-text mb-8 text-center text-[clamp(1.3rem,3vw,1.8rem)] leading-[2] text-gold">{bismillah}</p>
      )}

      {shortcuts && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          onClick={() => setShortcuts(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="shortcuts-title" className="text-sm font-semibold">
                {t["reader.shortcutsTitle"]}
              </h2>
              <button
                type="button"
                onClick={() => setShortcuts(false)}
                aria-label={t["reader.shortcutClose"]}
                className="grid h-8 w-8 place-items-center rounded-full border border-border text-muted transition-colors hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              {[
                { keys: "↓ / j", label: t["reader.shortcutNext"] },
                { keys: "↑ / k", label: t["reader.shortcutPrev"] },
                { keys: "Space", label: t["reader.shortcutPlay"] },
                { keys: "?", label: t["reader.shortcutHelp"] },
                { keys: "Esc", label: t["reader.shortcutClose"] },
              ].map((row) => (
                <div key={row.keys} className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-3 py-2">
                  <dt className="text-muted">{row.label}</dt>
                  <dd>
                    <kbd dir="ltr" className="rounded-md border border-border bg-surface px-2 py-0.5 font-latin text-[11px] text-foreground">
                      {row.keys}
                    </kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-lg">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" />
            {toast}
          </span>
        </div>
      )}
    </>
  );
}
