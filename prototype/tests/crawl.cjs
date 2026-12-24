// Tüm rotalar × genişlikler (320/390/768/1024/1440) × temalar: durum kodu, yatay taşma, konsol hataları, axe (WCAG 2.2 AA), iç bağlantılar.
// Kullanım: node crawl.cjs <çıktı.json> [ekran-görüntüsü-klasörü]   (THEMES=light veya THEMES=dark ile tek tema; iki tema ayrı süreçlerde koşturulabilir)
const { engine } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const fs = require("fs");
const path = require("path");
const AXE = path.join(__dirname, "..", "node_modules", "axe-core", "axe.min.js");
const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const shotDir = process.argv[3];

const ROUTES = [
  "/", "/fiyatlandirma", "/aydinlatma", "/kullanim-kosullari", "/tasarim", "/tasarim/renkler", "/tasarim/renkler/ornek", "/giris", "/kayit", "/kayit/ogrenci", "/kayit/koc", "/kayit/kurum", "/kayit/veli",
  "/dogrulama?sonraki=/baslangic", "/iki-asamali?rol=koc", "/davet", "/davet?kod=K7QM-4XPT-29", "/baslangic",
  "/ogrenci", "/ogrenci/plan", "/ogrenci/denemeler", "/ogrenci/mesajlar", "/ogrenci/mesajlar/th-elif", "/ogrenci/mesajlar/th-elif-mine",
  "/ogrenci/daha-fazla", "/ogrenci/akademik-profil", "/ogrenci/koclarim", "/ogrenci/gizlilik", "/ogrenci/veliler", "/ogrenci/koc-notlari", "/ogrenci/hesap", "/ogrenci/asistan",
  "/koc", "/koc/ogrenciler/elif", "/koc/ogrenciler/mert", "/koc/ogrenciler/ornek-005", "/koc/ogrenciler/sude", "/koc/mesajlar", "/koc/mesajlar/th-elif", "/koc/sablonlar", "/koc/davetler", "/koc/daha-fazla", "/koc/hesap", "/koc/asistan",
  "/kurum", "/kurum/uyeler", "/kurum/ogrenciler", "/kurum/koclar", "/kurum/davetler", "/kurum/raporlar", "/kurum/iliskiler", "/kurum/sablonlar", "/kurum/faturalama", "/kurum/denetim", "/kurum/saklama", "/kurum/ayarlar", "/kurum/hesap", "/kurum/daha-fazla",
  "/veli", "/veli/onaylar", "/veli/faturalama", "/veli/hesap",
  "/olmayan-sayfa",
];
const WIDTHS = [320, 390, 768, 1024, 1440];
// ONLY=/kurum/koclar,/veli ile yalnızca bu rotalar (bir düzeltmeden sonra yeniden denetim için)
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const AXE_WIDTHS = [390, 1440];
const THEMES = (process.env.THEMES || "light,dark").split(","); // ör. THEMES=dark ile tek tema

(async () => {
  const browser = await engine.launch();
  const report = { pages: [], links: {}, axe: {} };
  const hrefs = new Set();
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, colorScheme: theme, deviceScaleFactor: 1 });
      await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme);
      for (const r of ONLY || ROUTES) {
        const page = await ctx.newPage();
        const errors = [];
        page.on("console", (m) => { if (m.type() === "error" && !(r === "/olmayan-sayfa" && m.text().includes("404"))) errors.push(m.text().slice(0, 160)); });
        page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
        // Palet karşılaştırması 6 çerçeve yükler; ağ sessizliğini en çok 8 sn bekle.
        const res = await page.goto(B + r, { waitUntil: "load" });
        await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(250);
        const m = await page.evaluate(() => {
          const ow = document.documentElement.scrollWidth - window.innerWidth;
          const links = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("/"));
          const h1 = document.querySelectorAll("h1").length;
          const dark = document.documentElement.classList.contains("dark");
          // Görünür, 24px'ten küçük dokunma hedefleri (WCAG 2.5.8 asgari)
          const small = [...document.querySelectorAll("a, button, [role=button], input, select, [role=switch], [role=checkbox], [role=radio], [role=tab]")]
            .filter((el) => { const b = el.getBoundingClientRect(); const st = getComputedStyle(el); return b.width > 0 && b.height > 0 && st.visibility !== "hidden" && (b.width < 24 || b.height < 24) && !el.closest("p, li > span, .sr-only, [aria-hidden=true]") && el.tagName !== "INPUT" && el.tagName !== "SELECT"; })
            .map((el) => `${el.tagName.toLowerCase()}:${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
          return { ow, links, h1, dark, small: small.slice(0, 8) };
        });
        m.links.forEach((h) => hrefs.add(h.split("#")[0] || "/"));
        let axe = null;
        if (AXE_WIDTHS.includes(width)) {
          await page.addScriptTag({ path: AXE });
          axe = await page.evaluate(async () => {
            const r = await window.axe.run(document, { iframes: false, runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
            return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes.slice(0, 2).map((x) => x.target.join(" ") + " | " + (x.failureSummary || "").split("\n").slice(1, 2).join("").slice(0, 140)) }));
          });
        }
        if (shotDir) {
          const name = `${theme}-${width}${r.replace(/[\/?=#&@.]+/g, "_")}`;
          await page.screenshot({ path: path.join(shotDir, name + ".png"), fullPage: false });
        }
        report.pages.push({ r, width, theme, status: res && res.status(), overflow: m.ow, h1: m.h1, darkClass: m.dark, errors, small: m.small, axe });
        await page.close();
      }
      await ctx.close();
      console.log(`bitti: ${theme} ${width}`);
    }
  }
  // İç bağlantılar
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  for (const h of [...hrefs].sort()) {
    const res = await p.request.get(B + h);
    report.links[h] = res.status();
  }
  await browser.close();
  fs.writeFileSync(out, JSON.stringify(report, null, 1));
  // Özet
  const P = report.pages;
  const bad = P.filter((x) => (x.status !== 200 && x.r !== "/olmayan-sayfa") || x.overflow > 0 || x.errors.length);
  console.log(`sayfa görünümü: ${P.length}; sorunlu: ${bad.length}`);
  bad.slice(0, 30).forEach((x) => console.log("  ", x.theme, x.width, x.r, "status", x.status, "overflow", x.overflow, x.errors.slice(0, 2).join(" ; ")));
  const h1bad = P.filter((x) => x.h1 !== 1);
  console.log(`h1 sayısı 1 olmayan: ${h1bad.length}`);
  h1bad.slice(0, 10).forEach((x) => console.log("  ", x.theme, x.width, x.r, "h1=", x.h1));
  const themeBad = P.filter((x) => x.darkClass !== (x.theme === "dark"));
  console.log(`tema uyuşmazlığı: ${themeBad.length}`);
  const agg = {};
  P.filter((x) => x.axe).forEach((x) => x.axe.forEach((v) => { agg[v.id] ??= { impact: v.impact, views: 0, nodes: 0, where: new Set(), sample: v.sample }; agg[v.id].views++; agg[v.id].nodes += v.n; agg[v.id].where.add(`${x.theme}-${x.width} ${x.r}`); }));
  console.log(`axe ihlal türleri: ${Object.keys(agg).length}`);
  for (const [id, a] of Object.entries(agg)) console.log("  ", id, a.impact, "görünüm", a.views, "düğüm", a.nodes, "örn:", [...a.where].slice(0, 4).join(", "), "\n      ", a.sample.join("\n       "));
  const brokenLinks = Object.entries(report.links).filter(([, s]) => s !== 200);
  console.log(`iç bağlantı: ${Object.keys(report.links).length}; kırık: ${brokenLinks.length}`, brokenLinks);
  const smalls = {};
  P.filter((x) => x.width === 390).forEach((x) => x.small.forEach((s) => (smalls[s] ??= new Set()).add(x.r)));
  console.log(`390'da 24px altı hedef türleri: ${Object.keys(smalls).length}`);
  Object.entries(smalls).slice(0, 20).forEach(([s, w]) => console.log("  ", s, "→", [...w].slice(0, 3).join(", ")));
  // Çıkış kodu: sorunlu görünüm, h1 ya da tema uyuşmazlığı, axe ihlali veya kırık bağlantı varsa 1
  // (run-all.mjs durumu çıkış kodundan okur). 24 px altı hedef türleri bilgi amaçlıdır; onları targets.cjs denetler.
  const failed = bad.length + h1bad.length + themeBad.length + Object.keys(agg).length + brokenLinks.length > 0;
  console.log(`SONUÇ: ${failed ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = failed ? 1 : 0;
})();
