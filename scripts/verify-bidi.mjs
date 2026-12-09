import puppeteer from "puppeteer-core";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars"],
});
const errors = [];
const page = await browser.newPage();
page.on("pageerror", (e) => errors.push(String(e)));
await page.setViewport({ width: 1280, height: 900 });

await page.evaluateOnNewDocument(() => {
  window.localStorage.setItem("noor:last-read", JSON.stringify({ surah: 2, ayah: 255, page: 42, at: Date.now() }));
});

await page.goto(`${base}/ar/quran/mushaf/2`, { waitUntil: "networkidle0", timeout: 60000 });
const mushaf = await page.evaluate(() => {
  const a = document.querySelector('[data-testid="mushaf-page"]');
  const b = document.querySelector('[data-testid="mushaf-total"]');
  if (!a || !b) return null;
  const ra = a.getBoundingClientRect();
  const rb = b.getBoundingClientRect();
  return { page: a.textContent, total: b.textContent, currentLeftOfTotal: ra.left < rb.left };
});
await page.screenshot({ path: "/downloads/noor-mushaf-page-2.png" });

await page.goto(`${base}/ar`, { waitUntil: "networkidle0", timeout: 60000 });
const home = await page.evaluate(() => {
  const a = document.querySelector('[data-testid="continue-page"]');
  const b = document.querySelector('[data-testid="continue-total"]');
  if (!a || !b) return null;
  const ra = a.getBoundingClientRect();
  const rb = b.getBoundingClientRect();
  return { page: a.textContent, total: b.textContent, currentLeftOfTotal: ra.left < rb.left };
});
const box = await page.evaluate(() => {
  const a = document.querySelector('[data-testid="continue-page"]');
  const el = a?.closest("section, article");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: 0, y: Math.max(r.top - 20, 0), width: 1280, height: Math.min(r.height + 40, 880) };
});
await page.screenshot({ path: "/downloads/noor-home-continue.png", clip: box ?? undefined });

await browser.close();
console.log(JSON.stringify({ mushaf, home, errors: errors.slice(0, 3) }, null, 2));
