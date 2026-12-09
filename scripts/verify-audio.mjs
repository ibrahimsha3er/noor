import puppeteer from "puppeteer-core";

const base = process.env.BASE_URL ?? "http://localhost:3100";

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars"],
});

const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(String(error)));

await page.goto(`${base}/ar/quran/1`, { waitUntil: "networkidle0", timeout: 60000 });

// The first action button inside an ayah card is the play button.
const playButton = await page.$('article[data-ayah="1"] button');
await playButton.click();
await new Promise((resolve) => setTimeout(resolve, 4000));

const state = await page.evaluate(() => {
  const audio = document.querySelector("audio");
  return {
    src: audio?.currentSrc ?? audio?.getAttribute("src") ?? null,
    currentTime: audio ? Number(audio.currentTime.toFixed(2)) : null,
    paused: audio?.paused ?? null,
    readyState: audio?.readyState ?? null,
    barVisible: Boolean(document.querySelector(".has-audio-bar")),
    barText: document.querySelector(".has-audio-bar") ? document.body.innerText.match(/الفاتحة[^\n]*/)?.[0] ?? null : null,
  };
});

await page.screenshot({ path: "/downloads/noor-audio-player.png" });

// Try the next-ayah control too.
const before = state.currentTime;
await page.evaluate(() => {
  const buttons = Array.from(document.querySelectorAll("button[aria-label]"));
  const next = buttons.find((button) => button.getAttribute("aria-label") === "التالي");
  next?.click();
});
await new Promise((resolve) => setTimeout(resolve, 3500));
const after = await page.evaluate(() => {
  const audio = document.querySelector("audio");
  return { src: audio?.currentSrc ?? null, currentTime: audio ? Number(audio.currentTime.toFixed(2)) : null };
});

await browser.close();
console.log(JSON.stringify({ state, before, after, errors: errors.slice(0, 5) }, null, 2));
