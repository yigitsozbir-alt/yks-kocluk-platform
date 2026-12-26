// Faz 1.3 — çapraz tarayıcı test çalıştırıcısı (Windows, macOS ve Linux'ta aynı komut).
//
// Önce üretim derlemesini başlatın (ayrı bir terminalde):  npm run build  →  npm run start:test   (http://localhost:3100)
// Sonra:  npm run test:capraz                       → chromium, webkit, firefox
//         npm run test:chromium                     → yalnızca chromium
//         node tests/run-all.mjs --motor webkit --yalniz crawl,flows
// Seçenekler:
//   --motor <liste>    chromium,webkit,firefox (varsayılan üçü)
//   --yalniz <liste>   yalnızca bu testler (adlar aşağıdaki TESTS listesinde)
//   --atla <liste>     bu testleri atla
//   --adres <url>      sunucu adresi (varsayılan BASE_URL veya http://localhost:3100)
//   --statik           hedef statik önizleme çıktısıdır (npm run onizleme:sun → http://localhost:3400); testlere STATIK=1
//                      geçirir: preview testi yanıt başlıklarını ve 404 durumunu da denetler. Adres verilmezse 3400 kullanılır.
//   --cikti <klasör>   günlük klasörü (varsayılan test-sonuclari/<tarih-saat>)
// Her motor için her testin çıktısı ayrı günlük dosyasına yazılır; sonunda OZET.md ve ozet.json oluşturulur.
// Çıkış kodu: herhangi bir test başarısızsa 1.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const list = (v) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : null);

const STATIK = args.includes("--statik") || process.env.STATIK === "1";
const BASE = opt("--adres", process.env.BASE_URL || (STATIK ? "http://localhost:3400" : "http://localhost:3100"));
const ENGINES = list(opt("--motor", "chromium,webkit,firefox"));
const ONLY = list(opt("--yalniz", ""));
const SKIP = list(opt("--atla", "")) || [];
const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
const OUT = path.resolve(opt("--cikti", path.join(root, "test-sonuclari", stamp)));

// once: motordan bağımsız (yalnızca ilk motorda koşar). chromiumOnly: CDP gerektirir.
const TESTS = [
  { name: "tokens", file: "tokens.mjs", once: true },
  { name: "contrast", file: "contrast.mjs", once: true },
  { name: "birim", file: "birim-kos.mjs", once: true },
  { name: "crawl-light", file: "crawl.cjs", args: (d) => [path.join(d, "crawl-light.json")], env: { THEMES: "light" } },
  { name: "crawl-dark", file: "crawl.cjs", args: (d) => [path.join(d, "crawl-dark.json")], env: { THEMES: "dark" } },
  { name: "spill", file: "spill.cjs" },
  { name: "flows", file: "flows.cjs" },
  { name: "flows-1.1", file: "flows-1.1.cjs" },
  { name: "dialogs", file: "dialogs.cjs" },
  { name: "modal", file: "modal.cjs", args: (d) => [path.join(d, "modal.json")] },
  { name: "focus-390", file: "focus.cjs", args: () => ["390", "/", "/fiyatlandirma", "/ogrenci", "/ogrenci/plan", "/koc", "/koc/davetler", "/koc/ogrenciler/elif", "/kurum", "/kurum/davetler", "/kurum/koclar", "/kurum/raporlar", "/kurum/uyeler", "/kurum/ogrenciler", "/kurum/iliskiler", "/veli", "/veli/onaylar", "/veli/faturalama", "/tasarim/renkler", "/aydinlatma", "/kullanim-kosullari", "/ogrenci/gizlilik", "/koc/hesap", "/kurum/hesap", "/kurum/saklama"] },
  { name: "focus-1440", file: "focus.cjs", args: () => ["1440", "/", "/fiyatlandirma", "/ogrenci/plan", "/koc", "/koc/ogrenciler/elif", "/kurum/davetler", "/kurum/koclar", "/kurum/raporlar", "/kurum/uyeler", "/veli", "/veli/faturalama", "/koc/hesap", "/kurum/saklama"] },
  { name: "targets", file: "targets.cjs", args: () => ["/", "/fiyatlandirma", "/tasarim", "/tasarim/renkler", "/giris", "/kayit", "/kayit/ogrenci", "/kayit/koc", "/kayit/kurum", "/kayit/veli", "/dogrulama?sonraki=/baslangic", "/davet", "/ogrenci", "/ogrenci/hesap", "/ogrenci/koclarim", "/koc/davetler", "/koc/ogrenciler/elif", "/koc/ogrenciler/mert", "/koc/ogrenciler/sude", "/kurum", "/veli", "/aydinlatma", "/kullanim-kosullari", "/ogrenci/gizlilik", "/koc/hesap", "/kurum/hesap", "/kurum/saklama", "/veli/hesap"] },
  { name: "hydration", file: "hydration.cjs", args: (d) => [path.join(d, "hydration.json")] },
  { name: "open-decisions", file: "open-decisions.cjs", args: (d) => [path.join(d, "open-decisions.json")] },
  { name: "percent", file: "percent.cjs", args: (d) => [path.join(d, "percent.json")] },
  { name: "tracks", file: "tracks.cjs", args: (d) => [path.join(d, "tracks.json")] },
  { name: "a11y-snapshot", file: "a11y-snapshot.cjs", args: (d) => [path.join(d, "a11y-snapshot.json")] },
  { name: "preview", file: "preview.cjs", args: (d) => [path.join(d, "preview.json")] },
  { name: "typed", file: "typed.cjs", args: (d) => [path.join(d, "typed.json")] },
  { name: "privacy", file: "privacy.cjs", args: (d) => [path.join(d, "privacy.json")] },
  { name: "yetki", file: "yetki.cjs", args: (d) => [path.join(d, "yetki.json")] },
  { name: "landing", file: "landing.cjs", args: (d) => [path.join(d, "landing.json")] },
  { name: "odev-birim", file: "odev-birim.mjs", args: (d) => [path.join(d, "odev-birim.json")], once: true },
  { name: "kayit-koruma", file: "kayit-koruma.mjs", args: (d) => [path.join(d, "kayit-koruma.json")], once: true },
  { name: "odev", file: "odev.cjs", args: (d) => [path.join(d, "odev.json")] },
  { name: "odev-kabul", file: "odev-kabul.cjs", args: (d) => [path.join(d, "odev-kabul.json")] },
  { name: "plan-mobil", file: "plan-mobil.cjs", args: (d) => [path.join(d, "plan-mobil.json")] },
  { name: "pencere-mobil", file: "pencere-mobil.cjs", args: (d) => [path.join(d, "pencere-mobil.json")] },
  { name: "plan-deneme", file: "plan-deneme.cjs", args: (d) => [path.join(d, "plan-deneme.json")] },
  { name: "kocluk", file: "kocluk.cjs", args: (d) => [path.join(d, "kocluk.json")] },
  { name: "bildirim", file: "bildirim.cjs", args: (d) => [path.join(d, "bildirim.json")] },
  { name: "network", file: "network.cjs", args: (d) => [path.join(d, "network.json")], chromiumOnly: true },
  { name: "inp", file: "inp.cjs", args: (d) => [path.join(d, "inp.json")], chromiumOnly: true },
];

function run(file, argv, env, logFile) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const log = fs.createWriteStream(logFile);
    const child = spawn(process.execPath, [path.join(here, file), ...argv], { cwd: root, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    let tail = "";
    child.stdout.on("data", (c) => (tail = (tail + c).slice(-4000)));
    child.on("close", (code) => {
      log.end();
      const verdict = (tail.match(/SONUÇ: [^\n]+/g) || []).pop() || "";
      resolve({ code, seconds: Math.round((Date.now() - t0) / 1000), verdict });
    });
  });
}

async function engineAvailable(name) {
  try {
    const pw = createRequire(import.meta.url)("playwright"); // CommonJS çözümlemesi (NODE_PATH dahil)
    const b = await pw[name].launch();
    const v = b.version();
    await b.close();
    return { ok: true, version: v };
  } catch (e) {
    return { ok: false, why: e.message.split("\n").find((l) => l.trim()) || String(e) };
  }
}

const main = async () => {
  try {
    const r = await fetch(BASE + "/", { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error("durum " + r.status);
  } catch (e) {
    console.error(`Sunucuya ulaşılamadı: ${BASE} (${e.message}).\nÖnce ayrı bir terminalde: npm run build  ve  npm run start:test`);
    process.exit(2);
  }
  fs.mkdirSync(OUT, { recursive: true });
  const results = [];
  let first = true;
  for (const eng of ENGINES) {
    const avail = await engineAvailable(eng);
    if (!avail.ok) {
      console.log(`\n■ ${eng}: başlatılamadı — ${avail.why}\n  Kurulum: npx playwright install ${eng}`);
      results.push({ engine: eng, test: "(motor)", status: "KURULU DEĞİL", seconds: 0, detail: avail.why });
      continue;
    }
    console.log(`\n■ ${eng} ${avail.version}`);
    const dir = path.join(OUT, eng);
    fs.mkdirSync(dir, { recursive: true });
    for (const t of TESTS) {
      if (ONLY && !ONLY.includes(t.name)) continue;
      if (SKIP.includes(t.name)) continue;
      if (t.once && !first) continue;
      if (t.chromiumOnly && eng !== "chromium") {
        results.push({ engine: eng, test: t.name, status: "ATLANDI (yalnızca Chromium)", seconds: 0 });
        continue;
      }
      process.stdout.write(`  ${t.name.padEnd(16)} … `);
      const res = await run(t.file, t.args ? t.args(dir) : [], { BROWSER: eng, BASE_URL: BASE, ...(STATIK ? { STATIK: "1" } : {}), ...(t.env || {}) }, path.join(dir, `${t.name}.log`));
      const status = res.code === 0 ? (/ATLANDI/.test(res.verdict) ? "ATLANDI" : "GEÇTİ") : "BAŞARISIZ";
      console.log(`${status} (${res.seconds} s)`);
      results.push({ engine: eng, test: t.name, status, seconds: res.seconds, code: res.code, log: path.relative(OUT, path.join(dir, `${t.name}.log`)) });
    }
    first = false;
  }
  const failed = results.filter((r) => r.status === "BAŞARISIZ" || r.status === "KURULU DEĞİL");
  const md = [
    `# Çapraz tarayıcı test özeti`,
    ``,
    `- Tarih: ${new Date().toISOString()}`,
    `- Sunucu: ${BASE}${STATIK ? " (statik önizleme çıktısı)" : ""}`,
    `- İşletim sistemi: ${process.platform} ${process.arch} · Node ${process.version}`,
    `- Sonuç: ${failed.length ? `**${failed.length} başarısız / kurulu değil**` : "**tümü geçti veya bilinçli atlandı**"}`,
    ``,
    `| Motor | Test | Durum | Süre (s) | Günlük |`,
    `|---|---|---|---:|---|`,
    ...results.map((r) => `| ${r.engine} | ${r.test} | ${r.status} | ${r.seconds} | ${r.log || r.detail || ""} |`),
    ``,
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "OZET.md"), md);
  fs.writeFileSync(path.join(OUT, "ozet.json"), JSON.stringify({ base: BASE, statik: STATIK, platform: process.platform, node: process.version, results }, null, 1));
  console.log(`\nÖzet: ${path.join(OUT, "OZET.md")}`);
  process.exit(failed.length ? 1 : 0);
};
main();
