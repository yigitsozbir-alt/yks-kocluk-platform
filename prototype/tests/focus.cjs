// WCAG 2.4.11: Tab ile odaklanan öğe yapışkan üst başlığın veya sabit alt gezinme çubuğunun altında kalıyor mu?
// Kullanım: node tests/focus.cjs <genişlik> <rota ...>   örn. node tests/focus.cjs 390 /ogrenci /kurum/uyeler
const { engine, tabKey } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const B = process.env.BASE_URL || "http://localhost:3000";
const W = Number(process.argv[2] || 390);
const routes = process.argv.length > 3 ? process.argv.slice(3) : ["/ogrenci", "/ogrenci/plan", "/koc", "/kurum/uyeler", "/veli"];
(async () => {
  const b = await engine.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: W < 800 ? 844 : 900 } });
  let total = 0, full = 0, part = 0;
  for (const r of routes) {
    const p = await ctx.newPage();
    await p.goto(B + r, { waitUntil: "networkidle" });
    await p.waitForTimeout(200);
    const issues = [];
    for (let i = 0; i < 400; i++) {
      await p.keyboard.press(tabKey);
      const res = await p.evaluate(() => {
        const el = document.activeElement; if (!el || el === document.body) return null;
        if (el.dataset.fv) return { key: "TEKRAR" }; el.dataset.fv = "1";
        const r = el.getBoundingClientRect();
        const bars = [...document.querySelectorAll("header.sticky, nav.fixed")].map(x => x.getBoundingClientRect()).filter(x => x.height > 0);
        if (el.closest("header.sticky, nav.fixed")) return { key: el.outerHTML.slice(0, 80), ok: true };
        // Öğenin içinden 9 noktada en üstteki öğeye bak: öğenin kendisi/çocuğu değilse ve bir çubuğa aitse örtülü say
        const pts = []; for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.2, 0.5, 0.8]) pts.push([r.left + r.width * fx, r.top + r.height * fy]);
        let hidden = 0, inView = 0;
        for (const [x, y] of pts) { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) { hidden++; continue; } inView++; const t = document.elementFromPoint(x, y); if (t && !el.contains(t) && !t.contains(el) && t.closest("header.sticky, nav.fixed")) hidden++; }
        const frac = hidden / pts.length;
        return { key: el.outerHTML.slice(0, 80), frac, label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30) };
      });
      if (!res) continue;
      if (res.key === "TEKRAR") break;
      if (res.ok) continue;
      total++;
      if (res.frac >= 0.99) { full++; issues.push(`TAMAMEN ${res.label}`); } else if (res.frac > 0) { part++; issues.push(`kısmen %${Math.round(res.frac*100)} ${res.label}`); }
    }
    if (issues.length) console.log("==", r, issues.slice(0, 6).join(" | "));
    await p.close();
  }
  console.log(`odak: ${total}; tamamen örtülen: ${full}; kısmen: ${part}`);
  await b.close();
  process.exit(full ? 1 : 0);
})();
