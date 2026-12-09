import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.evaluateOnNewDocument(() => {
  window.localStorage.setItem("noor:audio-history", JSON.stringify([
    { surah: 2, ayah: 255, surahName: "البقرة", at: Date.now() },
    { surah: 1, ayah: 1, surahName: "الفاتحة", at: Date.now() - 3600_000 },
  ]));
  window.localStorage.setItem("noor:audio-downloads", JSON.stringify({
    "7:1": { recitation: 7, surah: 1, name: "الفاتحة", ayahs: 7, bytes: 796680, at: Date.now() },
  }));
  window.localStorage.setItem("noor:bookmarks", JSON.stringify([{ surah: 2, ayah: 255, surahName: "البقرة", text: "", at: Date.now() }]));
  window.localStorage.setItem("noor:reader-prefs", JSON.stringify({ size: 30, leading: 2.1, night: false }));
});
await page.goto(`${base}/ar/settings`, { waitUntil: "networkidle0", timeout: 60000 });
await new Promise((r) => setTimeout(r, 800));
const text = await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll("section")).find((s) => s.textContent?.includes("سجل الاستماع"));
  return card ? card.innerText.split("\n").filter(Boolean).slice(0, 12) : null;
});
const box = await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll("section")).find((s) => s.textContent?.includes("سجل الاستماع"));
  if (!card) return null;
  const r = card.getBoundingClientRect();
  return { x: Math.max(r.left - 10, 0), y: Math.max(r.top - 10, 0), width: Math.min(r.width + 20, 1280), height: Math.min(r.height + 20, 880) };
});
await page.screenshot({ path: "/downloads/noor-settings.png", fullPage: true });
await page.screenshot({ path: "/downloads/noor-settings-data.png", clip: box ?? undefined });
await browser.close();
console.log(JSON.stringify({ text }, null, 2));
