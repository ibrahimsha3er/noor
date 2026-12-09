import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL || "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const paths = ["/ar", "/ar/quran/2", "/ar/adhkar/27"];
for (const p of paths) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const fonts = [];
  page.on("response", async (res) => {
    const url = res.url();
    if (!/\.woff2?($|\?)/.test(url)) return;
    let size = 0;
    try { size = (await res.buffer()).length; } catch {}
    fonts.push({ file: url.split("/").pop().slice(0, 40), kb: Math.round(size / 1024) });
  });
  await page.goto(`${base}${p}`, { waitUntil: "networkidle0", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 800));
  const info = await page.evaluate(() => {
    const el = document.querySelector(".quran-text");
    return {
      quranTextSample: el ? el.textContent.trim().slice(0, 30) : null,
      computedFont: el ? getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "") : null,
      amiriLoaded: [...document.fonts].some((f) => f.family.includes("Amiri") && f.status === "loaded"),
    };
  });
  const total = fonts.reduce((a, f) => a + f.kb, 0);
  console.log(JSON.stringify({ path: p, fontFiles: fonts.length, fontKB: total, files: fonts.map((f) => `${f.file}:${f.kb}k`), ...info }));
  await page.close();
}
await browser.close();
