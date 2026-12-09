import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.evaluateOnNewDocument(() => {
  window.__sh = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__sh.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), src: (e.sources || []).map((s) => ({ n: s.node ? s.node.tagName + "." + String(s.node.className || "").slice(0, 45) : null, prev: s.previousRect ? [Math.round(s.previousRect.y), Math.round(s.previousRect.height)] : null, cur: s.currentRect ? [Math.round(s.currentRect.y), Math.round(s.currentRect.height)] : null })) }); }).observe({ type: "layout-shift", buffered: true });
});
await p.goto(process.argv[2] || "http://localhost:3100/en", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 1200));
console.log(JSON.stringify(await p.evaluate(() => window.__sh), null, 1));
await b.close();
