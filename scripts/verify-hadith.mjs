import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const out = {};

await page.goto(`${base}/ar/hadith`, { waitUntil: "networkidle0", timeout: 60000 });
out.index = await page.evaluate(() => ({ title: document.querySelector("h1")?.textContent, chips: document.querySelectorAll("a[href*='category=']").length }));
await page.screenshot({ path: "/downloads/noor-hadith.png" });

await page.goto(`${base}/ar/hadith?category=1`, { waitUntil: "networkidle0", timeout: 60000 });
out.list = await page.evaluate(() => ({ items: document.querySelectorAll("ul > li a").length, first: document.querySelector("ul > li a")?.textContent?.slice(0, 60) }));

await page.goto(`${base}/ar/hadith/5907`, { waitUntil: "networkidle0", timeout: 60000 });
out.detail = await page.evaluate(() => {
  const article = document.querySelector("article");
  const text = article?.innerText ?? "";
  return {
    grade: text.split("\n").find((line) => line.includes("صحيح") || line.includes("حسن")) ?? null,
    hasReference: text.includes("المرجع"),
    hasExplanation: text.includes("الشرح"),
    chars: text.length,
    sample: text.slice(0, 160).replace(/\n/g, " | "),
  };
});
await page.screenshot({ path: "/downloads/noor-hadith-detail.png" });

await page.goto(`${base}/en/hadith`, { waitUntil: "networkidle0", timeout: 60000 });
out.english = await page.evaluate(() => ({ title: document.querySelector("h1")?.textContent, chips: document.querySelectorAll("a[href*='category=']").length }));

await browser.close();
console.log(JSON.stringify({ ...out, errors: errors.slice(0, 4) }, null, 2));
