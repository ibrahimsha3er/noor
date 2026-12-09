import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${base}/ar/quran/2`, { waitUntil: "networkidle0", timeout: 60000 });
await new Promise((r) => setTimeout(r, 800));
const read = () => page.evaluate(() => ({
  y: Math.round(window.scrollY),
  centre: (() => {
    const mid = window.innerHeight / 2;
    const hit = Array.from(document.querySelectorAll("article[data-ayah]")).find((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    });
    return hit?.getAttribute("data-ayah") ?? null;
  })(),
}));
const seq = [await read()];
for (const key of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp"]) {
  await page.keyboard.press(key);
  await new Promise((r) => setTimeout(r, 900));
  seq.push(await read());
}
await browser.close();
console.log(JSON.stringify(seq));
