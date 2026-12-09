import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const paths = (process.env.PATHS ?? "/ar,/ar/quran/2,/ar/adhkar/27").split(",");
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });

for (const path of paths) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const resources = [];
  page.on("response", async (res) => {
    const req = res.request();
    let kb = 0;
    try { kb = Math.round((await res.buffer()).length / 1024); } catch {}
    resources.push({ type: req.resourceType(), kb });
  });
  await page.goto(`${base}${path}`, { waitUntil: "networkidle0", timeout: 60000 });
  const vitals = await page.evaluate(async () => {
    const nav = performance.getEntriesByType("navigation")[0];
    const paint = performance.getEntriesByType("paint");
    const fcp = paint.find((e) => e.name === "first-contentful-paint")?.startTime ?? null;
    const lcp = await new Promise((resolve) => {
      let v = null;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) v = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
      setTimeout(() => resolve(v), 1200);
    });
    const cls = await new Promise((resolve) => {
      let total = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) total += e.value; }).observe({ type: "layout-shift", buffered: true });
      setTimeout(() => resolve(+total.toFixed(4)), 1200);
    });
    return { ttfb: Math.round(nav.responseStart), fcp: Math.round(fcp ?? 0), lcp: Math.round(lcp ?? 0), cls };
  });
  const total = resources.reduce((a, r) => a + r.kb, 0);
  const fontKB = resources.filter((r) => r.type === "font").reduce((a, r) => a + r.kb, 0);
  console.log(`${path}  ttfb=${vitals.ttfb}ms fcp=${vitals.fcp}ms lcp=${vitals.lcp}ms cls=${vitals.cls}  total=${total}KB fonts=${fontKB}KB reqs=${resources.length}`);
  await page.close();
}
await browser.close();
