import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL || "http://localhost:3100";
const path = process.env.PATHNAME || "/ar";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.evaluateOnNewDocument(() => {
  window.__shifts = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.hadRecentInput) continue;
      window.__shifts.push({
        t: Math.round(e.startTime), value: +e.value.toFixed(4),
        sources: (e.sources || []).map((s) => ({
          node: s.node ? (s.node.tagName + "." + (s.node.className || "").toString().slice(0, 60)) : null,
          prev: s.previousRect ? [Math.round(s.previousRect.y), Math.round(s.previousRect.height)] : null,
          cur: s.currentRect ? [Math.round(s.currentRect.y), Math.round(s.currentRect.height)] : null,
        })),
      });
    }
  }).observe({ type: "layout-shift", buffered: true });
  window.__fonts = [];
  document.fonts.ready.then(() => window.__fonts.push({ at: Math.round(performance.now()), state: document.fonts.status }));
  document.fonts.addEventListener("loadingdone", () => window.__fonts.push({ at: Math.round(performance.now()), event: "loadingdone", loaded: [...document.fonts].filter(f => f.status === "loaded").map(f => f.family) }));
});
await page.goto(`${base}${path}`, { waitUntil: "networkidle0", timeout: 60000 });
await new Promise((r) => setTimeout(r, 1500));
const out = await page.evaluate(() => ({
  cls: +window.__shifts.reduce((a, s) => a + s.value, 0).toFixed(4),
  shifts: window.__shifts,
  fonts: window.__fonts,
  fontsList: [...document.fonts].map(f => ({ family: f.family, weight: f.weight, status: f.status })),
}));
console.log(JSON.stringify(out, null, 1));
await browser.close();
