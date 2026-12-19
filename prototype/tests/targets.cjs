// WCAG 2.5.8 aralık istisnası: 24 px'ten küçük hedefin merkezindeki 24 px çaplı daire başka bir hedefle
// veya başka küçük hedefin dairesiyle kesişiyor mu? 390 px telefon görünümünde ölçer.
// Kullanım: node tests/targets.cjs <rota ...>
const { engine } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const B = process.env.BASE_URL || "http://localhost:3000";
const routes = process.argv.length > 2 ? process.argv.slice(2) : ["/giris", "/kayit/ogrenci", "/ogrenci", "/kurum", "/veli"];
(async () => {
  const b = await engine.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  let total = 0, clash = 0;
  for (const r of routes) {
    const p = await ctx.newPage();
    await p.goto(B + r, { waitUntil: "networkidle" });
    await p.waitForTimeout(200);
    const out = await p.evaluate(() => {
      const sel = "a, button, [role=button], [role=switch], [role=checkbox], [role=radio], [role=tab], input:not([type=hidden]), select, textarea";
      const all = [...document.querySelectorAll(sel)].filter(el => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && !el.closest("[aria-hidden=true], .sr-only") && !(el.tagName === "SELECT" && b.width < 2); });
      const small = all.filter(el => { const b = el.getBoundingClientRect(); return (b.width < 24 || b.height < 24) && !el.closest("p, li > span") ; });
      const dist = (cx, cy, b) => { const dx = Math.max(b.left - cx, 0, cx - b.right); const dy = Math.max(b.top - cy, 0, cy - b.bottom); return Math.hypot(dx, dy); };
      const res = [];
      for (const a of small) {
        const ab = a.getBoundingClientRect(); const cx = (ab.left + ab.right) / 2, cy = (ab.top + ab.bottom) / 2;
        const bad = all.filter(o => o !== a && !o.contains(a) && !a.contains(o)).find(o => {
          const ob = o.getBoundingClientRect();
          if (small.includes(o)) { const ox = (ob.left + ob.right) / 2, oy = (ob.top + ob.bottom) / 2; return Math.hypot(cx - ox, cy - oy) < 24; }
          return dist(cx, cy, ob) < 12;
        });
        res.push(`${bad ? "KESİŞİYOR" : "uygun    "} ${a.tagName.toLowerCase()} "${(a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 28)}" ${Math.round(ab.width)}x${Math.round(ab.height)}${bad ? " ↔ " + bad.tagName.toLowerCase() + ' "' + (bad.getAttribute("aria-label") || bad.textContent || "").trim().slice(0, 24) + '"' : ""}`);
      }
      return res;
    });
    console.log("==", r); out.forEach(x => console.log("  ", x));
    total += out.length; clash += out.filter(x => x.startsWith("KESİŞİYOR")).length;
    await p.close();
  }
  await b.close();
  // Çıkış kodu: 24 px altı bir hedef komşusuyla kesişiyorsa 1 (run-all.mjs durumu çıkış kodundan okur).
  console.log(`24 px altı hedef: ${total}; kesişen: ${clash}`);
  console.log(`SONUÇ: ${clash ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = clash ? 1 : 0;
})();
