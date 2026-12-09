import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const out = {};

await page.goto(`${base}/ar/quran/2`, { waitUntil: "networkidle0", timeout: 60000 });
await new Promise((r) => setTimeout(r, 800));

const scrollBefore = await page.evaluate(() => window.scrollY);
await page.keyboard.press("ArrowDown");
await new Promise((r) => setTimeout(r, 900));
const afterDown = await page.evaluate(() => ({
  scrollY: Math.round(window.scrollY),
  target: document.querySelector(".ayah-target")?.getAttribute("data-ayah") ?? null,
}));
await page.keyboard.press("ArrowDown");
await new Promise((r) => setTimeout(r, 900));
const afterSecond = await page.evaluate(() => document.querySelector(".ayah-target")?.getAttribute("data-ayah") ?? null);
await page.keyboard.press("ArrowUp");
await new Promise((r) => setTimeout(r, 900));
const afterUp = await page.evaluate(() => document.querySelector(".ayah-target")?.getAttribute("data-ayah") ?? null);

await page.keyboard.press("Space");
await new Promise((r) => setTimeout(r, 3500));
out.play = await page.evaluate(() => {
  const audio = document.querySelector("audio");
  return { src: audio?.currentSrc?.split("/").pop() ?? null, currentTime: Number(audio?.currentTime.toFixed(1)), paused: audio?.paused };
});
await page.keyboard.press("Space");
await new Promise((r) => setTimeout(r, 600));
out.paused = await page.evaluate(() => document.querySelector("audio")?.paused ?? null);

await page.keyboard.press("?");
await new Promise((r) => setTimeout(r, 500));
out.dialog = await page.evaluate(() => {
  const dialog = document.querySelector('[role="dialog"]');
  return dialog ? { open: true, rows: dialog.querySelectorAll("dl > div").length, title: dialog.querySelector("h2")?.textContent } : { open: false };
});
await page.screenshot({ path: "/downloads/noor-shortcuts.png" });
await page.keyboard.press("Escape");
await new Promise((r) => setTimeout(r, 400));
out.dialogClosed = await page.evaluate(() => !document.querySelector('[role="dialog"]'));

// Tab order: the first dozen focus stops must all be labelled.
const stops = [];
for (let i = 0; i < 12; i += 1) {
  await page.keyboard.press("Tab");
  stops.push(await page.evaluate(() => {
    const el = document.activeElement;
    return {
      tag: el?.tagName,
      label: el?.getAttribute("aria-label") ?? el?.getAttribute("title") ?? el?.textContent?.trim().slice(0, 24) ?? null,
    };
  }));
}
out.tab = { stops, unlabelled: stops.filter((s) => !s.label).length };

await browser.close();
console.log(JSON.stringify({ scrollBefore, afterDown, afterSecond, afterUp, ...out, errors: errors.slice(0, 4) }, null, 2));
