import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const out = {};

await page.evaluateOnNewDocument(() => {
  const now = Date.now();
  window.localStorage.setItem("noor:bookmarks", JSON.stringify([
    { surah: 2, ayah: 255, surahName: "البقرة", text: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ", at: now },
    { surah: 18, ayah: 10, surahName: "الكهف", text: "رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً", at: now },
  ]));
  window.localStorage.setItem("noor:reading-log", JSON.stringify({
    "2": { surah: 2, ayah: 255, page: 42, at: now },
    "18": { surah: 18, ayah: 10, page: 293, at: now - 86400000 },
  }));
  window.localStorage.setItem("noor:reading-days", JSON.stringify(["2026-12-07", "2026-12-08"]));
  window.localStorage.setItem("noor:last-read", JSON.stringify({ surah: 2, ayah: 255, page: 42, at: now }));
});

await page.goto(`${base}/ar/favourites`, { waitUntil: "networkidle0", timeout: 60000 });
out.favourites = await page.evaluate(() => ({ items: document.querySelectorAll("ul > li").length, first: document.querySelector("ul > li")?.innerText.slice(0, 60) }));
await page.screenshot({ path: "/downloads/noor-favourites.png" });

await page.goto(`${base}/ar/stats`, { waitUntil: "networkidle0", timeout: 60000 });
out.stats = await page.evaluate(() => ({
  cards: Array.from(document.querySelectorAll("section, div")).length,
  text: document.body.innerText.split("\n").filter(Boolean).slice(0, 24),
}));
await page.screenshot({ path: "/downloads/noor-stats.png" });

await page.goto(`${base}/ar/search?q=%D8%A7%D9%84%D9%84%D9%87%D9%85", `, { waitUntil: "networkidle0", timeout: 60000 }).catch(() => null);
await page.goto(`${base}/ar/search?q=${encodeURIComponent("اللهم")}`, { waitUntil: "networkidle0", timeout: 60000 });
out.search = await page.evaluate(() => ({
  adhkarSection: document.body.innerText.includes("من الأذكار"),
  adhkarLinks: document.querySelectorAll("a[href*='/adhkar/']").length,
}));
await page.screenshot({ path: "/downloads/noor-search-all.png" });

await browser.close();
console.log(JSON.stringify({ ...out, errors: errors.slice(0, 4) }, null, 2));
