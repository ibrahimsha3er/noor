import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${base}/ar/quran/1`, { waitUntil: "networkidle0", timeout: 60000 });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => x.textContent?.includes("تحميل التلاوة"));
  b?.click();
});
for (let i = 0; i < 90; i += 1) {
  const done = await page.evaluate(() => Array.from(document.querySelectorAll("span")).some((s) => s.textContent?.includes("متاحة بدون إنترنت")));
  if (done) break;
  await new Promise((r) => setTimeout(r, 500));
}
const detail = await page.evaluate(async () => {
  const cache = await caches.open("noor-audio-v1");
  const keys = await cache.keys();
  const rows = [];
  let cl = 0, blob = 0;
  for (const key of keys) {
    const hit = await cache.match(key);
    const length = Number(hit?.headers.get("content-length") ?? 0);
    const size = hit ? (await hit.clone().blob()).size : 0;
    cl += length; blob += size;
    rows.push({ url: key.url.split("/").pop(), length, size, type: hit?.type, status: hit?.status });
  }
  const pill = Array.from(document.querySelectorAll("span")).find((s) => s.textContent?.includes("متاحة بدون إنترنت"));
  return { rows, contentLengthTotal: cl, blobTotal: blob, pill: pill?.innerText.replace(/\n/g, " | ") };
});
await browser.close();
console.log(JSON.stringify(detail, null, 2));
