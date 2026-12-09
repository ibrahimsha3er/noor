import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto("http://localhost:3100/ar", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 700));
await page.evaluate(() => {
  const bands = Array.from(document.querySelectorAll(".band-green"));
  bands[0]?.scrollIntoView({ block: "center" });
});
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: "/tmp/after-home-band.png" });
await page.evaluate(() => {
  const bands = Array.from(document.querySelectorAll(".band-green"));
  bands[1]?.scrollIntoView({ block: "center" });
});
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: "/tmp/after-home-hadith.png" });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: "/tmp/after-footer.png" });
console.log("ok");
await browser.close();
