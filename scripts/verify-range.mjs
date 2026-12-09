import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${base}/ar/quran/1`, { waitUntil: "networkidle0", timeout: 60000 });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.evaluate(() => { document.querySelector('article[data-ayah="1"] button')?.click(); });
await new Promise((r) => setTimeout(r, 2500));
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => x.getAttribute("aria-label") === "تكرار نطاق من الآيات");
  b?.click();
});
await new Promise((r) => setTimeout(r, 300));
await page.evaluate(() => {
  const inputs = Array.from(document.querySelectorAll('input[type="number"]'));
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  const values = ["1", "2"];
  inputs.forEach((input, i) => { setter.call(input, values[i]); input.dispatchEvent(new Event("input", { bubbles: true })); });
  Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === "تطبيق")?.click();
});
const timeline = [];
const started = Date.now();
let last = null;
while (Date.now() - started < 32000) {
  const snap = await page.evaluate(() => {
    const a = document.querySelector("audio");
    return { src: a?.currentSrc?.split("/").pop() ?? null, t: Number(a?.currentTime.toFixed(1)), paused: a?.paused };
  });
  const key = `${snap.src}|${snap.paused}`;
  if (key !== last) { timeline.push({ ms: Date.now() - started, ...snap }); last = key; }
  if (timeline.length >= 5) break;
  await new Promise((r) => setTimeout(r, 400));
}
await browser.close();
console.log(JSON.stringify({ timeline, errors: errors.slice(0, 3) }, null, 2));
