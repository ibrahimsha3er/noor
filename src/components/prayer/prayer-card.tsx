"use client";

import { ArrowLeft, ArrowRight, Clock, CloudMoon, CloudSun, MapPin, Moon, Sun, Sunrise, Sunset } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { hijriLabel } from "@/lib/hijri";
import { getDict, type Locale } from "@/lib/i18n";
import {
  CITIES,
  DEFAULT_CITY,
  METHODS,
  OBLIGATORY,
  PRAYERS,
  computeSchedule,
  formatClock,
  type MethodId,
  type PrayerId,
  type Schedule,
} from "@/lib/prayer";
import { loadJson, saveJson, STORAGE_KEYS } from "@/lib/storage";
import { cn, formatNumber } from "@/lib/utils";

const ICONS: Record<PrayerId, typeof Sun> = {
  fajr: CloudMoon,
  sunrise: Sunrise,
  dhuhr: Sun,
  asr: CloudSun,
  maghrib: Sunset,
  isha: Moon,
};

const LABELS: Record<PrayerId, Record<Locale, string>> = {
  fajr: { ar: "الفجر", en: "Fajr" },
  sunrise: { ar: "الشروق", en: "Sunrise" },
  dhuhr: { ar: "الظهر", en: "Dhuhr" },
  asr: { ar: "العصر", en: "Asr" },
  maghrib: { ar: "المغرب", en: "Maghrib" },
  isha: { ar: "العشاء", en: "Isha" },
};

function useNow(active: boolean) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    if (!active) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

export function PrayerCard({
  lang,
  initialSchedule,
  variant = "home",
}: {
  lang: Locale;
  initialSchedule: Schedule;
  variant?: "home" | "full";
}) {
  const t = getDict(lang);
  const [cityId, setCityId] = useState(DEFAULT_CITY.id);
  const [method, setMethod] = useState<MethodId>(DEFAULT_CITY.method);
  const [schedule, setSchedule] = useState<Schedule>(initialSchedule);
  const [hydrated, setHydrated] = useState(false);
  const now = useNow(true);

  // Restore the city/method the reader picked earlier and recompute locally.
  useEffect(() => {
    const storedCity = loadJson<string>(STORAGE_KEYS.city, DEFAULT_CITY.id);
    const storedMethod = loadJson<MethodId | null>(STORAGE_KEYS.method, null);
    const city = CITIES.find((c) => c.id === storedCity) ?? DEFAULT_CITY;
    const nextMethod = storedMethod ?? city.method;
    setCityId(city.id);
    setMethod(nextMethod);
    setSchedule(computeSchedule({ lat: city.lat, lng: city.lng, tz: city.tz, method: nextMethod }));
    setHydrated(true);
  }, []);

  const city = CITIES.find((c) => c.id === cityId) ?? DEFAULT_CITY;

  function applyCity(nextCityId: string, nextMethod?: MethodId) {
    const nextCity = CITIES.find((c) => c.id === nextCityId) ?? DEFAULT_CITY;
    const resolvedMethod = nextMethod ?? nextCity.method;
    setCityId(nextCity.id);
    setMethod(resolvedMethod);
    setSchedule(computeSchedule({ lat: nextCity.lat, lng: nextCity.lng, tz: nextCity.tz, method: resolvedMethod }));
    saveJson(STORAGE_KEYS.city, nextCity.id);
    saveJson(STORAGE_KEYS.method, resolvedMethod);
  }

  function useMyLocation() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || city.tz;
        setCityId("current-location");
        setSchedule(
          computeSchedule({ lat: pos.coords.latitude, lng: pos.coords.longitude, tz, method }),
        );
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 },
    );
  }

  const [locating, setLocating] = useState(false);

  const next = schedule.next;
  const nextAt = next ? new Date(next.at).getTime() : 0;

  const countdown = useMemo(() => {
    if (!now || !next) return null;
    const remaining = Math.max(0, nextAt - now.getTime());
    return {
      total: remaining,
      hours: Math.floor(remaining / 3_600_000),
      minutes: Math.floor((remaining % 3_600_000) / 60_000),
      seconds: Math.floor((remaining % 60_000) / 1000),
    };
  }, [now, next, nextAt]);

  const progress = useMemo(() => {
    if (!now || !next) return 0;
    const nowMs = now.getTime();
    const previous = OBLIGATORY.map((id) => new Date(schedule.times[id]).getTime())
      .filter((value) => value <= nowMs)
      .sort((a, b) => b - a)[0];
    const start = previous ?? new Date(schedule.times.fajr).getTime() - 8 * 3_600_000;
    const span = nextAt - start;
    if (span <= 0) return 0;
    return Math.min(1, Math.max(0, (nowMs - start) / span));
  }, [now, next, nextAt, schedule]);

  const radius = 86;
  const circumference = 2 * Math.PI * radius;
  const cityLabel = cityId === "current-location" ? t["prayer.locationUsed"] : city.name[lang];

  return (
    <div className={cn("surface-card relative overflow-hidden", variant === "full" ? "p-7 sm:p-9" : "p-6 sm:p-7")}>
      <div className="pattern-islamic pointer-events-none absolute -end-16 -top-16 h-56 w-56 opacity-[0.06]" aria-hidden="true" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary">
            <Clock className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <h3 className="text-base font-semibold">{t["home.prayer.title"]}</h3>
        </div>

        <label className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2/70 px-3 py-1.5 text-xs text-foreground">
          <MapPin className="h-3.5 w-3.5 text-muted" strokeWidth={1.8} />
          <span className="sr-only">{t["prayer.city"]}</span>
          <select
            value={cityId}
            onChange={(event) => applyCity(event.target.value)}
            className="max-w-[9.5rem] cursor-pointer appearance-none bg-transparent py-1 text-xs font-medium outline-none"
          >
            {cityId === "current-location" && <option value="current-location">{t["prayer.locationUsed"]}</option>}
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name[lang]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={cn("mt-5 grid items-center gap-6", variant === "full" ? "lg:grid-cols-[auto_1fr]" : "")}>
        <div className="relative mx-auto grid h-[196px] w-[196px] place-items-center">
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="noor-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="var(--primary)" />
                <stop offset="100%" stopColor="var(--gold)" />
              </linearGradient>
            </defs>
            <circle cx="100" cy="100" r={radius} fill="none" stroke="var(--border)" strokeWidth="9" />
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="url(#noor-ring)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
              className="transition-[stroke-dashoffset] duration-700"
            />
          </svg>
          <div className="text-center">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted">{t["home.prayer.next"]}</p>
            <p className="mt-1 text-lg font-semibold">{next ? LABELS[next.id][lang] : "—"}</p>
            <p className="font-latin mt-0.5 text-2xl font-semibold tabular-nums text-primary">
              {next ? formatClock(next.at, schedule.tz, lang) : "—"}
            </p>
            {countdown && (
              <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] tabular-nums text-muted">
                <span>{t["home.prayer.remaining"]}</span>
                <span className="font-semibold text-foreground">
                  {formatNumber(countdown.hours, lang)}
                  {t["home.prayer.hours"]} {formatNumber(countdown.minutes, lang)}
                  {t["home.prayer.minutes"]} {formatNumber(countdown.seconds, lang)}
                  {t["home.prayer.seconds"]}
                </span>
              </p>
            )}
          </div>
        </div>

        <div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRAYERS.map((id) => {
              const Icon = ICONS[id];
              const active = next?.id === id;
              return (
                <li
                  key={id}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border px-3 py-3 transition-colors",
                    active ? "border-gold/45 bg-gold/10" : "border-border bg-surface-2/40",
                  )}
                >
                  <Icon className={cn("h-4 w-4", active ? "text-gold" : "text-muted")} strokeWidth={1.7} />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] text-muted">{LABELS[id][lang]}</p>
                    <p className="font-latin mt-0.5 text-[19px] font-semibold leading-tight tracking-tight tabular-nums">
                      {formatClock(schedule.times[id], schedule.tz, lang)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11.5px] text-muted">
              {hydrated && now ? hijriLabel(now, lang) : "\u00a0"}
            </p>
            {variant === "home" ? (
              <Link
                href={`/${lang}/prayer-times`}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:opacity-80 py-1"
              >
                {t["home.prayer.allTimes"]}
                {lang === "ar" ? <ArrowLeft className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
              </Link>
            ) : (
              <button
                type="button"
                onClick={useMyLocation}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11.5px] font-medium text-foreground transition-colors hover:bg-surface-2"
              >
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.8} />
                {locating ? t["prayer.locating"] : t["prayer.useLocation"]}
              </button>
            )}
          </div>
        </div>
      </div>

      {variant === "full" && (
        <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs text-muted">
            {t["prayer.method"]}
            <select
              value={method}
              onChange={(event) => applyCity(cityId, event.target.value as MethodId)}
              className="h-10 rounded-xl border border-border bg-surface px-3 text-sm text-foreground outline-none"
            >
              {METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label[lang]}
                </option>
              ))}
            </select>
          </label>
          <p className="self-end text-[11.5px] leading-relaxed text-muted">{t["prayer.note"]}</p>
        </div>
      )}
    </div>
  );
}
