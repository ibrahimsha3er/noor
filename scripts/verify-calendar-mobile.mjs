import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const out = {};

await page.setViewport({ width: 1280, height: 1100 });
await page.goto(`${base}/ar/calendar`, { waitUntil: "networkidle0", timeout: 60000 });
out.calendar = await page.evaluate(() => {
  const cells = Array.from(document.querySelectorAll(".grid.grid-cols-7 > div")).filter((d) => d.querySelector("span"));
  const today = document.querySelector(".bg-primary\\/\\[0\\.07\\]");
  return {
    month: document.querySelector(".text-sm.font-semibold")?.textContent ?? null,
    dayCells: cells.length,
    firstDay: cells[0]?.innerText.replace(/\n/g, " "),
    lastDay: cells[cells.length - 1]?.innerText.replace(/\n/g, " "),
    todayCell: today ? today.innerText.replace(/\n/g, " ") : null,
    occasions: document.body.innerText.includes("مناسبات الشهر"),
  };
});
await page.screenshot({ path: "/downloads/noor-calendar.png" });

// Mobile pass: no horizontal overflow on the main pages.
const pages = ["/ar", "/ar/quran/1", "/ar/calendar", "/ar/settings", "/ar/adhkar", "/ar/tafsir?surah=2&ayah=255", "/ar/hadith", "/ar/stats", "/ar/favourites", "/ar/search?q=%D8%A7%D9%84%D9%84%D9%87"];
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
out.mobile = [];
for (const path of pages) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle0", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 300));
  const info = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    unlabelledButtons: Array.from(document.querySelectorAll("button")).filter(
      (b) => !b.getAttribute("aria-label") && !b.textContent?.trim() && !b.getAttribute("title"),
    ).length,
  }));
  out.mobile.push({ path, ...info, overflow: info.scrollWidth > info.innerWidth + 1 });
}
await page.goto(`${base}/ar/quran/1`, { waitUntil: "networkidle0", timeout: 60000 });
await page.screenshot({ path: "/downloads/noor-mobile-reader.png" });
await page.goto(`${base}/ar/calendar`, { waitUntil: "networkidle0", timeout: 60000 });
await page.screenshot({ path: "/downloads/noor-mobile-calendar.png" });

await browser.close();
console.log(JSON.stringify({ ...out, errors: errors.slice(0, 4) }, null, 2));
