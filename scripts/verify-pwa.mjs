import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage();
await page.goto(`${base}/ar/quran`, { waitUntil: "networkidle0", timeout: 60000 });
const registered = await page.evaluate(async () => {
  if (!("serviceWorker" in navigator)) return "unsupported";
  const reg = await navigator.serviceWorker.ready;
  return reg.active ? "active" : "pending";
});
await new Promise((r) => setTimeout(r, 2000));
await page.setOfflineMode(true);
let offlineResult;
try {
  const resp = await page.goto(`${base}/ar/quran`, { waitUntil: "domcontentloaded", timeout: 20000 });
  offlineResult = { status: resp?.status() ?? null, title: await page.title(), text: (await page.evaluate(() => document.body.innerText)).slice(0, 60) };
} catch (error) {
  offlineResult = { error: String(error).slice(0, 120) };
}
await browser.close();
console.log(JSON.stringify({ registered, offlineResult }, null, 2));
