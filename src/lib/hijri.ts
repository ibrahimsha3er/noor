import type { Locale } from "./i18n";

/**
 * Hijri dates use the Umm al-Qura calendar through the platform ICU data, so no
 * table of month lengths is hardcoded here. Sightings can still differ by a day;
 * the UI says so where a date matters.
 */
export function hijriLabel(date: Date, locale: Locale): string {
  const tag = locale === "ar" ? "ar-SA-u-ca-islamic-umalqura" : "en-US-u-ca-islamic-umalqura";
  try {
    return new Intl.DateTimeFormat(tag, { day: "numeric", month: "long", year: "numeric" }).format(date);
  } catch {
    return "";
  }
}

export function gregorianLabel(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function shortGregorian(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export type HijriParts = { year: number; month: number; day: number };

/** Hijri parts of a Gregorian instant, from the platform's Umm al-Qura data. */
export function hijriParts(date: Date): HijriParts {
  const tag = "en-US-u-ca-islamic-umalqura";
  const parts = new Intl.DateTimeFormat(tag, { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { year: read("year"), month: read("month"), day: read("day") };
}

const DAY = 86_400_000;

/** First Gregorian day of a Hijri month, found by walking from a 354-day estimate. */
export function startOfHijriMonth(year: number, month: number): Date {
  const estimate = Date.UTC(622, 0, 1) + Math.round((year - 1) * 354.367) * DAY + Math.round((month - 1) * 29.53) * DAY;
  let cursor = new Date(estimate);
  // Step back to the day before the target month, then forward to its first day.
  for (let i = 0; i < 40; i += 1) {
    const parts = hijriParts(cursor);
    if (parts.year < year || (parts.year === year && parts.month < month)) break;
    cursor = new Date(cursor.getTime() - DAY);
  }
  for (let i = 0; i < 400; i += 1) {
    const parts = hijriParts(cursor);
    if (parts.year === year && parts.month === month) {
      return new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate()));
    }
    cursor = new Date(cursor.getTime() + DAY);
  }
  return new Date(estimate);
}

export type HijriDay = { hijri: HijriParts; gregorian: Date };

/** Every day of a Hijri month, in order. */
export function hijriMonthDays(year: number, month: number): HijriDay[] {
  const days: HijriDay[] = [];
  let cursor = startOfHijriMonth(year, month);
  for (let i = 0; i < 31; i += 1) {
    const parts = hijriParts(cursor);
    if (parts.year !== year || parts.month !== month) break;
    days.push({ hijri: parts, gregorian: new Date(cursor) });
    cursor = new Date(cursor.getTime() + DAY);
  }
  return days;
}

export const HIJRI_MONTHS = {
  ar: ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"],
  en: ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"],
};

/** Occasions that fall on a fixed Hijri date. Sighting can move them by a day. */
export const HIJRI_OCCASIONS: Array<{ month: number; day: number; ar: string; en: string }> = [
  { month: 1, day: 1, ar: "رأس السنة الهجرية", en: "Islamic New Year" },
  { month: 1, day: 10, ar: "يوم عاشوراء", en: "Ashura" },
  { month: 3, day: 12, ar: "المولد النبوي", en: "Prophet's birthday (Mawlid)" },
  { month: 7, day: 27, ar: "الإسراء والمعراج", en: "Isra and Mi'raj" },
  { month: 9, day: 1, ar: "أول رمضان", en: "First day of Ramadan" },
  { month: 9, day: 27, ar: "ليلة القدر (المرجّحة)", en: "Laylat al-Qadr (likely night)" },
  { month: 10, day: 1, ar: "عيد الفطر", en: "Eid al-Fitr" },
  { month: 12, day: 9, ar: "يوم عرفة", en: "Day of Arafah" },
  { month: 12, day: 10, ar: "عيد الأضحى", en: "Eid al-Adha" },
];
