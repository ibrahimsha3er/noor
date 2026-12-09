import puppeteer from "puppeteer-core";
const base = "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const shots = [
  { path: "/ar", name: "/downloads/noor-r10-home.png", full: false },
  { path: "/ar/quran/2", name: "/downloads/noor-r10-reader.png", full: false },
  { path: "/ar/adhkar/27", name: "/downloads/noor-r10-adhkar.png", full: false },
];
for (const s of shots) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await page.goto(`${base}${s.path}`, { waitUntil: "networkidle0", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 900));
  await page.screenshot({ path: s.name, fullPage: s.full });
  console.log(s.name);
  await page.close();
}
await browser.close();
