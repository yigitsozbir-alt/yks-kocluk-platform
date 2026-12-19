#!/usr/bin/env node
// Ana sayfa fotoğraflarını yayına hazırlar: AVIF + WebP, birkaç genişlik, boyut bütçesi denetimi.
// Statik dışa aktarmada Next'in görsel iyileştirmesi çalışmadığı için bu iş derlemeden önce, bir kez yapılır.
//
// Kullanım:  npm run gorsel            (kaynak: tanitim-kaynak/foto/*.png → çıktı: public/tanitim/foto/)
//            node scripts/gorsel-hazirla.mjs [kaynak-klasör] [çıktı-klasör]
//
// Kurallar:
//   - Büyütme yok: çıktı genişliği kaynağın genişliğini geçmez.
//   - Bütçe: hero yatay (telefon/tablet) ≤ 70 KB, hero dikey (geniş ekran) ≤ 140 KB, öteki fotoğraflar ≤ 60 KB.
//     Bütçeyi aşan çıktı daha düşük kaliteyle yeniden üretilir; en düşük kalitede de aşarsa betik hata verir.
//   - Üst veri (EXIF, renk profili dışı her şey) yazılmaz.
// Fotoğraflar temsilîdir (yapay zekâ ile üretildi; kişiler gerçek değildir). Kaynak dosyalar yayın çıktısına girmez.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.resolve(process.argv[2] || path.join(root, "tanitim-kaynak", "foto"));
const OUT = path.resolve(process.argv[3] || path.join(root, "public", "tanitim", "foto"));
const sharp = createRequire(import.meta.url)("sharp");

const KB = 1024;
// id: dosya adı (uzantısız) · boyut: beklenen kaynak boyutu · genislikler: üretilecek genişlikler · butce: bayt üst sınırı
const PHOTOS = [
  { id: "hero-dikey-gunduz", size: [1024, 1536], widths: [480, 768, 1024], budget: 140 * KB, use: "Hero, 1024 px ve üstü, açık tema" },
  { id: "hero-dikey-aksam", size: [1024, 1536], widths: [480, 768, 1024], budget: 140 * KB, use: "Hero, 1024 px ve üstü, koyu tema" },
  { id: "hero-yatay-gunduz", size: [1536, 1024], widths: [480, 768, 1152, 1536], budget: 70 * KB, use: "Hero, telefon ve tablet, açık tema" },
  { id: "hero-yatay-aksam", size: [1536, 1024], widths: [480, 768, 1152, 1536], budget: 70 * KB, use: "Hero, telefon ve tablet, koyu tema" },
  { id: "ogrenci", size: [1536, 1024], widths: [480, 768, 1152], budget: 60 * KB, use: "Rol kartı: öğrenci" },
  { id: "koc", size: [1536, 1024], widths: [480, 768, 1152], budget: 60 * KB, use: "Rol kartı: koç" },
  { id: "kurum", size: [1536, 1024], widths: [480, 768, 1152], budget: 60 * KB, use: "Rol kartı: kurum" },
  { id: "veli", size: [1536, 1024], widths: [480, 768, 1152], budget: 60 * KB, use: "Rol kartı: veli" },
  { id: "masa", size: [1536, 1024], widths: [480, 768, 1152], budget: 60 * KB, use: "Gelişim döngüsü" },
  { id: "son-cagri", size: [1536, 1024], widths: [480, 768, 1152], budget: 60 * KB, use: "Son çağrı" },
];
// Başlangıç kaliteleri; bütçe aşılırsa 4'er puan düşürülür (en az MIN).
const Q = { avif: { start: 52, min: 30 }, webp: { start: 74, min: 45 } };

const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

async function encode(input, width, fmt, budget) {
  for (let q = Q[fmt].start; q >= Q[fmt].min; q -= 4) {
    let img = sharp(input).resize({ width, withoutEnlargement: true });
    img = fmt === "avif" ? img.avif({ quality: q, effort: 6, chromaSubsampling: "4:2:0" }) : img.webp({ quality: q, effort: 5, smartSubsample: true });
    const buf = await img.toBuffer();
    if (buf.length <= budget) return { buf, q };
  }
  return null;
}

const missing = PHOTOS.filter((p) => !fs.existsSync(path.join(SRC, `${p.id}.png`)));
if (missing.length) {
  console.error(`Kaynak fotoğraf eksik (${SRC}): ${missing.map((p) => p.id + ".png").join(", ")}`);
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/\.(avif|webp)$/.test(f)) fs.rmSync(path.join(OUT, f));

const manifest = { aciklama: "Ana sayfa fotoğrafları (temsilî; yapay zekâ ile üretildi, kişiler gerçek değildir). Üreten: scripts/gorsel-hazirla.mjs", fotograflar: [] };
let fails = 0;
let total = 0;
for (const p of PHOTOS) {
  const file = path.join(SRC, `${p.id}.png`);
  const input = fs.readFileSync(file);
  const meta = await sharp(input).metadata();
  if (meta.width !== p.size[0] || meta.height !== p.size[1]) {
    console.error(`✗ ${p.id}: kaynak ${meta.width}×${meta.height}, beklenen ${p.size[0]}×${p.size[1]}`);
    fails++;
    continue;
  }
  const entry = { id: p.id, kullanim: p.use, kaynak: { genislik: meta.width, yukseklik: meta.height, sha256: sha(input) }, butce: p.budget, dosyalar: [] };
  for (const w of p.widths) {
    if (w > meta.width) throw new Error(`${p.id}: ${w} px kaynaktan (${meta.width} px) büyük — büyütme yapılmaz`);
    const h = Math.round((meta.height * w) / meta.width);
    for (const fmt of ["avif", "webp"]) {
      const r = await encode(input, w, fmt, p.budget);
      if (!r) {
        console.error(`✗ ${p.id}-${w}.${fmt}: en düşük kalitede de bütçeyi (${p.budget / KB} KB) aşıyor`);
        fails++;
        continue;
      }
      const name = `${p.id}-${w}.${fmt}`;
      fs.writeFileSync(path.join(OUT, name), r.buf);
      total += r.buf.length;
      entry.dosyalar.push({ ad: name, genislik: w, yukseklik: h, bayt: r.buf.length, kalite: r.q, sha256: sha(r.buf) });
    }
  }
  manifest.fotograflar.push(entry);
  const line = entry.dosyalar.map((d) => `${d.genislik}${d.ad.endsWith(".avif") ? "a" : "w"} ${(d.bayt / KB).toFixed(1)}`).join(" · ");
  console.log(`✓ ${p.id.padEnd(18)} ${line}  (KB; bütçe ${p.budget / KB})`);
}
fs.writeFileSync(path.join(OUT, "fotograflar.json"), JSON.stringify(manifest, null, 1) + "\n");
console.log(`\n${manifest.fotograflar.reduce((a, e) => a + e.dosyalar.length, 0)} dosya, toplam ${(total / KB).toFixed(0)} KB → ${path.relative(root, OUT)}/`);
if (fails) {
  console.error(`SONUÇ: BAŞARISIZ (${fails} sorun)`);
  process.exit(1);
}
console.log("SONUÇ: HAZIR");
