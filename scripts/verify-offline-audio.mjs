import puppeteer from "puppeteer-core";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

await page.goto(`${base}/ar/quran/1`, { waitUntil: "networkidle0", timeout: 60000 });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });

const clicked = await page.evaluate(() => {
  const button = Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.includes("تحميل التلاوة"));
  button?.click();
  return Boolean(button);
});

// Wait for the "available offline" pill.
let state = null;
for (let i = 0; i < 90; i += 1) {
  state = await page.evaluate(() => {
    const pill = Array.from(document.querySelectorAll("span")).find((s) => s.textContent?.includes("متاحة بدون إنترنت"));
    return { done: Boolean(pill), text: pill ? pill.innerText.replace(/\n/g, " | ") : null };
  });
  if (state.done) break;
  await new Promise((r) => setTimeout(r, 500));
}

const cacheInfo = await page.evaluate(async () => {
  const cache = await caches.open("noor-audio-v1");
  const keys = await cache.keys();
  let bytes = 0;
  for (const key of keys) {
    const hit = await cache.match(key);
    bytes += Number(hit?.headers.get("content-length") ?? 0);
  }
  const map = window.localStorage.getItem("noor:audio-urls:7:1");
  return { entries: keys.length, urls: keys.slice(0, 2).map((k) => k.url), bytes, mapSize: map ? Object.keys(JSON.parse(map)).length : 0 };
});

const header = await page.evaluate(() => {
  const pill = Array.from(document.querySelectorAll("span")).find((s) => s.textContent?.includes("متاحة بدون إنترنت"));
  const box = (pill ?? document.body).getBoundingClientRect();
  return { x: 0, y: Math.max(box.top - 120, 0), width: 1280, height: 320 };
});
await page.screenshot({ path: "/downloads/noor-offline-download.png", clip: header });

// Now cut the network and play from cache.
await page.setOfflineMode(true);
await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
await new Promise((r) => setTimeout(r, 1500));
await page.evaluate(() => {
  const article = document.querySelector('article[data-ayah="1"]');
  const button = article?.querySelector("button");
  button?.click();
});
await new Promise((r) => setTimeout(r, 4000));

const offline = await page.evaluate(() => {
  const audio = document.querySelector("audio");
  return {
    online: navigator.onLine,
    src: audio?.currentSrc ?? null,
    currentTime: audio ? Number(audio.currentTime.toFixed(2)) : null,
    paused: audio?.paused ?? null,
    readyState: audio?.readyState ?? null,
  };
});
await page.screenshot({ path: "/downloads/noor-offline-playing.png" });

await page.setOfflineMode(false);
await browser.close();
console.log(JSON.stringify({ clicked, state, cacheInfo, offline, errors: errors.slice(0, 6) }, null, 2));
