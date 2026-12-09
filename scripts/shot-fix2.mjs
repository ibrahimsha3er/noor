import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const ctx = await b.createBrowserContext();
const p = await ctx.newPage();
await p.setViewport({ width: 1280, height: 950, deviceScaleFactor: 2 });

await p.goto("http://localhost:3100/ar/prayer-times", { waitUntil: "networkidle2" });
await new Promise(r => setTimeout(r, 900));
await p.screenshot({ path: "/downloads/noor-prayer-times-bigdigits.png" });
console.log("prayer page shot");

const q = await p.evaluateHandle(() => {
  const els = [...document.querySelectorAll("div.surface-card, div")];
  return els.find(e => e.textContent.trim().startsWith("اتجاه القبلة") && e.className.includes("surface-card")) || null;
});
const el = q.asElement();
if (el) { await el.evaluate(n => n.scrollIntoView({block:"center"})); await new Promise(r=>setTimeout(r,400)); await el.screenshot({ path: "/downloads/noor-qibla-card.png" }); console.log("qibla shot ok"); }
else console.log("QIBLA CARD NOT FOUND");
console.log("phase-five text present:", await p.evaluate(() => document.body.innerText.includes("المرحلة الخامسة")));

await p.goto("http://localhost:3100/ar", { waitUntil: "networkidle2" });
await new Promise(r => setTimeout(r, 900));
const home = await p.evaluateHandle(() => {
  const secs=[...document.querySelectorAll("section, div")];
  return secs.find(s => s.textContent.includes("مواقيت الصلاة") && s.className.includes("surface-card")) || null;
});
const h = home.asElement();
if (h) { await h.evaluate(n=>n.scrollIntoView({block:"center"})); await new Promise(r=>setTimeout(r,400)); await h.screenshot({ path: "/downloads/noor-home-prayer-bigdigits.png" }); console.log("home prayer shot ok"); }
else { await p.screenshot({ path: "/downloads/noor-home-prayer-bigdigits.png" }); console.log("home prayer card not found, full viewport shot"); }
await b.close();
