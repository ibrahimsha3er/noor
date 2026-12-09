import fs from "node:fs";
import puppeteer from "puppeteer-core";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const outDir = "/downloads";
fs.mkdirSync(outDir, { recursive: true });

const jobs = [
  { path: "/ar", name: "noor-home-ar-light", w: 1440, h: 1000, full: true },
  { path: "/ar", name: "noor-home-ar-dark", w: 1440, h: 1000, full: true, dark: true },
  { path: "/ar/quran", name: "noor-quran-index", w: 1440, h: 1000, full: true },
  { path: "/ar/quran/2", name: "noor-reader-baqarah", w: 1440, h: 1000, full: false },
  { path: "/ar/quran/2", name: "noor-reader-dark", w: 1440, h: 1000, full: false, dark: true },
  { path: "/ar/quran/mushaf/2", name: "noor-mushaf-page-2", w: 1440, h: 1100, full: false },
  { path: "/ar/prayer-times", name: "noor-prayer-times", w: 1440, h: 1100, full: true },
  { path: `/ar/search?q=${encodeURIComponent("الرحمن")}`, name: "noor-search", w: 1440, h: 1000, full: true },
  { path: "/en", name: "noor-home-en", w: 1440, h: 1000, full: true },
  { path: "/ar", name: "noor-home-mobile", w: 390, h: 844, full: true },
  { path: "/ar/quran/36", name: "noor-reader-yaseen-mobile", w: 390, h: 844, full: false },
];

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none", "--hide-scrollbars"],
});

const results = [];
for (const job of jobs) {
  const page = await browser.newPage();
  await page.setViewport({ width: job.w, height: job.h, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([
    { name: "prefers-color-scheme", value: job.dark ? "dark" : "light" },
  ]);
  const response = await page.goto(base + job.path, { waitUntil: "networkidle0", timeout: 60000 });
  // give web fonts and the countdown ring a moment to settle
  await page.evaluate(() => document.fonts.ready);
  await new Promise((resolve) => setTimeout(resolve, 900));
  const file = `${outDir}/${job.name}.png`;
  await page.screenshot({ path: file, fullPage: job.full });
  results.push({ name: job.name, status: response?.status(), file });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
