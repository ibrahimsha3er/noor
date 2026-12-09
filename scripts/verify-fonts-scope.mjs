import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL || "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });

const withAmiri = ["/ar", "/en", "/ar/quran/2", "/ar/adhkar/27", "/ar/hadith/5907", "/ar/tafsir", "/ar/search?q=%D8%A7%D9%84%D9%84%D9%87"];
const withoutAmiri = ["/ar/calendar", "/ar/settings", "/ar/stats", "/ar/about", "/ar/prayer-times", "/ar/favourites", "/ar/design-system"];

async function check(path, expected) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.evaluateOnNewDocument(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  const fonts = [];
  page.on("response", async (res) => {
    if (!/\.woff2($|\?)/.test(res.url())) return;
    try { fonts.push((await res.buffer()).length); } catch {}
  });
  await page.goto(`${base}${path}`, { waitUntil: "networkidle0", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 800));
  const info = await page.evaluate(() => {
    const el = document.querySelector(".quran-text");
    return {
      cls: +window.__cls.toFixed(4),
      amiri: [...document.fonts].some((f) => f.family.includes("Amiri") && f.status === "loaded"),
      quranFont: el ? getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "") : null,
    };
  });
  const ok = info.amiri === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${path.padEnd(34)} amiri=${info.amiri} (expected ${expected}) cls=${info.cls} font=${info.quranFont} fonts=${fonts.length} files/${Math.round(fonts.reduce((a, b) => a + b, 0) / 1024)}KB`);
  await page.close();
  await context.close();
  return ok;
}

let bad = 0;
for (const p of withAmiri) if (!(await check(p, true))) bad += 1;
for (const p of withoutAmiri) if (!(await check(p, false))) bad += 1;
console.log(bad === 0 ? "FONT SCOPE OK" : `${bad} FAILED`);
await browser.close();
