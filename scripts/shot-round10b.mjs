import puppeteer from "puppeteer-core";
const base = "http://localhost:3100";
const shots = [
  { path: "/ar", name: "/downloads/noor-r10-home.png" },
  { path: "/ar/search?q=%D8%A7%D9%84%D9%84%D9%87", name: "/downloads/noor-r10-search.png" },
  { path: "/ar/adhkar/27", name: "/downloads/noor-r10-adhkar.png" },
  { path: "/ar/tafsir", name: "/downloads/noor-r10-tafsir.png" },
];
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
for (const s of shots) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`${base}${s.path}`, { waitUntil: "networkidle0", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 900));
  await page.screenshot({ path: s.name });
  console.log(s.name);
  await page.close();
  await context.close();
}
await browser.close();
