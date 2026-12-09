import puppeteer from "puppeteer-core";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const out = {};

const probe = async (url) => {
  await page.goto(url, { waitUntil: "networkidle0", timeout: 60000 });
  return page.evaluate(() => {
    const sections = Array.from(document.querySelectorAll("section"));
    const body = sections[sections.length - 1];
    const paras = Array.from(body?.querySelectorAll("p") ?? []);
    const text = paras.map((p) => p.textContent ?? "").join(" ").trim();
    const select = document.querySelector('select[name="source"]');
    return {
      title: document.querySelector("h1")?.textContent ?? null,
      sourceName: select ? select.options[select.selectedIndex]?.text : null,
      paragraphs: paras.length,
      chars: text.length,
      sample: text.slice(0, 110),
      ayah: document.querySelector("section .quran-text")?.textContent?.slice(0, 60) ?? null,
    };
  });
};

out.muyassar = await probe(`${base}/ar/tafsir?surah=2&ayah=255`);
await page.screenshot({ path: "/downloads/noor-tafsir.png", fullPage: false });
out.ibnkathir = await probe(`${base}/ar/tafsir?surah=2&ayah=255&source=14`);
out.english = await probe(`${base}/en/tafsir?surah=2&ayah=255`);
out.missing = await probe(`${base}/ar/tafsir?surah=114&ayah=6&source=169`);

await browser.close();
console.log(JSON.stringify({ ...out, errors: errors.slice(0, 4) }, null, 2));
