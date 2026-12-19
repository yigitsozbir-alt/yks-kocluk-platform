// Faz 1.3 — grafik ve ilerleme çubuğu izlerinin WCAG 1.4.11 denetimi.
// 1) Haftalık çubuklar ([data-track], WeekBars): kenar ↔ arka plan ≥ 3:1; tamamlanan dolgu ↔ iç zemin ≥ 3:1.
// 2) İnce ilerleme çubukları (Radix progressbar ve elle yazılmış izler): iz arka plana ≥ 3:1 DEĞİLSE
//    değerin yakında (en çok 4 üst öğe içinde, ize dikeyde ≤ 72 px, yatayda ≤ 240 px) görünür metinle yazılı olması gerekir;
//    yoksa iz bilgi taşıyor demektir → hata.
//    Sezgisel bir denetimdir; elle yapılmış envanter iç test kaydındadır (Faz 1.3).
// Kullanım: BASE_URL=http://localhost:3100 node tests/tracks.cjs [çıktı.json]   (BROWSER=webkit|firefox ile başka motor)
const { engine, engineName } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");

const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const src = fs.readFileSync(path.join(__dirname, "crawl.cjs"), "utf8");
const ROUTES = eval(src.match(/const ROUTES = (\[[\s\S]*?\]);/)[1]);
// Bazı izler yalnızca bir etkileşimden sonra görünür
const ACTS = {
  "/veli": async (p) => p.getByRole("radio", { name: /Desteklenmiş/ }).click({ timeout: 10000 }),
};

function inPage() {
  const parse = (c) => {
    let m = c.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    m = c.match(/color\(srgb ([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[ /]+/).filter(Boolean).map(Number);
      return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
    }
    return [0, 0, 0, 0];
  };
  const over = (top, under) => {
    const a = top[3];
    return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1];
  };
  const effBg = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor);
      if (c[3] > 0) {
        stack.push(c);
        if (c[3] >= 1) break;
      }
    }
    let base = [255, 255, 255, 1];
    if (stack.length && stack[stack.length - 1][3] >= 1) base = stack.pop();
    else base = document.documentElement.classList.contains("dark") ? [13, 13, 18, 1] : [255, 255, 255, 1];
    while (stack.length) base = over(stack.pop(), base);
    return base;
  };
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && !el.closest(".sr-only") && getComputedStyle(el).visibility !== "hidden";
  };
  // İzin yakınındaki (dikeyde ≤ 72 px, yatayda ≤ 240 px) görünür bir sayı; uzaktaki ilgisiz sayılar sayılmaz.
  // İzin kendi içindeki görünür metin de sayılır (halka göstergesinin ortasındaki değer); .sr-only sayılmaz.
  const visibleDigits = (root, track) => {
    const t = track.getBoundingClientRect();
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      if (!/\d/.test(n.nodeValue)) continue;
      const p = n.parentElement;
      if (!p || !visible(p)) continue;
      const q = p.getBoundingClientRect();
      const dy = Math.max(0, q.top - t.bottom, t.top - q.bottom);
      const dx = Math.max(0, q.left - t.right, t.left - q.right);
      if (dy <= 72 && dx <= 240) return n.nodeValue.trim().slice(0, 40);
    }
    return null;
  };
  const res = { weekBars: [], thin: [] };
  // 1) Haftalık çubuklar
  for (const el of document.querySelectorAll("[data-track]")) {
    const cs = getComputedStyle(el);
    const bg = effBg(el.parentElement);
    const edge = parse(cs.borderTopColor);
    const item = { kind: el.dataset.track, edge: +ratio(edge, bg).toFixed(2) };
    const fill = el.firstElementChild;
    if (fill && fill.getBoundingClientRect().height > 0) item.fillVsTrack = +ratio(parse(getComputedStyle(fill).backgroundColor), effBg(el)).toFixed(2);
    res.weekBars.push(item);
  }
  // 2) İnce ilerleme izleri
  const cands = new Set(document.querySelectorAll("[role=progressbar]"));
  for (const el of document.querySelectorAll("span,div")) {
    if (el.children.length !== 1) continue;
    const ch = el.firstElementChild;
    const st = ch.getAttribute("style") || "";
    if (!/width:\s*[\d.]+%/.test(st)) continue;
    if (getComputedStyle(el).overflow !== "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.height > 12 || r.width < 10) continue;
    cands.add(el);
  }
  for (const el of cands) {
    if (!visible(el) || el.closest("[data-track]")) continue;
    const trackBg = parse(getComputedStyle(el).backgroundColor);
    const bg = effBg(el.parentElement);
    const c = trackBg[3] > 0 ? ratio(over(trackBg, bg), bg) : 1;
    let value = null;
    let anc = el;
    value = visibleDigits(el, el);
    for (let i = 0; i < 4 && anc.parentElement && !value; i++) {
      anc = anc.parentElement;
      value = visibleDigits(anc, el);
    }
    res.thin.push({ contrast: +c.toFixed(2), value, label: el.getAttribute("aria-label") || "", ok: c >= 3 || !!value });
  }
  return res;
}

(async () => {
  const browser = await engine.launch();
  const all = [];
  const fails = [];
  for (const theme of ["light", "dark"]) {
    for (const width of [390, 1440]) {
      const ctx = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, colorScheme: theme });
      await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme);
      const page = await ctx.newPage();
      for (const r of ROUTES) {
        await page.goto(B + r, { waitUntil: "load", timeout: 60000 });
        await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
        if (ACTS[r]) {
          try {
            await ACTS[r](page);
          } catch (e) {
            fails.push(`${theme} ${width} ${r}: ön etkileşim yapılamadı — ${e.message.split("\n")[0].slice(0, 120)}`);
          }
        }
        await page.waitForTimeout(350); // geçiş animasyonları (transition) bitsin
        const res = await page.evaluate(inPage);
        all.push({ theme, width, route: r, ...res });
        for (const w of res.weekBars) {
          if (w.edge < 3) fails.push(`${theme} ${width} ${r}: haftalık çubuk kenarı ${w.edge}:1 < 3`);
          if (w.fillVsTrack !== undefined && w.fillVsTrack < 3) fails.push(`${theme} ${width} ${r}: dolgu ↔ iç zemin ${w.fillVsTrack}:1 < 3`);
        }
        for (const t of res.thin) if (!t.ok) fails.push(`${theme} ${width} ${r}: ince iz ${t.contrast}:1 ve yakında görünür değer yok (${t.label || "etiketsiz"})`);
      }
      await ctx.close();
    }
  }
  await browser.close();
  const wb = all.flatMap((a) => a.weekBars.map((w) => ({ ...w, theme: a.theme })));
  const thin = all.flatMap((a) => a.thin);
  const minOf = (arr, k) => (arr.filter((x) => x[k] !== undefined).length ? Math.min(...arr.filter((x) => x[k] !== undefined).map((x) => x[k])) : null);
  console.log(`motor: ${engineName}`);
  for (const th of ["light", "dark"]) {
    const w = wb.filter((x) => x.theme === th);
    console.log(`haftalık çubuk (${th === "light" ? "açık" : "koyu"}): ${w.length} iz · kenar en düşük ${minOf(w, "edge")}:1 · dolgu↔iç zemin en düşük ${minOf(w, "fillVsTrack")}:1`);
  }
  console.log(`ince ilerleme izi: ${thin.length} örnek · ≥ 3:1 olan ${thin.filter((t) => t.contrast >= 3).length} · değeri yakında yazılı olan ${thin.filter((t) => t.value).length} · ikisi de olmayan ${thin.filter((t) => !t.ok).length}`);
  if (out) fs.writeFileSync(out, JSON.stringify({ engine: engineName, fails, pages: all }, null, 1));
  if (!wb.length) fails.push("hiç haftalık çubuk bulunamadı (test kendisi bozuk olabilir)");
  if (fails.length) {
    [...new Set(fails)].slice(0, 20).forEach((f) => console.log("  ✗ " + f));
    console.log("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  console.log("SONUÇ: GEÇTİ");
})();
