// Faz 1.3 — Türkçe yüzde yazımı: "%93" doğru, "93%" yanlış.
// Tüm adresler × 2 genişlik × 2 tema: sayfanın ilk işlenmiş metni (ekran okuyucuya özel metin dahil) ve
// aria-label / aria-valuetext / title / alt / placeholder öznitelikleri taranır. Tek bir "93%" bulgusu testi düşürür.
// Ek olarak Intl.NumberFormat("tr-TR", percent) çıktısının bu tarayıcıda "%93" olduğu doğrulanır.
// Kullanım: BASE_URL=http://localhost:3100 node tests/percent.cjs [çıktı.json]   (BROWSER=webkit|firefox ile başka motor)
const { engine, engineName } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");

const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const src = fs.readFileSync(path.join(__dirname, "crawl.cjs"), "utf8");
const ROUTES = eval(src.match(/const ROUTES = (\[[\s\S]*?\]);/)[1]);
const WIDTHS = [390, 1440];
const THEMES = (process.env.THEMES || "light,dark").split(",");

(async () => {
  const browser = await engine.launch();
  const wrong = [];
  let right = 0;
  let intl = null;
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, colorScheme: theme });
      await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme);
      const page = await ctx.newPage();
      for (const r of ROUTES) {
        await page.goto(B + r, { waitUntil: "load", timeout: 60000 });
        await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
        const res = await page.evaluate(() => {
          const bad = [];
          let good = 0;
          const WRONG = /\d+(?:[.,]\d+)?\s?%/g;
          const RIGHT = /%\s?\d+/g;
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          const els = new Set();
          while (walker.nextNode()) {
            const p = walker.currentNode.parentElement;
            if (p && !["SCRIPT", "STYLE", "NOSCRIPT"].includes(p.tagName)) els.add(p);
          }
          for (const el of els) {
            // Yalnızca bu elemanın kendi metin düğümleri (iç içe elemanlar ayrıca sayılır) + bitişik "93" "%" bölünmesine karşı tam metin
            const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join("");
            const full = el.textContent.replace(/\s+/g, " ").trim();
            const t = full.length <= 200 ? full : own;
            for (const m of t.matchAll(WRONG)) bad.push({ where: "metin", text: t.slice(Math.max(0, m.index - 30), m.index + 30) });
            good += (t.match(RIGHT) || []).length;
          }
          for (const el of document.querySelectorAll("[aria-label],[aria-valuetext],[title],[alt],[placeholder]")) {
            for (const a of ["aria-label", "aria-valuetext", "title", "alt", "placeholder"]) {
              const v = el.getAttribute(a);
              if (!v) continue;
              for (const m of v.matchAll(WRONG)) bad.push({ where: a, text: v.slice(Math.max(0, m.index - 30), m.index + 30) });
            }
          }
          const intl = new Intl.NumberFormat("tr-TR", { style: "percent", maximumFractionDigits: 0 }).format(0.93);
          const seen = new Set();
          return { bad: bad.filter((b) => (seen.has(b.where + b.text) ? false : seen.add(b.where + b.text))), good, intl };
        });
        intl = res.intl;
        right += res.good;
        for (const b of res.bad) wrong.push({ theme, width, route: r, ...b });
      }
      await ctx.close();
    }
  }
  await browser.close();
  const intlOk = intl === "%93";
  console.log(`motor: ${engineName}`);
  console.log(`${ROUTES.length} adres × ${WIDTHS.length} genişlik × ${THEMES.length} tema tarandı`);
  console.log(`"%N" biçimi (doğru): ${right} kayıt · "N%" biçimi (yanlış): ${wrong.length} kayıt`);
  console.log(`Intl tr-TR yüzde çıktısı: ${JSON.stringify(intl)} ${intlOk ? "✓" : "✗ beklenen \"%93\""}`);
  if (out) fs.writeFileSync(out, JSON.stringify({ engine: engineName, right, wrong, intl }, null, 1));
  if (wrong.length || !intlOk) {
    const by = {};
    for (const w of wrong) (by[w.route] ||= new Set()).add(`[${w.where}] …${w.text}…`);
    for (const [r, s] of Object.entries(by)) {
      console.log("  ✗ " + r);
      [...s].slice(0, 5).forEach((t) => console.log("      " + t));
    }
    console.log("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  console.log("SONUÇ: GEÇTİ");
})();
