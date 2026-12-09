import puppeteer from "puppeteer-core";
const base = "http://localhost:3100";
const tag = process.argv[2] || "before";
const pages = [
  { path: "/ar", name: "home" },
  { path: "/ar/quran/2", name: "reader" },
  { path: "/ar/adhkar/27", name: "adhkar" },
  { path: "/ar/settings", name: "settings" },
  { path: "/ar/calendar", name: "calendar" },
  { path: "/ar/search?q=%D8%A7%D9%84%D9%84%D9%87", name: "search" },
];
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
for (const p of pages) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`${base}${p.path}`, { waitUntil: "networkidle0", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: `/tmp/${tag}-${p.name}.png` });
  console.log(`/tmp/${tag}-${p.name}.png`);
  await page.close();
  await ctx.close();
}
await browser.close();
