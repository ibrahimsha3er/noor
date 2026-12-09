import puppeteer from "puppeteer-core";
import fs from "node:fs";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const dir = "/tmp/frames";
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "--mute-audio"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

for (const p of ["/ar", "/ar/quran", "/ar/quran/2", "/ar/adhkar", "/ar/adhkar/27", "/ar/search", "/ar/calendar", "/ar/settings"]) {
  await page.goto(`${base}${p}`, { waitUntil: "networkidle0", timeout: 60000 });
}
await page.goto(`${base}/ar`, { waitUntil: "networkidle0", timeout: 60000 });
await sleep(400);

const client = await page.createCDPSession();
const frames = [];
client.on("Page.screencastFrame", async (ev) => {
  const file = `${dir}/f${String(frames.length).padStart(5, "0")}.jpg`;
  fs.writeFileSync(file, Buffer.from(ev.data, "base64"));
  frames.push({ ts: ev.metadata.timestamp, file });
  try { await client.send("Page.screencastFrameAck", { sessionId: ev.sessionId }); } catch {}
});
await client.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });

const glide = async (x1, y1, x2, y2, ms = 1000) => {
  const steps = Math.max(14, Math.round(ms / 30));
  for (let i = 1; i <= steps; i += 1) {
    await page.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
    await sleep(ms / steps);
  }
};
const clickHref = async (href) => {
  const ok = await page.evaluate((h) => {
    const link = document.querySelector(`a[href="${h}"]`);
    if (!link) return false;
    link.click();
    return true;
  }, href);
  if (!ok) await page.goto(`${base}${href}`, { waitUntil: "networkidle0", timeout: 60000 });
  await sleep(650);
};

await glide(1140, 640, 900, 420, 1200);
await sleep(800);
await glide(900, 420, 340, 330, 900);
await sleep(600);

await clickHref("/ar/quran");
await glide(1000, 300, 700, 420, 700);
await clickHref("/ar/quran/2");
await page.evaluate(() => document.querySelector('article[data-ayah="2"]')?.scrollIntoView({ block: "center" }));
await sleep(350);
await page.evaluate(() => document.querySelector('article[data-ayah="2"]')?.querySelector("button")?.click());
await sleep(1100);
await glide(980, 655, 620, 640, 800);
await sleep(1600);

await clickHref("/ar/adhkar");
await glide(980, 320, 760, 430, 600);
await clickHref("/ar/adhkar/27");
await glide(1120, 300, 760, 430, 900);
await sleep(700);

await page.goto(`${base}/ar/search?q=%D8%A7%D9%84%D9%84%D9%87`, { waitUntil: "domcontentloaded", timeout: 60000 });
await sleep(1000);
await glide(1080, 340, 820, 480, 800);
await sleep(1100);

await clickHref("/ar/calendar");
await glide(1060, 320, 760, 500, 900);
await sleep(700);

await clickHref("/ar/settings");
await glide(1100, 300, 740, 470, 900);
await sleep(800);

await client.send("Page.stopScreencast").catch(() => {});
await sleep(200);
await browser.close();

const lines = [];
for (let i = 0; i < frames.length; i += 1) {
  const next = frames[i + 1]?.ts ?? frames[i].ts + 0.12;
  lines.push(`file '${frames[i].file}'`);
  lines.push(`duration ${Math.max(0.04, next - frames[i].ts).toFixed(3)}`);
}
lines.push(`file '${frames[frames.length - 1].file}'`);
fs.writeFileSync(`${dir}/concat.txt`, lines.join("\n") + "\n");
console.log(JSON.stringify({ frames: frames.length, seconds: +(frames[frames.length - 1].ts - frames[0].ts).toFixed(2) }));
