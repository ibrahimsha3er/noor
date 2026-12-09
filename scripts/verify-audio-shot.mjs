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
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(`${base}/ar/quran/2`, { waitUntil: "networkidle0", timeout: 60000 });

// Play Ayat al-Kursi: long enough that a mid-verse playhead is unambiguous.
await page.evaluate(() => {
  const article = document.querySelector('article[data-ayah="255"]');
  article?.scrollIntoView({ block: "center" });
});
await new Promise((r) => setTimeout(r, 600));
await page.evaluate(() => {
  const article = document.querySelector('article[data-ayah="255"]');
  const button = article?.querySelector("button");
  button?.click();
});

// Wait for a mid-verse position, then for the bar to agree with the element.
const state = await page.evaluate(async () => {
  const audio = document.querySelector("audio");
  const started = Date.now();
  while (audio && Date.now() - started < 25000) {
    if (audio.currentTime > 12 && Number.isFinite(audio.duration) && audio.duration > 0) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await new Promise((r) => setTimeout(r, 800));
  const bar = document.querySelector(".has-audio-bar");
  const text = bar?.innerText ?? "";
  const times = text.match(/(\d{1,2}:\d{2})\s*\/\s*(\d{1,2}:\d{2})/);
  const toSeconds = (v) => { const [m, s] = v.split(":").map(Number); return m * 60 + s; };
  return {
    src: audio?.currentSrc ?? null,
    currentTime: audio ? Number(audio.currentTime.toFixed(2)) : null,
    duration: audio ? Number(audio.duration.toFixed(2)) : null,
    paused: audio?.paused ?? null,
    barVisible: Boolean(bar),
    barTextTail: text.split("\n").slice(-4).join(" | "),
    shownElapsed: times ? toSeconds(times[1]) : null,
    shownDuration: times ? toSeconds(times[2]) : null,
    consistent: times ? toSeconds(times[1]) <= toSeconds(times[2]) : false,
    clockOrder: (() => {
      const elapsed = document.querySelector('[data-testid="audio-elapsed"]');
      const total = document.querySelector('[data-testid="audio-total"]');
      if (!elapsed || !total) return null;
      const a = elapsed.getBoundingClientRect();
      const b = total.getBoundingClientRect();
      return { elapsedLeftOfTotal: a.left < b.left, elapsed: elapsed.textContent, total: total.textContent };
    })(),
  };
});

await page.screenshot({ path: "/downloads/noor-audio-player.png" });
await browser.close();
console.log(JSON.stringify({ state, errors: errors.slice(0, 5) }, null, 2));
