/**
 * Faz 1.2 tasarım token denetimi: node tests/tokens.mjs [--md]
 * (Faz 1.1'in tests/palettes.mjs dosyasının yerini alır; o dosyanın ölçümleri
 *  src/components/palette/data.ts içinde kayıtlıdır.)
 *
 *  1. Anahtar eşliği: tokens.css açık (:root) ve koyu (.dark) blokları aynı token'ları tanımlar;
 *     arşiv paletlerinin (B, C) açık ve koyu blokları da birbiriyle eşleşir.
 *  2. Kaynak taraması: bileşenlerde ham renk (#hex), marka rengiyle color-mix, eski grafik
 *     değişkenleri (--chart-1…6) ve keyfi yazı boyutu (text-[13px] …) kalmamış olmalı.
 *  3. Tarayıcı çubuğu rengi (layout.tsx themeColor) = --bg-canvas.
 *  4. WCAG 2.2 kontrastı: metin 4,5:1, metin dışı öğe 3:1 (açık ve koyu).
 *  5. Veri serileri: OKLCH açıklık bandı, doygunluk tabanı, komşu seriler arasında renk körlüğü
 *     (Machado 2009, şiddet 1,0) ve normal görmede OKLab ΔE (×100) eşikleri, yüzeye 3:1.
 *  6. Bağımsızlık: veri serileri ↔ marka / ders / durum; ders ↔ marka (OKLab ΔE ×100).
 * Herhangi bir başarısızlıkta çıkış kodu 1'dir. "Bilgi" satırları başarısızlık sayılmaz.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const MD = process.argv.includes("--md");
const tokensCss = read("src/styles/tokens.css");
const archiveCss = read("src/styles/palette-archive.css");

function block(css, sel) {
  const i = css.indexOf(sel + " {");
  if (i < 0) throw new Error(`Blok yok: ${sel}`);
  const j = css.indexOf("\n}", i);
  const all = {}, hex = {};
  for (const m of css.slice(i, j).matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    all[m[1]] = m[2].trim();
    if (/^#[0-9a-f]{6}$/i.test(all[m[1]])) hex[m[1]] = all[m[1]].toLowerCase();
  }
  return { all, hex };
}

let fails = 0;
const out = [];
const ok = (msg) => out.push(`✓ ${msg}`);
const bad = (msg) => { fails++; out.push(`✗ ${msg}`); };
const info = (msg) => out.push(`· ${msg}`);

/* ---------- renk matematiği ---------- */
const hex2rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const enc = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const lum = (h) => { const [r, g, b] = hex2rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const MACHADO = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const linOf = (h, kind) => {
  const c = hex2rgb(h).map(lin);
  if (!kind) return c;
  return MACHADO[kind].map((r) => Math.min(1, Math.max(0, r[0] * c[0] + r[1] * c[1] + r[2] * c[2])));
};
function oklabLin([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const oklab = (h) => oklabLin(linOf(h));
const dE = (a, b, kind) => { const p = oklabLin(linOf(a, kind)), q = oklabLin(linOf(b, kind)); return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const lch = (h) => { const [L, a, b] = oklab(h); return { L, C: Math.hypot(a, b) }; };
function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(enc);
  return "#" + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
}
/** CSS color-mix(in oklab, a p, b) yaklaşığı (opak renkler için) */
const mix = (a, b, p) => { const A = oklab(a), B = oklab(b); return fromOklab(A.map((x, i) => x * p + B[i] * (1 - p))); };
const f1 = (x) => x.toFixed(1).replace(".", ",");
const f2 = (x) => x.toFixed(2).replace(".", ",");

/* ---------- 1. anahtar eşliği ---------- */
const L = block(tokensCss, ":root"), D = block(tokensCss, ".dark");
{
  const lk = Object.keys(L.all).sort(), dk = Object.keys(D.all).sort();
  const onlyL = lk.filter((k) => !dk.includes(k)), onlyD = dk.filter((k) => !lk.includes(k));
  if (onlyL.length || onlyD.length) bad(`tokens.css açık/koyu anahtarları farklı: yalnız açık [${onlyL}] yalnız koyu [${onlyD}]`);
  else ok(`tokens.css: ${lk.length} token, açık ve koyu blok aynı anahtarları tanımlıyor`);
  for (const p of ["b", "c"]) {
    const a = Object.keys(block(archiveCss, `html[data-palette="${p}"]`).all).sort().join();
    const d = Object.keys(block(archiveCss, `html[data-palette="${p}"].dark`).all).sort().join();
    if (a !== d) bad(`arşiv ${p.toUpperCase()}: açık ve koyu anahtarlar farklı`);
    else ok(`arşiv ${p.toUpperCase()}: açık/koyu anahtarlar eşleşiyor`);
    const extra = a.split(",").filter((k) => !(k in L.all));
    if (extra.length) bad(`arşiv ${p.toUpperCase()}: tokens.css'te olmayan anahtar: ${extra}`);
    if (/--chart-|--subject-|--feedback-|--context-/.test(block(archiveCss, `html[data-palette="${p}"]`).all ? Object.keys(block(archiveCss, `html[data-palette="${p}"]`).all).join(" ") : "")) bad(`arşiv ${p.toUpperCase()}: markadan bağımsız token'ları değiştirmemeli`);
  }
}

/* ---------- 2. kaynak taraması ---------- */
function walk(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(tsx?|css)$/.test(e.name) ? [path.join(dir, e.name)] : []));
}
const SRC = walk("src");
// İzin verilenler: Google'ın kendi logosu (gerçek marka renkleri), Faz 1.1 karar arşivi verisi,
// meta themeColor (CSS değişkeni alamaz; aşağıda token'la eşleşmesi denetlenir), token dosyaları.
const HEX_ALLOW = new Set(["src/components/auth/auth-shared.tsx", "src/components/palette/data.ts", "src/app/layout.tsx", "src/styles/tokens.css", "src/styles/palette-archive.css", "src/app/globals.css"]);
const scan = [
  ["ham #hex renk", /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b(?![0-9a-z-])/gi, (f) => !HEX_ALLOW.has(f) && f.endsWith(".tsx")],
  ["marka rengiyle color-mix", /color-mix\([^)]*--action-primary/g, (f) => f.endsWith(".tsx")],
  ["eski grafik değişkeni --chart-N", /--chart-[0-9]\b/g, (f) => f !== "src/components/palette/data.ts"],
  ["keyfi yazı boyutu text-[…]", /\btext-\[[0-9.]+(px|rem)\]/g, (f) => f.endsWith(".tsx")],
  ["rgb()/hsl() renk", /\b(rgba?|hsla?)\(\s*\d/g, (f) => f.endsWith(".tsx") && f !== "src/components/palette/specimen.tsx"],
];
for (const [label, re, applies] of scan) {
  const hits = [];
  for (const f of SRC) {
    if (!applies(f)) continue;
    const s = read(f);
    for (const m of s.matchAll(re)) {
      // SVG içindeki yorum/doc dışı kullanımları say; yorum satırlarını atla
      const lineStart = s.lastIndexOf("\n", m.index) + 1;
      const line = s.slice(lineStart, s.indexOf("\n", m.index));
      if (/^\s*(\*|\/\/|\/\*)/.test(line)) continue;
      hits.push(`${f}:${s.slice(0, m.index).split("\n").length} ${m[0]}`);
    }
  }
  if (hits.length) bad(`${label}: ${hits.length} kullanım → ${hits.slice(0, 6).join(", ")}${hits.length > 6 ? " …" : ""}`);
  else ok(`kaynakta ${label} yok`);
}

/* ---------- 3. tarayıcı çubuğu rengi ---------- */
{
  const lay = read("src/app/layout.tsx");
  const lt = lay.match(/prefers-color-scheme: light\)", color: "(#[0-9a-f]{6})"/i)?.[1]?.toLowerCase();
  const dk = lay.match(/prefers-color-scheme: dark\)", color: "(#[0-9a-f]{6})"/i)?.[1]?.toLowerCase();
  if (lt === L.hex["bg-canvas"] && dk === D.hex["bg-canvas"]) ok(`themeColor = --bg-canvas (${lt} / ${dk})`);
  else bad(`themeColor (${lt} / ${dk}) ≠ --bg-canvas (${L.hex["bg-canvas"]} / ${D.hex["bg-canvas"]})`);
}

/* ---------- 4. kontrast ---------- */
const light = L.hex, dark = { ...L.hex, ...D.hex };
const SURF = ["bg-surface", "bg-canvas", "bg-subtle", "bg-surface-raised"];
const checks = [];
const T = (fg, bgs, min, note = "") => bgs.forEach((bg) => checks.push([fg, bg, min, note]));
T("text-primary", [...SURF, "bg-hover", "action-primary-subtle"], 4.5);
T("text-secondary", [...SURF, "action-primary-subtle"], 4.5);
T("text-muted", [...SURF, "action-primary-subtle"], 4.5);
T("text-link", ["bg-surface", "bg-canvas", "bg-subtle"], 4.5);
T("text-inverse", ["bg-inverse"], 4.5);
T("action-primary-fg", ["action-primary", "action-primary-hover", "action-primary-active"], 4.5);
T("action-primary-subtle-fg", ["action-primary-subtle", "bg-surface"], 4.5);
T("action-secondary-fg", ["action-secondary", "action-secondary-hover", "action-secondary-active"], 4.5);
T("action-danger-fg", ["action-danger", "action-danger-hover", "action-danger-active"], 4.5);
T("action-primary", ["bg-surface", "bg-canvas"], 3);
T("border-strong", ["bg-surface", "bg-canvas", "bg-subtle"], 3);
T("focus-ring", ["bg-surface", "bg-canvas", "bg-subtle", "action-primary-subtle"], 3);
for (const f of ["success", "warning", "danger", "info"]) {
  T(`feedback-${f}`, [`feedback-${f}-bg`, "bg-surface", "bg-canvas"], 4.5);
  T(`feedback-${f}-solid`, ["bg-surface"], 3);
}
T("feedback-solid-fg", ["feedback-success-solid"], 3, "tamamlandı onayı simgesi");
for (const c of ["student", "coach", "org", "guardian"]) T(`context-${c}`, [`context-${c}-bg`, "bg-surface", "bg-canvas", "bg-subtle"], 4.5);
const SUBJ = ["mat", "geo", "fiz", "kim", "bio", "tur", "tar", "cog", "other"];
for (const s of SUBJ) T(`subject-${s}`, ["bg-surface", "bg-canvas", "bg-subtle"], 4.5);
const SERIES = [1, 2, 3, 4, 5].map((i) => `chart-series-${i}`);
for (const s of [...SERIES, "chart-neutral"]) T(s, ["bg-surface", "bg-surface-raised"], 3);
T("chart-axis", ["bg-surface", "bg-surface-raised"], 4.5, "eksen yazısı metindir");
// Faz 1.2.1: geçmiş dönem çubukları da veri taşır → yüzeylere karşı ≥ 3:1 (WCAG 1.4.11)
T("chart-series-1-muted", ["bg-surface", "bg-surface-raised", "bg-canvas"], 3, "geçmiş dönem çubuğu");
// Faz 1.3: haftalık çubuklarda planlanan payın kenarı veri taşır (yükseklik = planlanan görev) → ≥ 3:1.
// İç zemin (chart-track) dekoratiftir; ama tamamlanan dolgunun üst kenarı ona karşı seçilmeli → dolgu ↔ iç zemin ≥ 3:1.
T("chart-track-edge", ["bg-surface", "bg-surface-raised", "bg-canvas"], 3, "haftalık çubuk kenarı");
T("chart-series-1", ["chart-track"], 3, "tamamlanan dolgu ↔ iç zemin");

const contrastRows = [];
for (const [theme, v] of [["açık", light], ["koyu", dark]]) {
  let min = Infinity;
  const low = [];
  for (const [fg, bg, need] of checks) {
    if (!v[fg] || !v[bg]) { low.push(`${fg}/${bg}: değer yok`); continue; }
    const r = ratio(v[fg], v[bg]);
    min = Math.min(min, r);
    if (r < need) low.push(`${fg}/${bg} ${f2(r)} < ${need}`);
  }
  // Ders çipi: metin = color-mix(ders 75%, metin), zemin = color-mix(ders 12%, yüzey)
  const chip = [];
  for (const s of SUBJ) {
    const ink = mix(v[`subject-${s}`], v["text-primary"], 0.75), tint = mix(v[`subject-${s}`], v["bg-surface"], 0.12);
    const r = ratio(ink, tint);
    chip.push(r);
    if (r < 4.5) low.push(`ders çipi ${s} ${f2(r)} < 4,5`);
  }
  contrastRows.push({ theme, n: checks.length + SUBJ.length, min: Math.min(min, ...chip), low, button: ratio(v["action-primary-fg"], v["action-primary"]) });
  if (low.length) bad(`kontrast ${theme}: ${low.join("; ")}`);
  else ok(`kontrast ${theme}: ${checks.length + SUBJ.length} çift, en düşük ${f2(Math.min(min, ...chip))}:1, başarısız 0`);
}

/* ---------- 5. veri serileri ---------- */
const BAND = { açık: [0.43, 0.78], koyu: [0.48, 0.7] };
const seriesRows = [];
for (const [theme, v] of [["açık", light], ["koyu", dark]]) {
  const cols = SERIES.map((k) => v[k]);
  const issues = [];
  cols.forEach((c, i) => {
    const { L: l, C } = lch(c);
    if (l < BAND[theme][0] || l > BAND[theme][1]) issues.push(`seri ${i + 1} açıklık ${l.toFixed(2)} bant dışı`);
    if (C < 0.1) issues.push(`seri ${i + 1} doygunluk ${C.toFixed(3)} < 0,10`);
  });
  const adj = { normal: Infinity, protan: Infinity, deutan: Infinity, tritan: Infinity };
  for (let i = 0; i < cols.length - 1; i++) {
    adj.normal = Math.min(adj.normal, dE(cols[i], cols[i + 1]));
    for (const k of ["protan", "deutan", "tritan"]) adj[k] = Math.min(adj[k], dE(cols[i], cols[i + 1], k));
  }
  const all = { normal: Infinity, cvd: Infinity };
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
    all.normal = Math.min(all.normal, dE(cols[i], cols[j]));
    for (const k of ["protan", "deutan"]) all.cvd = Math.min(all.cvd, dE(cols[i], cols[j], k));
  }
  if (adj.normal < 15) issues.push(`komşu seriler normal görmede ${f1(adj.normal)} < 15`);
  if (Math.min(adj.protan, adj.deutan) < 8) issues.push(`komşu seriler renk körlüğünde ${f1(Math.min(adj.protan, adj.deutan))} < 8`);
  seriesRows.push({ theme, cols, adj, all });
  if (issues.length) bad(`veri serileri ${theme}: ${issues.join("; ")}`);
  else ok(`veri serileri ${theme}: bant ve doygunluk uygun; komşu ΔE normal ${f1(adj.normal)} · protan ${f1(adj.protan)} · deutan ${f1(adj.deutan)} · tritan ${f1(adj.tritan)}`);
  info(`veri serileri ${theme}, tüm çiftler (bilgi; dağılım grafiği yok): normal ${f1(all.normal)} · protan/deutan ${f1(all.cvd)} → çok serili grafiklerde işaretçi + çizgi deseni zorunlu`);
}

/* ---------- 6. bağımsızlık ---------- */
const nearest = (c, v, keys) => keys.map((k) => [k, dE(c, v[k])]).sort((a, b) => a[1] - b[1])[0];
const BRAND = ["action-primary", "text-link", "focus-ring"];
const STATUS = ["feedback-success-solid", "feedback-warning-solid", "feedback-danger-solid", "feedback-info-solid"];
const SUBJK = SUBJ.map((s) => `subject-${s}`);
const indepRows = [];
for (const [theme, v] of [["açık", light], ["koyu", dark]]) {
  const issues = [];
  const sBrand = SERIES.map((k) => nearest(v[k], v, BRAND)), sSubj = SERIES.map((k) => nearest(v[k], v, SUBJK)), sStat = SERIES.map((k) => nearest(v[k], v, STATUS));
  const minOf = (arr) => arr.reduce((m, x, i) => (x[1] < m.d ? { d: x[1], k: x[0], i } : m), { d: Infinity });
  const mb = minOf(sBrand), ms = minOf(sSubj), mt = minOf(sStat);
  if (mb.d < 12) issues.push(`seri ${mb.i + 1} markaya (${mb.k}) ${f1(mb.d)} < 12`);
  if (ms.d < 3) issues.push(`seri ${ms.i + 1} ders rengiyle (${ms.k}) neredeyse aynı: ${f1(ms.d)}`);
  if (mt.d < 5) issues.push(`seri ${mt.i + 1} durum rengiyle (${mt.k}) ${f1(mt.d)} < 5`);
  const subjBrand = SUBJK.map((k) => [k, dE(v[k], v["action-primary"]), dE(v[k], v["text-link"])]);
  for (const [k, p, l] of subjBrand) {
    if (p < 10) issues.push(`${k} birincil marka rengine ${f1(p)} < 10`);
    if (l < 8) issues.push(`${k} bağlantı rengine ${f1(l)} < 8`);
  }
  const sb = subjBrand.reduce((m, x) => (Math.min(x[1], x[2]) < m[1] ? [x[0], Math.min(x[1], x[2])] : m), ["", Infinity]);
  indepRows.push({ theme, mb, ms, mt, sb });
  if (issues.length) bad(`bağımsızlık ${theme}: ${issues.join("; ")}`);
  else ok(`bağımsızlık ${theme}: seri↔marka en az ${f1(mb.d)} · seri↔ders ${f1(ms.d)} (${ms.k}) · seri↔durum ${f1(mt.d)} (${mt.k}) · ders↔marka ${f1(sb[1])} (${sb[0]})`);
  // Bilgi: markaya yakın kalan, kapsam dışı anlamsal renkler (öğrenci bağlamı Faz 1.2.1'de ayrıştırıldı; aşağıda ölçütle denetlenir)
  for (const k of ["context-org", "feedback-info-solid", "feedback-info"]) {
    const d = Math.min(dE(v[k], v["action-primary"]), dE(v[k], v["text-link"]));
    if (d < 10) info(`${theme}: ${k} markaya yakın (${f1(d)}) — açık konu, TASARIM_SISTEMI.md`);
  }
}

/* ---------- 7. geçmiş dönem çubuğu ve bağlam renkleri (Faz 1.2.1) ---------- */
const CVD = ["protan", "deutan", "tritan"];
const cvdMin = (a, b) => Math.min(...CVD.map((k) => dE(a, b, k)));
const mutedRows = [], ctxRows = [];
for (const [theme, v] of [["açık", light], ["koyu", dark]]) {
  const issues = [];
  // Geçmiş dönem ↔ bu dönem: hiyerarşi korunmalı (ayırt edilebilir ve daha silik)
  const m = v["chart-series-1-muted"], s1 = v["chart-series-1"], surf = v["bg-surface"];
  const dN = dE(m, s1), dC = cvdMin(m, s1);
  const recessive = Math.abs(lch(m).L - lch(surf).L) < Math.abs(lch(s1).L - lch(surf).L);
  if (dN < 10) issues.push(`geçmiş dönem ↔ seri-1 ${f1(dN)} < 10`);
  if (dC < 8) issues.push(`geçmiş dönem ↔ seri-1 renk körlüğünde ${f1(dC)} < 8`);
  if (!recessive) issues.push("geçmiş dönem çubuğu bu dönem çubuğundan daha baskın (açıklıkta yüzeyden daha uzak)");
  mutedRows.push({ theme, m, s1, surface: ratio(m, surf), raised: ratio(m, v["bg-surface-raised"]), canvas: ratio(m, v["bg-canvas"]), dN, dC, recessive });
  if (issues.length) bad(`geçmiş dönem ${theme}: ${issues.join("; ")}`);
  else ok(`geçmiş dönem ${theme}: ${m} yüzeye ${f2(ratio(m, surf))}:1 · seri-1'e ΔE ${f1(dN)} (CVD en kötü ${f1(dC)}) · daha silik`);
  // Öğrenci bağlamı: markadan, diğer bağlamlardan ve bilgi renginden ayrışmalı
  const st = v["context-student"], iss2 = [];
  const vsBrand = BRAND.map((k) => [k, dE(st, v[k]), cvdMin(st, v[k])]);
  const vsCtx = ["coach", "org", "guardian"].map((c) => [`context-${c}`, dE(st, v[`context-${c}`]), cvdMin(st, v[`context-${c}`])]);
  const vsInfo = ["feedback-info", "feedback-info-solid"].map((k) => [k, dE(st, v[k]), cvdMin(st, v[k])]);
  const worst = (arr) => arr.reduce((a, x) => (x[1] < a[1] ? x : a), ["", Infinity]), worstC = (arr) => arr.reduce((a, x) => (x[2] < a[2] ? x : a), ["", 0, Infinity]);
  const b = worst(vsBrand), bc = worstC(vsBrand), c = worst(vsCtx), cc = worstC(vsCtx), i = worst(vsInfo);
  if (b[1] < 12) iss2.push(`öğrenci bağlamı markaya (${b[0]}) ${f1(b[1])} < 12`);
  if (bc[2] < 8) iss2.push(`öğrenci bağlamı markaya (${bc[0]}) renk körlüğünde ${f1(bc[2])} < 8`);
  if (c[1] < 10) iss2.push(`öğrenci bağlamı ${c[0]} rengine ${f1(c[1])} < 10`);
  if (cc[2] < 8) iss2.push(`öğrenci bağlamı ${cc[0]} rengine renk körlüğünde ${f1(cc[2])} < 8`);
  if (i[1] < 10) iss2.push(`öğrenci bağlamı bilgi rengine (${i[0]}) ${f1(i[1])} < 10`);
  ctxRows.push({ theme, st, b, bc, c, cc, i });
  if (iss2.length) bad(`öğrenci bağlamı ${theme}: ${iss2.join("; ")}`);
  else ok(`öğrenci bağlamı ${theme}: ${st} markaya ΔE ${f1(b[1])} (CVD ${f1(bc[2])}) · bağlamlara ${f1(c[1])} (CVD ${f1(cc[2])}, ${cc[0].slice(8)}) · bilgiye ${f1(i[1])}`);
}

if (MD) {
  console.log("| Tema | Kontrast çifti | En düşük oran | Başarısız | Birincil düğme metni |");
  console.log("|---|---|---|---|---|");
  for (const r of contrastRows) console.log(`| ${r.theme} | ${r.n} | ${f2(r.min)} | ${r.low.length} | ${f2(r.button)} |`);
  console.log("");
  console.log("| Tema | Seriler 1–5 | Komşu ΔE normal / protan / deutan / tritan | Tüm çiftler normal / CVD |");
  console.log("|---|---|---|---|");
  for (const r of seriesRows) console.log(`| ${r.theme} | ${r.cols.map((c) => `\`${c}\``).join(" ")} | ${f1(r.adj.normal)} / ${f1(r.adj.protan)} / ${f1(r.adj.deutan)} / ${f1(r.adj.tritan)} | ${f1(r.all.normal)} / ${f1(r.all.cvd)} |`);
  console.log("");
  console.log("| Tema | Seri ↔ marka (en az) | Seri ↔ ders (en az) | Seri ↔ durum (en az) | Ders ↔ marka (en az) |");
  console.log("|---|---|---|---|---|");
  for (const r of indepRows) console.log(`| ${r.theme} | ${f1(r.mb.d)} (seri ${r.mb.i + 1}) | ${f1(r.ms.d)} (seri ${r.ms.i + 1} ↔ ${r.ms.k}) | ${f1(r.mt.d)} (seri ${r.mt.i + 1} ↔ ${r.mt.k}) | ${f1(r.sb[1])} (${r.sb[0]}) |`);
}
if (MD) {
  console.log("");
  console.log("| Tema | Geçmiş dönem | Yüzey / yükseltilmiş / zemin | ↔ seri-1 ΔE normal / CVD en kötü | Daha silik |");
  console.log("|---|---|---|---|---|");
  for (const r of mutedRows) console.log(`| ${r.theme} | \`${r.m}\` | ${f2(r.surface)} / ${f2(r.raised)} / ${f2(r.canvas)} | ${f1(r.dN)} / ${f1(r.dC)} | ${r.recessive ? "evet" : "hayır"} |`);
  console.log("");
  console.log("| Tema | Öğrenci bağlamı | ↔ marka ΔE (CVD) | ↔ diğer bağlamlar ΔE (CVD) | ↔ bilgi ΔE |");
  console.log("|---|---|---|---|---|");
  for (const r of ctxRows) console.log(`| ${r.theme} | \`${r.st}\` | ${f1(r.b[1])} (${f1(r.bc[2])}) | ${f1(r.c[1])} ${r.c[0].slice(8)} (${f1(r.cc[2])} ${r.cc[0].slice(8)}) | ${f1(r.i[1])} |`);
}
if (!MD || fails) out.forEach((l) => console.log(l));
console.log(fails ? `\nBAŞARISIZ: ${fails}` : "\nTüm token denetimleri geçti.");
process.exitCode = fails ? 1 : 0;
