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

const out = {};

await page.goto(`${base}/ar/quran/1`, { waitUntil: "networkidle0", timeout: 60000 });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });

// 1) download for offline
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => x.textContent?.includes("تحميل التلاوة"));
  b?.click();
});
for (let i = 0; i < 90; i += 1) {
  const done = await page.evaluate(() => Array.from(document.querySelectorAll("span")).some((s) => s.textContent?.includes("متاحة بدون إنترنت")));
  if (done) break;
  await new Promise((r) => setTimeout(r, 400));
}
out.pill = await page.evaluate(() => {
  const pill = Array.from(document.querySelectorAll("span")).find((s) => s.textContent?.includes("متاحة بدون إنترنت"));
  return pill ? pill.innerText.replace(/\n/g, " | ") : null;
});
out.cache = await page.evaluate(async () => {
  const cache = await caches.open("noor-audio-v1");
  const keys = await cache.keys();
  let bytes = 0;
  for (const key of keys) {
    const hit = await cache.match(key);
    bytes += Number(hit?.headers.get("content-length") ?? 0);
  }
  return { entries: keys.length, bytes };
});
await page.screenshot({ path: "/downloads/noor-reader-download.png", clip: { x: 0, y: 0, width: 1280, height: 430 } });

// 2) range repeat over a single ayah
await page.evaluate(() => {
  document.querySelector('article[data-ayah="1"] button')?.click();
});
await new Promise((r) => setTimeout(r, 4000));
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => x.getAttribute("aria-label") === "تكرار نطاق من الآيات");
  b?.click();
});
await new Promise((r) => setTimeout(r, 400));
out.rangeInputs = await page.evaluate(() => {
  const inputs = Array.from(document.querySelectorAll('input[type="number"]'));
  return inputs.map((i) => i.value);
});
await page.evaluate(() => {
  const inputs = Array.from(document.querySelectorAll('input[type="number"]'));
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  for (const input of inputs) {
    setter.call(input, "1");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const apply = Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === "تطبيق");
  apply?.click();
});
await new Promise((r) => setTimeout(r, 600));
out.rangePressed = await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => x.getAttribute("aria-label") === "تكرار نطاق من الآيات");
  return b?.getAttribute("aria-pressed");
});
await page.screenshot({ path: "/downloads/noor-audio-range.png", clip: { x: 0, y: 780, width: 1280, height: 120 } });

// let the verse finish and confirm it restarts instead of stopping
const before = await page.evaluate(() => Number(document.querySelector("audio")?.currentTime ?? 0));
await new Promise((r) => setTimeout(r, 9000));
out.loop = await page.evaluate(() => {
  const audio = document.querySelector("audio");
  return { src: audio?.currentSrc?.split("/").pop() ?? null, currentTime: Number(audio?.currentTime.toFixed(1)), paused: audio?.paused };
});

// 3) resume chip after a reload
await page.reload({ waitUntil: "networkidle0", timeout: 60000 });
await new Promise((r) => setTimeout(r, 1200));
out.resume = await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => x.textContent?.includes("كمّل التلاوة"));
  return b ? b.innerText.trim() : null;
});

// 4) settings page
await page.goto(`${base}/ar/settings`, { waitUntil: "networkidle0", timeout: 60000 });
await new Promise((r) => setTimeout(r, 600));
out.settings = await page.evaluate(() => {
  const heads = Array.from(document.querySelectorAll("section h2")).map((h) => h.textContent);
  return { sections: heads, downloads: document.body.innerText.includes("تلاوات محمّلة"), text: document.body.innerText.slice(0, 220) };
});
await page.screenshot({ path: "/downloads/noor-settings.png", fullPage: true });

await browser.close();
console.log(JSON.stringify({ ...out, before, errors: errors.slice(0, 5) }, null, 2));
