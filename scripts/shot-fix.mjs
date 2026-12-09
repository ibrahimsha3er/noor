import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const ctx = await b.createBrowserContext();
const p = await ctx.newPage();
await p.setViewport({ width: 1280, height: 900, deviceScaleFactor: 2 });

await p.goto("http://localhost:3100/ar/about", { waitUntil: "networkidle2" });
await new Promise(r => setTimeout(r, 800));
// the roadmap section = the <section> whose text contains about.pending
const handle = await p.evaluateHandle(() => {
  const secs = [...document.querySelectorAll("section")];
  return secs.find(s => s.textContent.includes("المتبقي في الخطة")) || null;
});
const el = handle.asElement();
if (el) {
  await el.evaluate(n => n.scrollIntoView({ block: "center" }));
  await new Promise(r => setTimeout(r, 600));
  await el.screenshot({ path: "/downloads/noor-about-roadmap.png" });
  console.log("about shot ok");
} else { console.log("ROADMAP SECTION NOT FOUND"); }
console.log("about comingSoon count:", await p.evaluate(() => (document.body.innerText.match(/قيد الإعداد/g) || []).length));

await p.goto("http://localhost:3100/ar/prayer-times", { waitUntil: "networkidle2" });
await new Promise(r => setTimeout(r, 800));
await p.screenshot({ path: "/downloads/noor-prayer-times-hero.png" });
console.log("prayer shot ok");

await p.goto("http://localhost:3100/ar/design-system", { waitUntil: "networkidle2" });
console.log("design-system comingSoon count:", await p.evaluate(() => (document.body.innerText.match(/قيد الإعداد/g) || []).length));
await b.close();
