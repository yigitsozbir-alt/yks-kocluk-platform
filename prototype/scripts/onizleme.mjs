#!/usr/bin/env node
// Önizleme çıktısını üretir: prototipin sunucusuz (düz dosya) hâli + yayın öncesi denetimler.
// Bu betik YAYIN YAPMAZ; yalnızca `onizleme-cikti/` klasörünü hazırlar.
// Son adımda ana sayfadaki gerçek panel ekran görüntülerini bu derlemeden yeniden çeker (scripts/ekran-goruntuleri.mjs;
// Playwright + Chromium gerekir, testlerdeki gibi).
//
// Kullanım:  npm run onizleme
// Sonra:     npm run onizleme:sun   → http://localhost:3400 (yerelde bakmak ve test etmek için)
//
// Normal derleme (.next) korunur: derleme sırasında `.next-normal` adıyla kenara alınır, sonunda geri konur.
// Çalışan bir `npm start` varsa önce durdurun.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "onizleme-cikti");
const NEXT = path.join(root, ".next");
const KEEP = path.join(root, ".next-normal");
const rm = (p) => fs.rmSync(p, { recursive: true, force: true });

// Bütün yanıtlara eklenecek başlıklar (Netlify `_headers` biçimi).
// X-Robots-Tag: sayfalardaki `noindex` etiketine ek olarak arama motorlarına kapalı tutar.
// Content-Security-Policy-Report-Only: site yalnızca kendi dosyalarını yükler. Raporlama kipinde hiçbir şeyi engellemez;
//   aykırılık tarayıcı konsoluna yazılır. tests/preview.cjs hiç aykırılık olmadığını denetler. Satır içi betiğe izin
//   verilir, çünkü Next her sayfaya farklı satır içi betik yazar; sunucuya geçince yerini nonce alır.
//   frame-ancestors 'self': /tasarim/renkler örnek sayfayı çerçevede gösterir.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");
const HEADERS = `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy-Report-Only: ${CSP}
`;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// 1) Önceki koşu yarıda kaldıysa normal derlemeyi geri koy.
if (fs.existsSync(KEEP)) {
  rm(NEXT);
  fs.renameSync(KEEP, NEXT);
  console.log("Not: önceki koşudan kalan .next-normal geri konuldu.");
}

// 2) Normal derlemeyi kenara al, statik dışa aktarmayı çalıştır, sonra geri koy.
const hadNext = fs.existsSync(NEXT);
if (hadNext) fs.renameSync(NEXT, KEEP);
rm(OUT);
let status = 1;
try {
  const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
  const r = spawnSync(process.execPath, [nextBin, "build"], { cwd: root, stdio: "inherit", env: { ...process.env, ONIZLEME: "1" } });
  status = r.status ?? 1;
} finally {
  rm(NEXT); // dışa aktarmanın ara derlemesi
  if (hadNext) fs.renameSync(KEEP, NEXT);
}
if (status !== 0) {
  console.error("\nÖnizleme derlemesi BAŞARISIZ. Çıktı klasörü güvenilir değil; siliniyor.");
  rm(OUT);
  process.exit(1);
}

// 3) Barındırma başlıkları
fs.writeFileSync(path.join(OUT, "_headers"), HEADERS);

// 4) Denetimler: her sayfa arama motorlarına kapalı ve önizleme şeridini taşıyor mu?
//    Erken betikler (tema → ?palet= → ?tani=1) her sayfanın <head> bölümünde ve bu sırayla mı? (src/app/early-scripts.tsx)
//    Eksikse tema gövde oluşmadan uygulanmaz (koyu temada açık renk parlaması); sayı ya da sıra farklıysa betikler
//    React ağacına geri taşınmış olabilir: barındırmanın <head> içine eklediği yorumla React #418.
const files = walk(OUT);
const html = files.filter((f) => f.endsWith(".html"));
const problems = [];
const EARLY_SCRIPTS = [/localStorage\.getItem\('yks2-tema'\)/, /\.get\('palet'\)/, /\.get\('tani'\)/];
let earlyOk = 0;
for (const f of html) {
  const s = fs.readFileSync(f, "utf8");
  const rel = path.relative(OUT, f).split(path.sep).join("/");
  if (!/<meta name="robots" content="[^"]*noindex[^"]*"/.test(s)) problems.push(`${rel}: noindex etiketi yok`);
  if (!s.includes("data-preview-strip")) problems.push(`${rel}: önizleme şeridi yok`);
  const head = /<head[^>]*>([\s\S]*?)<\/head>/.exec(s);
  const inline = head ? [...head[1].matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter((m) => !/\ssrc=/.test(m[1])).map((m) => m[2]) : [];
  if (inline.length === EARLY_SCRIPTS.length && EARLY_SCRIPTS.every((re, i) => re.test(inline[i]))) earlyOk++;
  else problems.push(`${rel}: <head> içindeki erken betikler beklenen gibi değil (tema → palet → tanılama; bulunan satır içi betik: ${inline.length})`);
}
for (const must of ["index.html", "404.html", "_headers", "ogrenci/index.html", "koc/ogrenciler/elif/index.html"]) {
  if (!fs.existsSync(path.join(OUT, must))) problems.push(`${must}: beklenen dosya yok`);
}
const suspicious = files.filter((f) => /(^|[\\/])\.env|\.pem$|\.key$|\.map$/.test(f));
for (const f of suspicious) problems.push(`${path.relative(OUT, f)}: çıktıda bulunmaması gereken dosya`);

const bytes = files.reduce((a, f) => a + fs.statSync(f).size, 0);
console.log(`\nÖnizleme çıktısı: ${path.relative(root, OUT)}/`);
console.log(`  ${html.length} HTML sayfası, ${files.length} dosya, ${(bytes / 1e6).toFixed(1)} MB`);
console.log(`  noindex etiketi ve önizleme şeridi: ${html.length - new Set(problems.filter((p) => !/erken betikler/.test(p)).map((p) => p.split(":")[0])).size}/${html.length} sayfada tamam`);
console.log(`  <head> içindeki erken betikler (tema, palet, tanılama): ${earlyOk}/${html.length} sayfada tamam`);
if (problems.length) {
  problems.slice(0, 40).forEach((p) => console.error("  ✗ " + p));
  if (process.env.ONIZLEME_KORU === "1") {
    console.error("SONUÇ: BAŞARISIZ. Çıktı inceleme için bırakıldı (ONIZLEME_KORU=1); YAYINLANMAMALI.");
  } else {
    rm(OUT);
    console.error("SONUÇ: BAŞARISIZ. Denetimden geçmeyen çıktı silindi (incelemek için: ONIZLEME_KORU=1 npm run onizleme).");
  }
  process.exit(1);
}
// 5) Ana sayfadaki cihaz çerçeveleri: gerçek panel ekranları bu derlemeden yeniden çekilir (ürün sahibi kararı).
//    Görüntüler public/tanitim/ekran/ altına yazılır, çıktıdaki kopyaları da yenilenir; ekranlar.json bu derlemenin kimliğini taşır.
//    Playwright testlerdeki gibi bulunur (NODE_PATH); tanımlı değilse npm'in genel klasörü denenir.
let nodePath = process.env.NODE_PATH;
if (!nodePath) {
  const g = spawnSync("npm", ["root", "-g"], { encoding: "utf8", shell: process.platform === "win32" });
  nodePath = g.status === 0 ? g.stdout.trim() : "";
}
console.log("\nAna sayfa ekran görüntüleri (gerçek paneller, örnek veri):");
const shots = spawnSync(
  process.execPath,
  [path.join(root, "scripts", "ekran-goruntuleri.mjs"), "--kaynak", OUT, "--hedef", path.join(root, "public", "tanitim", "ekran"), "--kopya", path.join(OUT, "tanitim", "ekran")],
  { cwd: root, stdio: "inherit", env: { ...process.env, ...(nodePath ? { NODE_PATH: nodePath } : {}) } },
);
if (shots.status !== 0) {
  if (process.env.ONIZLEME_KORU === "1") {
    console.error("SONUÇ: BAŞARISIZ. Ekran görüntüleri yenilenemedi; çıktı inceleme için bırakıldı (ONIZLEME_KORU=1). YAYINLANMAMALI.");
  } else {
    rm(OUT);
    console.error("SONUÇ: BAŞARISIZ. Ekran görüntüleri yenilenemediği için çıktı silindi (ana sayfa eski görüntüleri gösterirdi).");
  }
  process.exit(1);
}
console.log("\nSONUÇ: HAZIR (yayın yapılmadı)");
console.log("\nYerelde bakmak için:  npm run onizleme:sun   → http://localhost:3400");
console.log("Yayın adımları:        yalnızca ürün sahibinin son onayıyla; bu betik yayın yapmaz");
