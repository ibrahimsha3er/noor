import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const ctx = await b.createBrowserContext();
const p = await ctx.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.goto("http://localhost:3100/ar", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 600));
await p.evaluate(() => {
  const cards = Array.from(document.querySelectorAll(".surface-card"));
  const card = cards.find((c) => c.textContent?.includes("متابعة القراءة"));
  card?.scrollIntoView({ block: "center" });
});
await new Promise((r) => setTimeout(r, 400));
await p.screenshot({ path: "/downloads/noor-r10-card.png" });
await b.close();
