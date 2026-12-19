// Faz 1.3 — erişilebilirlik ağacı anlık görüntüsü (Playwright locator.ariaSnapshot()).
// Ekran okuyucunun göreceği roller, adlar ve durumlar (YAML) kayıtlı temel dosyalarla karşılaştırılır.
// Amaç: bir değişiklik farkında olmadan bir başlığı, düğme adını, tablo başlığını veya canlı bölgeyi silerse yakalamak.
// Gerçek ekran okuyucu testinin yerini TUTMAZ (elle yapılacak ekran okuyucu kontrolü ayrıdır).
//
// Temel dosyalar: tests/a11y-baseline/<rota>.<genişlik>.<motor>.yml
// Kullanım:
//   BASE_URL=http://localhost:3100 node tests/a11y-snapshot.cjs [çıktı.json]           → karşılaştır
//   UPDATE=1 BASE_URL=http://localhost:3100 node tests/a11y-snapshot.cjs                → temelleri yeniden yaz (bilinçli değişiklikten sonra)
// Chromium dışındaki bir motorun kendi temeli yoksa Chromium temeliyle karşılaştırılır; farklar UYARI olarak yazılır
// (motorlar bazı rolleri farklı adlandırır) ve test başarısız sayılmaz. O motor için UPDATE=1 ile kendi temeli oluşturulabilir.
const { engine, engineName } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");

const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const UPDATE = process.env.UPDATE === "1";
const DIR = path.join(__dirname, "a11y-baseline");
const ROUTES = ["/ogrenci", "/ogrenci/plan", "/kayit/ogrenci", "/davet?kod=K7QM-4XPT-29", "/koc", "/veli"];
const WIDTHS = [390, 1440];
const slug = (r) => (r.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "") || "ana-sayfa");

// Satır bazında basit fark: yalnızca bir tarafta olan satırlar (sıra korunarak).
function diff(a, b) {
  const A = a.split("\n"), Bl = b.split("\n");
  const count = (arr) => arr.reduce((m, l) => m.set(l, (m.get(l) || 0) + 1), new Map());
  const ca = count(A), cb = count(Bl);
  const only = (arr, mine, other) => {
    const used = new Map();
    return arr.filter((l) => {
      const u = (used.get(l) || 0) + 1;
      used.set(l, u);
      return u > (other.get(l) || 0) && mine.get(l) >= u;
    });
  };
  return { removed: only(A, ca, cb), added: only(Bl, cb, ca) };
}

(async () => {
  if (UPDATE) fs.mkdirSync(DIR, { recursive: true });
  const browser = await engine.launch();
  const fails = [];
  const warns = [];
  const rows = [];
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 800 ? 844 : 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    for (const r of ROUTES) {
      await page.goto(B + r, { waitUntil: "load", timeout: 60000 });
      await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(300);
      // Statik dışa aktarmada (önizleme) bağlantı adresleri sonda "/" taşır (/ogrenci/plan/). Roller, adlar ve durumlar
      // aynıdır; yalnızca adres biçimi farklıdır. Karşılaştırma iki yayın biçiminde de aynı temelle yapılabilsin diye
      // `/url:` satırlarında yol sonundaki "/" atılır (kök "/" korunur).
      const snap =
        (await page.locator("body").ariaSnapshot())
          .trim()
          .replace(/^(\s*- \/url: )(\S+)$/gm, (_, pre, url) => pre + url.replace(/^(\/[^?#]*[^/?#])\/(?=$|[?#])/, "$1")) + "\n";
      const own = path.join(DIR, `${slug(r)}.${w}.${engineName}.yml`);
      const ref = path.join(DIR, `${slug(r)}.${w}.chromium.yml`);
      const row = { route: r, width: w, lines: snap.split("\n").length - 1 };
      if (UPDATE) {
        fs.writeFileSync(own, snap);
        row.status = "temel yazıldı";
      } else if (fs.existsSync(own) || engineName === "chromium") {
        if (!fs.existsSync(own)) {
          fails.push(`${r} @${w}: temel dosya yok (${path.basename(own)}) — UPDATE=1 ile oluşturun`);
          row.status = "temel yok";
        } else {
          const d = diff(fs.readFileSync(own, "utf8"), snap);
          row.status = d.removed.length || d.added.length ? "FARKLI" : "aynı";
          row.diff = d;
          if (row.status === "FARKLI") fails.push(`${r} @${w}: ${d.removed.length} satır kayboldu, ${d.added.length} satır eklendi`);
        }
      } else if (fs.existsSync(ref)) {
        const d = diff(fs.readFileSync(ref, "utf8"), snap);
        row.status = d.removed.length || d.added.length ? "Chromium'dan farklı (uyarı)" : "Chromium ile aynı";
        row.diff = d;
        if (d.removed.length || d.added.length) warns.push(`${r} @${w}: Chromium temeline göre ${d.removed.length} satır eksik, ${d.added.length} satır fazla`);
      } else {
        fails.push(`${r} @${w}: hiç temel dosya yok`);
        row.status = "temel yok";
      }
      rows.push(row);
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`motor: ${engineName}${UPDATE ? " · GÜNCELLEME KİPİ" : ""}`);
  for (const r of rows) {
    console.log(`${r.route.padEnd(26)} @${String(r.width).padEnd(5)} ${String(r.lines).padStart(4)} satır · ${r.status}`);
    if (r.diff && (r.diff.removed.length || r.diff.added.length)) {
      r.diff.removed.slice(0, 6).forEach((l) => console.log("      - " + l.trim().slice(0, 110)));
      r.diff.added.slice(0, 6).forEach((l) => console.log("      + " + l.trim().slice(0, 110)));
    }
  }
  warns.forEach((w) => console.log("  ⚠ " + w));
  if (out) fs.writeFileSync(out, JSON.stringify({ engine: engineName, update: UPDATE, rows, fails, warns }, null, 1));
  if (fails.length) {
    fails.forEach((f) => console.log("  ✗ " + f));
    console.log("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  console.log(UPDATE ? "SONUÇ: TEMELLER YAZILDI" : "SONUÇ: GEÇTİ");
})();
