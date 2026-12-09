import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const out = {};

await page.goto(`${base}/ar/adhkar`, { waitUntil: "networkidle0", timeout: 60000 });
out.index = await page.evaluate(() => ({
  title: document.querySelector("h1")?.textContent ?? null,
  links: document.querySelectorAll("a[href*='/adhkar/']").length,
  meta: Array.from(document.querySelectorAll("header p")).map((p) => p.textContent?.slice(0, 60)),
}));
await page.screenshot({ path: "/downloads/noor-adhkar.png" });

await page.goto(`${base}/ar/adhkar/27`, { waitUntil: "networkidle0", timeout: 60000 });
out.chapter = await page.evaluate(() => ({
  title: document.querySelector("h1")?.textContent ?? null,
  items: document.querySelectorAll("ol > li").length,
  audio: document.querySelectorAll("audio").length,
  firstAudio: document.querySelector("audio")?.getAttribute("src") ?? null,
  repeats: Array.from(document.querySelectorAll("li span.rounded-full")).map((s) => s.textContent?.trim()).slice(0, 5),
  chars: (document.body.innerText ?? "").length,
}));
await page.screenshot({ path: "/downloads/noor-adhkar-chapter.png" });

await page.goto(`${base}/en/adhkar/28`, { waitUntil: "networkidle0", timeout: 60000 });
out.english = await page.evaluate(() => ({ title: document.querySelector("h1")?.textContent ?? null, items: document.querySelectorAll("ol > li").length }));

await browser.close();
console.log(JSON.stringify({ ...out, errors: errors.slice(0, 4) }, null, 2));
