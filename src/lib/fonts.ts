import { Amiri_Quran } from "next/font/google";
import type { CSSProperties } from "react";

/**
 * Amiri Quran is only loaded on the routes that actually render Quranic or
 * dhikr text (Quran, home hero ayah, adhkar, hadith, tafsir, search). Every
 * other page keeps the system Arabic serif stack from globals.css.
 */
export const amiriQuran = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-amiri",
  display: "swap",
});

/** Same family stack the Quran layout used, applied where the font is loaded. */
export const scriptureFontStyle = {
  "--font-quran": 'var(--font-amiri), "Traditional Arabic", "Times New Roman", serif',
} as CSSProperties;
