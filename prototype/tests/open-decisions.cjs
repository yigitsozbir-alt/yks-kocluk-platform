// Faz 1.3 — "Açık karar" rozetlerinin görünürlük kuralı (ürün sahibi kararı):
// rozetler yalnızca yönetim (/koc, /kurum) ve kurum içi test (/tasarim) ekranlarında görünür;
// öğrenci ve veli deneyiminde (panelleri, herkese açık sayfalar, kayıt/giriş/davet akışları) görünmez.
// Kullanım: BASE_URL=http://localhost:3100 node tests/open-decisions.cjs [çıktı.json]   (BROWSER=webkit|firefox ile başka motor)
const { engine, engineName } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");

const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const src = fs.readFileSync(path.join(__dirname, "crawl.cjs"), "utf8");
const ROUTES = eval(src.match(/const ROUTES = (\[[\s\S]*?\]);/)[1]);
const VISIBLE = ["/koc", "/kurum", "/tasarim"];
const allowed = (r) => {
  const p = r.split("?")[0];
  return VISIBLE.some((v) => p === v || p.startsWith(`${v}/`));
};
// Kuralın gerçekten çalıştığını göstermek için rozetin görünmesi gereken örnek rotalar
const MUST_SHOW = ["/kurum/ayarlar", "/kurum/faturalama", "/koc/hesap", "/tasarim"];

(async () => {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const rows = [];
  const fails = [];
  for (const r of ROUTES) {
    await page.goto(B + r, { waitUntil: "load", timeout: 60000 });
    await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
    const n = await page.evaluate(() => {
      const tagged = document.querySelectorAll("[data-open-decision]").length;
      // Etiketsiz (elle yazılmış) bir rozet kalmış mı? Görünür metinde "Açık karar ·" ara.
      const text = (document.body.innerText.match(/Açık karar ·/g) || []).length;
      return { tagged, text };
    });
    rows.push({ route: r, allowed: allowed(r), ...n });
    if (!allowed(r) && (n.tagged || n.text)) fails.push(`${r}: ${n.tagged} rozet (metin ${n.text}) — bu rotada görünmemeli`);
    if (MUST_SHOW.includes(r) && !n.tagged) fails.push(`${r}: rozet bekleniyordu, 0 bulundu`);
  }
  await browser.close();
  const shown = rows.filter((x) => x.tagged);
  console.log(`motor: ${engineName}`);
  console.log(`${rows.length} adres tarandı. Rozet görünen: ${shown.length} adres (${shown.map((x) => `${x.route}=${x.tagged}`).join(", ")})`);
  console.log(`Rozet görünmemesi gereken ${rows.filter((x) => !x.allowed).length} adreste toplam rozet: ${rows.filter((x) => !x.allowed).reduce((a, x) => a + x.tagged + x.text, 0)}`);
  if (out) fs.writeFileSync(out, JSON.stringify({ engine: engineName, rows, fails }, null, 1));
  if (fails.length) {
    fails.forEach((f) => console.log("  ✗ " + f));
    console.log("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  console.log("SONUÇ: GEÇTİ");
})();
