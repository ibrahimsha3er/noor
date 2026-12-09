import { CalculationMethod, Coordinates, Madhab, PrayerTimes, type CalculationParameters } from "adhan";
import type { Locale } from "./i18n";

export type PrayerId = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

export const PRAYERS: PrayerId[] = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
/** Sunrise is listed but is not a prayer, so it is excluded from "next prayer". */
export const OBLIGATORY: PrayerId[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

export type MethodId =
  | "Egyptian"
  | "MuslimWorldLeague"
  | "UmmAlQura"
  | "Karachi"
  | "NorthAmerica"
  | "Dubai"
  | "Kuwait"
  | "Qatar"
  | "Turkey"
  | "Singapore"
  | "Tehran"
  | "MoonsightingCommittee";

const METHOD_FACTORIES: Record<MethodId, () => CalculationParameters> = {
  Egyptian: CalculationMethod.Egyptian,
  MuslimWorldLeague: CalculationMethod.MuslimWorldLeague,
  UmmAlQura: CalculationMethod.UmmAlQura,
  Karachi: CalculationMethod.Karachi,
  NorthAmerica: CalculationMethod.NorthAmerica,
  Dubai: CalculationMethod.Dubai,
  Kuwait: CalculationMethod.Kuwait,
  Qatar: CalculationMethod.Qatar,
  Turkey: CalculationMethod.Turkey,
  Singapore: CalculationMethod.Singapore,
  Tehran: CalculationMethod.Tehran,
  MoonsightingCommittee: CalculationMethod.MoonsightingCommittee,
};

export const METHODS: Array<{ id: MethodId; label: Record<Locale, string> }> = [
  { id: "Egyptian", label: { ar: "الهيئة المصرية العامة للمساحة", en: "Egyptian General Authority" } },
  { id: "UmmAlQura", label: { ar: "أم القرى — مكة المكرمة", en: "Umm al-Qura, Makkah" } },
  { id: "MuslimWorldLeague", label: { ar: "رابطة العالم الإسلامي", en: "Muslim World League" } },
  { id: "Karachi", label: { ar: "جامعة العلوم الإسلامية — كراتشي", en: "University of Islamic Sciences, Karachi" } },
  { id: "NorthAmerica", label: { ar: "الجمعية الإسلامية لأمريكا الشمالية", en: "ISNA (North America)" } },
  { id: "Dubai", label: { ar: "دبي", en: "Dubai" } },
  { id: "Kuwait", label: { ar: "الكويت", en: "Kuwait" } },
  { id: "Qatar", label: { ar: "قطر", en: "Qatar" } },
  { id: "Turkey", label: { ar: "تركيا — ديانت", en: "Turkey (Diyanet)" } },
  { id: "Singapore", label: { ar: "سنغافورة", en: "Singapore" } },
  { id: "Tehran", label: { ar: "طهران", en: "Tehran" } },
  { id: "MoonsightingCommittee", label: { ar: "لجنة رؤية الهلال", en: "Moonsighting Committee" } },
];

export type City = {
  id: string;
  name: Record<Locale, string>;
  country: Record<Locale, string>;
  lat: number;
  lng: number;
  tz: string;
  method: MethodId;
};

export const CITIES: City[] = [
  { id: "al-mahallah-al-kubra", name: { ar: "المحلة الكبرى", en: "Al Mahallah al Kubra" }, country: { ar: "مصر", en: "Egypt" }, lat: 30.9706, lng: 31.1669, tz: "Africa/Cairo", method: "Egyptian" },
  { id: "cairo", name: { ar: "القاهرة", en: "Cairo" }, country: { ar: "مصر", en: "Egypt" }, lat: 30.0444, lng: 31.2357, tz: "Africa/Cairo", method: "Egyptian" },
  { id: "alexandria", name: { ar: "الإسكندرية", en: "Alexandria" }, country: { ar: "مصر", en: "Egypt" }, lat: 31.2001, lng: 29.9187, tz: "Africa/Cairo", method: "Egyptian" },
  { id: "giza", name: { ar: "الجيزة", en: "Giza" }, country: { ar: "مصر", en: "Egypt" }, lat: 30.0131, lng: 31.2089, tz: "Africa/Cairo", method: "Egyptian" },
  { id: "tanta", name: { ar: "طنطا", en: "Tanta" }, country: { ar: "مصر", en: "Egypt" }, lat: 30.7865, lng: 31.0004, tz: "Africa/Cairo", method: "Egyptian" },
  { id: "mansoura", name: { ar: "المنصورة", en: "Mansoura" }, country: { ar: "مصر", en: "Egypt" }, lat: 31.0409, lng: 31.3785, tz: "Africa/Cairo", method: "Egyptian" },
  { id: "aswan", name: { ar: "أسوان", en: "Aswan" }, country: { ar: "مصر", en: "Egypt" }, lat: 24.0889, lng: 32.8998, tz: "Africa/Cairo", method: "Egyptian" },
  { id: "makkah", name: { ar: "مكة المكرمة", en: "Makkah" }, country: { ar: "السعودية", en: "Saudi Arabia" }, lat: 21.4225, lng: 39.8262, tz: "Asia/Riyadh", method: "UmmAlQura" },
  { id: "madinah", name: { ar: "المدينة المنورة", en: "Madinah" }, country: { ar: "السعودية", en: "Saudi Arabia" }, lat: 24.4672, lng: 39.6111, tz: "Asia/Riyadh", method: "UmmAlQura" },
  { id: "riyadh", name: { ar: "الرياض", en: "Riyadh" }, country: { ar: "السعودية", en: "Saudi Arabia" }, lat: 24.7136, lng: 46.6753, tz: "Asia/Riyadh", method: "UmmAlQura" },
  { id: "jeddah", name: { ar: "جدة", en: "Jeddah" }, country: { ar: "السعودية", en: "Saudi Arabia" }, lat: 21.4858, lng: 39.1925, tz: "Asia/Riyadh", method: "UmmAlQura" },
  { id: "dubai", name: { ar: "دبي", en: "Dubai" }, country: { ar: "الإمارات", en: "UAE" }, lat: 25.2048, lng: 55.2708, tz: "Asia/Dubai", method: "Dubai" },
  { id: "doha", name: { ar: "الدوحة", en: "Doha" }, country: { ar: "قطر", en: "Qatar" }, lat: 25.2854, lng: 51.531, tz: "Asia/Qatar", method: "Qatar" },
  { id: "kuwait-city", name: { ar: "مدينة الكويت", en: "Kuwait City" }, country: { ar: "الكويت", en: "Kuwait" }, lat: 29.3759, lng: 47.9774, tz: "Asia/Kuwait", method: "Kuwait" },
  { id: "amman", name: { ar: "عمّان", en: "Amman" }, country: { ar: "الأردن", en: "Jordan" }, lat: 31.9539, lng: 35.9106, tz: "Asia/Amman", method: "MuslimWorldLeague" },
  { id: "istanbul", name: { ar: "إسطنبول", en: "Istanbul" }, country: { ar: "تركيا", en: "Türkiye" }, lat: 41.0082, lng: 28.9784, tz: "Europe/Istanbul", method: "Turkey" },
  { id: "casablanca", name: { ar: "الدار البيضاء", en: "Casablanca" }, country: { ar: "المغرب", en: "Morocco" }, lat: 33.5731, lng: -7.5898, tz: "Africa/Casablanca", method: "MuslimWorldLeague" },
  { id: "london", name: { ar: "لندن", en: "London" }, country: { ar: "المملكة المتحدة", en: "United Kingdom" }, lat: 51.5072, lng: -0.1276, tz: "Europe/London", method: "MoonsightingCommittee" },
  { id: "paris", name: { ar: "باريس", en: "Paris" }, country: { ar: "فرنسا", en: "France" }, lat: 48.8566, lng: 2.3522, tz: "Europe/Paris", method: "MuslimWorldLeague" },
  { id: "new-york", name: { ar: "نيويورك", en: "New York" }, country: { ar: "الولايات المتحدة", en: "United States" }, lat: 40.7128, lng: -74.006, tz: "America/New_York", method: "NorthAmerica" },
];

export const DEFAULT_CITY = CITIES[0];

export type Schedule = {
  times: Record<PrayerId, string>;
  next: { id: PrayerId; at: string } | null;
  tz: string;
  computedAt: string;
};

/** Astronomical prayer times for "now" at the given coordinates. No network, no API key. */
export function computeSchedule(options: {
  lat: number;
  lng: number;
  tz: string;
  method?: MethodId;
  madhab?: "shafi" | "hanafi";
  now?: Date;
}): Schedule {
  const now = options.now ?? new Date();
  const params = METHOD_FACTORIES[options.method ?? "Egyptian"]();
  if ((options.madhab ?? "shafi") === "hanafi") params.madhab = Madhab.Hanafi;

  const coordinates = new Coordinates(options.lat, options.lng);
  const today = new PrayerTimes(coordinates, now, params);

  const times: Record<PrayerId, string> = {
    fajr: today.fajr.toISOString(),
    sunrise: today.sunrise.toISOString(),
    dhuhr: today.dhuhr.toISOString(),
    asr: today.asr.toISOString(),
    maghrib: today.maghrib.toISOString(),
    isha: today.isha.toISOString(),
  };

  let next: { id: PrayerId; at: string } | null = null;
  for (const id of OBLIGATORY) {
    if (today[id].getTime() > now.getTime()) {
      next = { id, at: times[id] };
      break;
    }
  }
  if (!next) {
    const tomorrow = new PrayerTimes(coordinates, new Date(now.getTime() + 86_400_000), params);
    next = { id: "fajr", at: tomorrow.fajr.toISOString() };
  }

  return { times, next, tz: options.tz, computedAt: now.toISOString() };
}

export function formatClock(iso: string, tz: string, locale: Locale): string {
  // Prayer clocks use Latin digits ("5:08") even in Arabic, matching Egyptian
  // prayer-time apps; the AM/PM marker stays Arabic. Other numbers on the page
  // keep Arabic-Indic digits.
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: tz,
    hour12: true,
  }).format(new Date(iso));
}
