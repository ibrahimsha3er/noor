import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${base}/ar/quran/2`, { waitUntil: "networkidle0", timeout: 60000 });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.evaluate(() => {
  const article = document.querySelector('article[data-ayah="255"]');
  article?.scrollIntoView({ block: "center" });
});
await new Promise((r) => setTimeout(r, 500));
await page.evaluate(() => { document.querySelector('article[data-ayah="255"] button')?.click(); });
await new Promise((r) => setTimeout(r, 5000));
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => x.getAttribute("aria-label") === "تكرار نطاق من الآيات");
  b?.click();
});
await new Promise((r) => setTimeout(r, 400));
await page.evaluate(() => {
  const inputs = Array.from(document.querySelectorAll('input[type="number"]'));
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  const values = ["255", "257"];
  inputs.forEach((input, i) => { setter.call(input, values[i]); input.dispatchEvent(new Event("input", { bubbles: true })); });
});
await new Promise((r) => setTimeout(r, 300));
const barBox = await page.evaluate(() => {
  const bar = document.querySelector(".has-audio-bar > div, .has-audio-bar .container-page");
  const rect = (bar ?? document.body).getBoundingClientRect();
  return { x: 0, y: Math.max(window.innerHeight - 200, 0), width: 1280, height: 200 };
});
await page.screenshot({ path: "/tmp/full-range.png" });
await browser.close();
console.log("shot ok");
