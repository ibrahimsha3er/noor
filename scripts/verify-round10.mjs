import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL || "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });

const checks = [
  { path: "/ar", expect: ["متابعة القراءة"], shot: "/downloads/noor-r10-home.png" },
  { path: "/en", expect: ["Continue reading"], shot: null },
  { path: "/ar/quran/2", expect: ["البقرة"], shot: "/downloads/noor-r10-reader.png", amiri: true },
  { path: "/ar/search?q=zzzzzz", expect: ["مفيش نتائج"], shot: "/downloads/noor-r10-empty-search.png" },
  { path: "/ar/favourites", expect: ["المفضلة فاضية"], shot: "/downloads/noor-r10-empty-favourites.png" },
  { path: "/ar/stats", expect: ["لسه مفيش إحصائيات"], shot: null },
  { path: "/ar/does-not-exist", expect: ["الصفحة غير موجودة"], shot: "/downloads/noor-r10-404.png" },
  { path: "/nope", expect: ["Page not found"], shot: null },
];

let failures = 0;
for (const c of checks) {
  // fresh context per check: no localStorage carried over from earlier pages
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.evaluateOnNewDocument(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  const res = await page.goto(`${base}${c.path}`, { waitUntil: "networkidle0", timeout: 60000 }).catch((e) => ({ status: () => "ERR" }));
  await new Promise((r) => setTimeout(r, 900));
  const info = await page.evaluate(() => ({
    text: document.body.innerText,
    cls: +window.__cls.toFixed(4),
    amiri: [...document.fonts].some((f) => f.family.includes("Amiri") && f.status === "loaded"),
    quranFont: (() => { const el = document.querySelector(".quran-text"); return el ? getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "") : null; })(),
  }));
  const missing = c.expect.filter((t) => !info.text.includes(t));
  const amiriOk = c.amiri === undefined ? true : info.amiri === c.amiri;
  const ok = missing.length === 0 && amiriOk;
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${c.path} status=${res.status()} cls=${info.cls} amiri=${info.amiri} quranFont=${info.quranFont}${missing.length ? " missing=" + JSON.stringify(missing) : ""}`);
  if (c.shot) await page.screenshot({ path: c.shot });
  await page.close();
  await context.close();
}
console.log(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
await browser.close();
