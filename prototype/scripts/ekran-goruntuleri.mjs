#!/usr/bin/env node
// Ana sayfadaki cihaz çerçeveleri için GERÇEK panel ekranlarını çeker (örnek veriyle, açık ve koyu tema).
// Ekranlar elle çizilmez: önizleme çıktısı (statik dışa aktarma) yerel bir sunucuda açılır ve Playwright ile fotoğraflanır.
//
// Kullanım:  npm run ekran                     (kaynak: onizleme-cikti/ → çıktı: public/tanitim/ekran/)
//            node scripts/ekran-goruntuleri.mjs --kaynak onizleme-cikti --hedef public/tanitim/ekran [--kopya onizleme-cikti/tanitim/ekran]
// `npm run onizleme` bu betiği her paket derlemesinde kendiliğinden çalıştırır (ürün sahibi kararı).
// Gerekenler: Playwright + Chromium (testlerle aynı: NODE_PATH="$(npm root -g)" ya da projeye kurulu playwright), sharp.
//
// Çekim kuralları:
//   - Telefon 390 × 844 (2×), dizüstü 1280 × 800 (1×); yalnızca görünen ekran (tam sayfa değil): alttaki sabit gezinme
//     çubuğu ve üst çubuk gerçekteki yerinde kalır.
//   - Sayfanın en üstündeki önizleme şeridi çekimde gizlenir (her sayfada aynı olan site uyarısıdır, panelin parçası değildir).
//     Ana sayfada her çerçevenin üstünde ayrıca "Örnek veri" etiketi durur.
//   - Hareketler kapalıdır (hareket azaltma tercihi); imleç gizlenir.
//   - Çıktı: AVIF (≤ 50 KB) + WebP (≤ 80 KB, eski Safari için yedek), iki genişlik; özet: ekranlar.json (derleme kimliği dahil).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const SRC = path.resolve(root, opt("--kaynak", "onizleme-cikti"));
const OUT = path.resolve(root, opt("--hedef", path.join("public", "tanitim", "ekran")));
const COPY = opt("--kopya", "") ? path.resolve(root, opt("--kopya", "")) : null;
const PORT = Number(opt("--port", process.env.EKRAN_PORT || "3472"));
const req = createRequire(import.meta.url);
const sharp = req("sharp");
let playwright;
try {
  playwright = req("playwright");
} catch {
  console.error('Playwright bulunamadı. Testlerdeki gibi çalıştırın:  NODE_PATH="$(npm root -g)" npm run ekran');
  process.exit(1);
}

const KB = 1024;
const BUDGET = { avif: 50 * KB, webp: 80 * KB };
const Q = { avif: { start: 56, min: 30 }, webp: { start: 80, min: 50 } };
const DEVICES = {
  telefon: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, widths: [390, 780] },
  dizustu: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, widths: [480, 960] },
};
// Ana sayfadaki kullanım: src/components/public/landing/shots.ts (adlar ve boyutlar orada da aynı olmalı).
const SHOTS = [
  { id: "bugun", route: "/ogrenci/", device: "telefon" },
  { id: "plan", route: "/ogrenci/plan/", device: "telefon" },
  { id: "denemeler", route: "/ogrenci/denemeler/", device: "telefon" },
  { id: "hedef", route: "/ogrenci/", device: "telefon", scrollTo: "Hedefim" },
  // Görev ayrıntısı: tamamlanmış ve sonucu girilmiş görev açılır (doğru, yanlış, boş alanları dolu).
  { id: "gorev", route: "/ogrenci/", device: "telefon", open: "Türev — uygulamalar", openScrollTo: "senin-alanlarin" },
  { id: "mesaj", route: "/ogrenci/mesajlar/th-elif/", device: "telefon" },
  { id: "veli-izin", route: "/ogrenci/veliler/", device: "telefon" },
  { id: "veli", route: "/veli/", device: "telefon" },
  { id: "koc", route: "/koc/", device: "dizustu" },
  { id: "koc-ogrenci", route: "/koc/ogrenciler/elif/", device: "dizustu" },
  { id: "kurum", route: "/kurum/", device: "dizustu" },
];
const THEMES = [
  { key: "light", file: "acik" },
  { key: "dark", file: "koyu" },
];
const CAPTURE_CSS = `[data-preview-strip]{display:none!important}
*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}`;

const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function buildId(dir) {
  const st = path.join(dir, "_next", "static");
  const ids = fs.existsSync(st) ? fs.readdirSync(st).filter((d) => fs.existsSync(path.join(st, d, "_buildManifest.js"))) : [];
  if (ids.length !== 1) throw new Error(`${path.relative(root, dir)}: derleme kimliği bulunamadı (${ids.length} aday). Önce: npm run onizleme`);
  return ids[0];
}

async function encode(png, width, fmt) {
  for (let q = Q[fmt].start; q >= Q[fmt].min; q -= 4) {
    let img = sharp(png).resize({ width, withoutEnlargement: true });
    img = fmt === "avif" ? img.avif({ quality: q, effort: 6, chromaSubsampling: "4:4:4" }) : img.webp({ quality: q, effort: 5 });
    const buf = await img.toBuffer();
    if (buf.length <= BUDGET[fmt]) return { buf, q };
  }
  return null;
}

async function startServer() {
  const child = spawn(process.execPath, [path.join(root, "tests", "_static-server.cjs"), SRC, String(PORT)], { cwd: root, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, HOST: "127.0.0.1" } });
  let log = "";
  child.stdout.on("data", (c) => (log += c));
  child.stderr.on("data", (c) => (log += c));
  const base = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(base + "/", { signal: AbortSignal.timeout(1000) });
      if (r.ok) return { child, base };
    } catch {}
    if (child.exitCode !== null) break;
    await sleep(100);
  }
  child.kill();
  throw new Error(`Yerel sunucu başlamadı (${base}). Port kullanımda olabilir: --port ile değiştirin.\n${log}`);
}

const main = async () => {
  if (!fs.existsSync(path.join(SRC, "index.html"))) {
    console.error(`${path.relative(root, SRC)}/index.html yok. Önce: npm run onizleme`);
    process.exit(1);
  }
  const id = buildId(SRC);
  const { child, base } = await startServer();
  const browser = await playwright.chromium.launch();
  const tmp = fs.mkdtempSync(path.join(root, ".ekran-gecici-"));
  const manifest = { aciklama: "Ana sayfadaki cihaz çerçevelerinde gösterilen gerçek panel ekranları (örnek veri). Üreten: scripts/ekran-goruntuleri.mjs", yapi: id, ekranlar: [] };
  let fails = 0;
  try {
    for (const theme of THEMES) {
      for (const [devName, dev] of Object.entries(DEVICES)) {
        const ctx = await browser.newContext({ viewport: dev.viewport, deviceScaleFactor: dev.deviceScaleFactor, isMobile: dev.isMobile, hasTouch: dev.hasTouch, colorScheme: theme.key, reducedMotion: "reduce", locale: "tr-TR", timezoneId: "Europe/Istanbul" });
        await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme.key);
        const page = await ctx.newPage();
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
        for (const s of SHOTS.filter((x) => x.device === devName)) {
          const res = await page.goto(base + s.route, { waitUntil: "load", timeout: 60000 });
          if (!res || res.status() !== 200) throw new Error(`${s.route}: durum ${res && res.status()}`);
          await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
          await page.addStyleTag({ content: CAPTURE_CSS });
          await page.evaluate(() => document.fonts.ready);
          if (s.scrollTo) {
            const ok = await page.evaluate((text) => {
              const el = [...document.querySelectorAll("main h2, main h3, main p, main span")].find((e) => e.textContent.trim() === text);
              if (!el) return false;
              const header = document.querySelector("header");
              const top = header ? header.getBoundingClientRect().bottom : 0;
              window.scrollTo(0, Math.max(0, window.scrollY + el.getBoundingClientRect().top - top - 36));
              return true;
            }, s.scrollTo);
            if (!ok) throw new Error(`${s.route}: "${s.scrollTo}" bulunamadı`);
          }
          if (s.open) {
            // Görevi açan düğme görev adını taşır; açılan pencere (Sheet) görünene kadar beklenir.
            await page.locator("main button", { hasText: s.open }).first().click();
            await page.waitForSelector("[role=dialog]", { state: "visible", timeout: 5000 });
            if (s.openScrollTo) {
              // Pencerenin kendi kaydırma alanında verilen başlığa gelinir (sonuç alanları görünsün diye).
              const ok = await page.evaluate((id) => {
                const el = document.getElementById(id);
                let p = el && el.parentElement;
                while (p && !(p.scrollHeight > p.clientHeight && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
                if (!el || !p) return false;
                p.scrollTop += el.getBoundingClientRect().top - p.getBoundingClientRect().top - 16;
                return true;
              }, s.openScrollTo);
              if (!ok) throw new Error(`${s.route}: pencerede "${s.openScrollTo}" bulunamadı`);
            }
          }
          await page.waitForTimeout(400);
          const dark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
          if (dark !== (theme.key === "dark")) throw new Error(`${s.route}: tema uygulanmadı (${theme.key})`);
          const png = await page.screenshot({ type: "png" });
          const stats = await sharp(png).stats();
          if (stats.channels.every((c) => c.stdev < 4)) throw new Error(`${s.route}: ekran görüntüsü boş görünüyor`);
          fs.writeFileSync(path.join(tmp, `${s.id}-${theme.file}.png`), png);
          const entry = { id: s.id, rota: s.route, cihaz: devName, tema: theme.file, css: [dev.viewport.width, dev.viewport.height], dosyalar: [] };
          for (const w of dev.widths) {
            for (const fmt of ["avif", "webp"]) {
              const r = await encode(png, w, fmt);
              const name = `${s.id}-${theme.file}-${w}.${fmt}`;
              if (!r) {
                console.error(`✗ ${name}: en düşük kalitede de bütçeyi (${BUDGET[fmt] / KB} KB) aşıyor`);
                fails++;
                continue;
              }
              fs.writeFileSync(path.join(tmp, name), r.buf);
              entry.dosyalar.push({ ad: name, genislik: w, yukseklik: Math.round((w * dev.viewport.height) / dev.viewport.width), bayt: r.buf.length, kalite: r.q, sha256: sha(r.buf) });
            }
          }
          manifest.ekranlar.push(entry);
          console.log(`✓ ${theme.file.padEnd(4)} ${s.id.padEnd(10)} ${s.route.padEnd(28)} ${entry.dosyalar.map((d) => `${d.genislik}${d.ad.endsWith("avif") ? "a" : "w"} ${(d.bayt / KB).toFixed(1)}`).join(" · ")} KB`);
        }
        if (errors.length) throw new Error(`sayfa hatası: ${errors.join(" | ")}`);
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    child.kill();
  }
  if (fails) {
    fs.rmSync(tmp, { recursive: true, force: true });
    console.error("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  // Hepsi başarılıysa eskilerin yerine konur (yarım çekim eski görüntülerle karışmaz).
  const targets = [OUT, ...(COPY ? [COPY] : [])];
  for (const dir of targets) {
    fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) if (/\.(avif|webp)$|^ekranlar\.json$/.test(f)) fs.rmSync(path.join(dir, f));
    for (const f of fs.readdirSync(tmp)) if (/\.(avif|webp)$/.test(f)) fs.copyFileSync(path.join(tmp, f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, "ekranlar.json"), JSON.stringify(manifest, null, 1) + "\n");
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  const n = manifest.ekranlar.reduce((a, e) => a + e.dosyalar.length, 0);
  const bytes = manifest.ekranlar.reduce((a, e) => a + e.dosyalar.reduce((b, d) => b + d.bayt, 0), 0);
  console.log(`\n${manifest.ekranlar.length} çekim, ${n} dosya, ${(bytes / KB).toFixed(0)} KB · derleme ${id} → ${targets.map((t) => path.relative(root, t)).join(", ")}`);
  console.log("SONUÇ: HAZIR");
};
main().catch((e) => {
  console.error("SONUÇ: BAŞARISIZ —", e.message);
  process.exit(1);
});
