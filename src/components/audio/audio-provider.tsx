"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import reciterData from "@/data/audio/reciters.json";
import { readAyahUrls } from "@/lib/audio-downloads";
import { STORAGE_KEYS, loadJson, saveJson } from "@/lib/storage";

export type Reciter = { id: number; nameAr: string; nameEn: string; style: string | null };
export type Track = { surah: number; ayah: number; surahName: string };
export type RepeatRange = { surah: number; from: number; to: number };
export type HistoryEntry = { surah: number; ayah: number; surahName: string; at: number };
export type SavedPosition = { surah: number; ayah: number; surahName: string; seconds: number; at: number };

export const RECITERS: Reciter[] = (reciterData.reciters as Array<Reciter & { verifiedSamples: unknown }>).map(
  ({ verifiedSamples: _samples, ...reciter }) => reciter,
);

type AudioContextValue = {
  queue: Track[];
  index: number;
  current: Track | null;
  playing: boolean;
  loading: boolean;
  error: string | null;
  speed: number;
  repeat: boolean;
  volume: number;
  reciter: Reciter;
  progress: number;
  duration: number;
  range: RepeatRange | null;
  history: HistoryEntry[];
  position: SavedPosition | null;
  playVerse: (queue: Track[], index: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setSpeed: (value: number) => void;
  setRepeat: (value: boolean) => void;
  setVolume: (value: number) => void;
  setReciterId: (id: number) => void;
  setRange: (range: RepeatRange | null) => void;
  clearHistory: () => void;
  stop: () => void;
};

const AudioContext = createContext<AudioContextValue | null>(null);

export function useAudio(): AudioContextValue {
  const value = useContext(AudioContext);
  if (!value) throw new Error("useAudio must be used inside <AudioProvider>");
  return value;
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speed, setSpeedState] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolumeState] = useState(1);
  const [reciterId, setReciterIdState] = useState(7);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [range, setRangeState] = useState<RepeatRange | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [position, setPosition] = useState<SavedPosition | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cache = useRef(new Map<string, string>());

  const current = index >= 0 ? queue[index] ?? null : null;
  const reciter = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0],
    [reciterId],
  );

  useEffect(() => {
    setReciterIdState(loadJson<number>(STORAGE_KEYS.reciter, 7));
    setSpeedState(loadJson<number>(STORAGE_KEYS.speed, 1));
    setVolumeState(loadJson<number>(STORAGE_KEYS.volume, 1));
    setHistory(loadJson<HistoryEntry[]>(STORAGE_KEYS.audioHistory, []));
    setPosition(loadJson<SavedPosition | null>(STORAGE_KEYS.audioPosition, null));
  }, []);

  const urlFor = useCallback(async (track: Track, reciterIdValue: number): Promise<string | null> => {
    const key = `${reciterIdValue}:${track.surah}:${track.ayah}`;
    const cached = cache.current.get(key);
    if (cached) return cached;
    // A downloaded surah already knows its files, so playback needs no network.
    const offline = readAyahUrls(reciterIdValue, track.surah)[track.ayah];
    if (offline) {
      cache.current.set(key, offline);
      return offline;
    }
    const response = await fetch(`/api/quran/audio?recitation=${reciterIdValue}&ayah=${track.surah}:${track.ayah}`);
    if (!response.ok) return null;
    const data = (await response.json()) as { url?: string };
    if (!data.url) return null;
    cache.current.set(key, data.url);
    return data.url;
  }, []);

  // Load and play whenever the selected track or reciter changes.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      const url = await urlFor(current, reciterId);
      if (cancelled) return;
      setLoading(false);
      if (!url) {
        setError("audio-unavailable");
        return;
      }
      audio.src = url;
      audio.playbackRate = speed;
      audio.volume = volume;
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
      setHistory((entries) => {
        const last = entries[0];
        if (last && last.surah === current.surah && last.ayah === current.ayah) return entries;
        const next = [{ surah: current.surah, ayah: current.ayah, surahName: current.surahName, at: Date.now() }, ...entries].slice(0, 30);
        saveJson(STORAGE_KEYS.audioHistory, next);
        return next;
      });
      // Warm the next ayah so continuous playback has no gap.
      const nextTrack = queue[index + 1];
      if (nextTrack) void urlFor(nextTrack, reciterId);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.surah, current?.ayah, reciterId, urlFor]);

  const playVerse = useCallback((nextQueue: Track[], nextIndex: number) => {
    setQueue(nextQueue);
    setIndex(nextIndex);
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    if (audio.paused) {
      void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      audio.pause();
      setPlaying(false);
    }
  }, [current]);

  const next = useCallback(() => {
    setIndex((value) => (value + 1 < queue.length ? value + 1 : value));
  }, [queue.length]);

  const previous = useCallback(() => {
    setIndex((value) => (value > 0 ? value - 1 : value));
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setProgress(seconds);
  }, []);

  const setSpeed = useCallback((value: number) => {
    setSpeedState(value);
    saveJson(STORAGE_KEYS.speed, value);
    if (audioRef.current) audioRef.current.playbackRate = value;
  }, []);

  const setVolume = useCallback((value: number) => {
    setVolumeState(value);
    saveJson(STORAGE_KEYS.volume, value);
    if (audioRef.current) audioRef.current.volume = value;
  }, []);

  const setReciterId = useCallback((id: number) => {
    setReciterIdState(id);
    saveJson(STORAGE_KEYS.reciter, id);
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setPlaying(false);
    setQueue([]);
    setIndex(-1);
    setProgress(0);
    setDuration(0);
  }, []);

  const setRange = useCallback((next: RepeatRange | null) => {
    setRangeState(next && next.to >= next.from ? next : null);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveJson(STORAGE_KEYS.audioHistory, []);
  }, []);

  const rememberPosition = useCallback(
    (seconds: number) => {
      if (!current) return;
      const entry: SavedPosition = {
        surah: current.surah,
        ayah: current.ayah,
        surahName: current.surahName,
        seconds: Math.floor(seconds),
        at: Date.now(),
      };
      setPosition(entry);
      saveJson(STORAGE_KEYS.audioPosition, entry);
    },
    [current],
  );

  const value: AudioContextValue = {
    queue,
    index,
    current,
    playing,
    loading,
    error,
    speed,
    repeat,
    volume,
    reciter,
    progress,
    duration,
    range,
    history,
    position,
    playVerse,
    toggle,
    next,
    previous,
    seek,
    setSpeed,
    setRepeat,
    setVolume,
    setReciterId,
    setRange,
    clearHistory,
    stop,
  };

  return (
    <AudioContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => {
          const time = event.currentTarget.currentTime;
          setProgress(time);
          if (Math.floor(time) % 5 === 0) rememberPosition(time);
        }}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
        onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onEnded={() => {
          const audio = audioRef.current;
          if (repeat && audio) {
            audio.currentTime = 0;
            void audio.play();
            return;
          }
          if (range && current && range.surah === current.surah && current.ayah >= range.to) {
            const start = queue.findIndex((track) => track.surah === range.surah && track.ayah === range.from);
            if (start >= 0) {
              // Looping a one-ayah range keeps the same track, so replay it directly.
              if (start === index) {
                const element = audioRef.current;
                if (element) {
                  element.currentTime = 0;
                  void element
                    .play()
                    .then(() => setPlaying(true))
                    .catch(() => setPlaying(false));
                }
              } else {
                setIndex(start);
              }
              return;
            }
          }
          if (index + 1 < queue.length) setIndex(index + 1);
          else setPlaying(false);
        }}
      />
    </AudioContext.Provider>
  );
}
