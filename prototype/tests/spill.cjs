// Metin, kenarlıklı en yakın kapsayıcısının (kart, kutu, düğme) dışına taşıyor mu?
// Belge düzeyinde yatay taşma olmasa da kart içinden dışarı sızan metni yakalar.
// Kullanım: node tests/spill.cjs [genişlik ...]   (varsayılan: 320 390 768 1024 1280 1440)
const { engine } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const fs = require("fs");
const path = require("path");
const B = process.env.BASE_URL || "http://localhost:3000";
const src = fs.readFileSync(path.join(__dirname, "crawl.cjs"), "utf8");
const ROUTES = eval(src.match(/const ROUTES = (\[[\s\S]*?\]);/)[1]);
const WIDTHS = process.argv.slice(2).map(Number).filter(Boolean);
if (!WIDTHS.length) WIDTHS.push(320, 390, 768, 1024, 1280, 1440);

(async () => {
  const browser = await engine.launch();
  let problems = 0;
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } });
    for (const r of ROUTES) {
      const page = await ctx.newPage();
      // Palet karşılaştırması 6 çerçeve yükler; ağ sessizliğini en çok 8 sn bekle (crawl.cjs ile aynı).
      await page.goto(B + r, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(200);
      const found = await page.evaluate(() => {
        const res = new Set();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
          if (!n.textContent.trim()) continue;
          const el = n.parentElement;
          if (!el || el.closest(".sr-only, [aria-hidden=true], script, style")) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          const rects = [...range.getClientRects()].filter((x) => x.width > 0);
          if (!rects.length) continue;
          const right = Math.max(...rects.map((x) => x.right));
          const left = Math.min(...rects.map((x) => x.left));
          let a = el;
          while (a && a !== document.body) {
            const s = getComputedStyle(a);
            if (parseFloat(s.borderRightWidth) > 0 && parseFloat(s.borderLeftWidth) > 0) break;
            if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { a = null; break; }
            a = a.parentElement;
          }
          if (!a || a === document.body) continue;
          const box = a.getBoundingClientRect();
          const over = Math.max(right - box.right, box.left - left);
          if (over > 1) res.add(`"${n.textContent.trim().slice(0, 40)}" ${Math.round(over)} px`);
        }
        return [...res].slice(0, 5);
      });
      if (found.length) {
        problems++;
        console.log(`${width} ${r}`);
        found.forEach((f) => console.log("   ", f));
      }
      await page.close();
    }
    await ctx.close();
    console.log(`bitti: ${width}`);
  }
  await browser.close();
  console.log(`sorunlu görünüm: ${problems}`);
  process.exit(problems ? 1 : 0);
})();
