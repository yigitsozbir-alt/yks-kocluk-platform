// Faz 1.3 — betikli INP (Interaction to Next Paint) ölçümü. Yalnızca Chromium (CPU yavaşlatma CDP ile yapılır).
// Sayfa normal yüklenir, sonra CPU 4× yavaşlatılır ve gerçek giriş olayları (Playwright → CDP Input) verilir.
// Event Timing API'si (PerformanceObserver type "event", durationThreshold 16) her etkileşimin süresini verir
// (giriş → işleyiciler → sonraki boyama). INP ≈ az etkileşimde en uzun etkileşim; kabul (K8): ≤ 200 ms.
// Senaryolar:
//   /ogrenci       — "tamamlandı olarak işaretle" düğmesine dokun/tıkla (aç-kapa, 6 kez)
//   /ogrenci/plan  — "Görev ekle" → formu doldur → "Ekle" (3 kez)
// Görünümler: 390×844 mobil (dokunma) ve 1440×900 masaüstü (tıklama), açık ve koyu tema.
// Her durum N kez, her seferinde yeni bir sekmede ölçülür. Bir koşunun INP'si o koşudaki en uzun etkileşimdir;
// sonuç koşuların p75'idir (LCP'deki gibi). Neden: bu sanal makinede aynı durumun tekrarları 1,5–4 kat oynayabiliyor
// (Faz 1.3 ölçümü); tek koşunun en kötüsü ölçümü değil gürültüyü gösterir. En kötü değer de raporlanır.
// Tam güncelleme (bilgi + güvenlik denetimi): görev işaretleme ve "Ekle"de depo güncellemesi bir React geçişidir
// (düğme iyimser durumla hemen tepki verir, sayfanın geri kalanı arka planda oluşturulur). INP yalnızca ilk boyamayı
// ölçer; bu yüzden test ayrıca girişten **sayfanın gerçekten güncellendiği ana** kadar geçen süreyi de ölçer:
//   işaretleme: <main> içinde, basılan düğmenin dışındaki son DOM değişikliği (satır, sayaçlar)
//   "Ekle"    : yeni görevin metnini taşıyan öğenin <main>'e eklenmesi
//   "Görev ekle" aç: panelde form alanlarının (ilk <input>) DOM'a girmesi (panel de geçişle açılır)
// Güncelleme hiç gelmezse ya da FULL_MAX'i (1000 ms) aşarsa test başarısız olur.
// Kullanım: BASE_URL=http://localhost:3100 node tests/inp.cjs [çıktı.json]   Ortam: CPU (4), INP_MAX (200), N (3), FULL_MAX (1000), ONLY (rota listesi)
const { engine, engineName } = require("./_engine.cjs");
const fs = require("fs");

if (engineName !== "chromium") {
  console.log(`motor: ${engineName} — bu test CDP gerektirir, yalnızca Chromium'da çalışır. SONUÇ: ATLANDI`);
  process.exit(0);
}
const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const CPU = +(process.env.CPU || 4);
const INP_MAX = +(process.env.INP_MAX || 200);
const N = Math.max(1, +(process.env.N || 3));
const FULL_MAX = +(process.env.FULL_MAX || 1000);
const p75 = (a) => [...a].sort((x, y) => x - y)[Math.ceil(0.75 * a.length) - 1];

function observe() {
  window.__ev = [];
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (e.interactionId) window.__ev.push({ id: e.interactionId, name: e.name, d: e.duration, start: e.startTime, ps: e.processingStart, pe: e.processingEnd });
  }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  // Tam güncelleme saati. el: basılan düğme (onun dışındaki son değişiklik sayılır); text: eklenmesi beklenen metin.
  //                      dialog: true ise panelin form alanlarıyla birlikte DOM'a girmesi beklenir.
  window.__arm = (el, text, dialog) => {
    window.__full = 0;
    if (window.__mo) window.__mo.disconnect();
    window.__mo = new MutationObserver((ms) => {
      if (dialog) {
        if (!window.__full && document.querySelector('[role="dialog"] input')) window.__full = performance.now();
        return;
      }
      for (const m of ms) {
        if (text) {
          if (!window.__full) for (const n of m.addedNodes) if ((n.textContent || "").includes(text)) window.__full = performance.now();
        } else if (!el.contains(m.target)) window.__full = performance.now();
      }
    });
    if (dialog) window.__mo.observe(document.body, { subtree: true, childList: true });
    else window.__mo.observe(document.querySelector("main"), { subtree: true, childList: true, characterData: true, attributes: true });
  };
}
// Etkileşim başına süre ve döküm. Bir dokunma/tıklama birden çok olay üretir (pointerdown, pointerup, click …);
// hepsi aynı interactionId'yi taşır. Etkileşimin süresi en uzun olayınkidir (INP tanımı). Döküm (Faz 1.3 düzeltmesi:
// yalnızca en uzun olaya bakmak yanıltıyordu, çünkü işleyici çoğu zaman başka bir olayda — ör. click — çalışır):
//   gecikme = ilk olayın işlenmeye başlaması − etkileşimin başı
//   işleme  = bütün olay işleyicilerinin toplamı (React'in eşzamanlı oluşturması dahil)
//   sunum   = son işleyicinin bitişi → sonraki kare (stil, yerleşim, boyama, birleştirme)
async function interactions(page, wantFull = false) {
  await page.waitForTimeout(400); // son boyamanın ölçüme girmesi için
  return page.evaluate((wantFull) => {
    const by = new Map();
    for (const e of window.__ev) by.set(e.id, [...(by.get(e.id) || []), e]);
    window.__ev = [];
    const full = window.__full || 0;
    if (window.__mo) window.__mo.disconnect();
    return [...by.values()].map((evs) => {
      const start = Math.min(...evs.map((e) => e.start));
      const end = Math.max(...evs.map((e) => e.start + e.d));
      const ms = Math.max(...evs.map((e) => e.d));
      const firstPs = Math.min(...evs.map((e) => e.ps));
      const lastPe = Math.max(...evs.map((e) => e.pe));
      const proc = evs.reduce((t, e) => t + (e.pe - e.ps), 0);
      const top = evs.reduce((a, e) => (e.pe - e.ps > a.pe - a.ps ? e : a), evs[0]);
      // full: girişten sayfanın güncellendiği ana. -1 = güncelleme gözlenmedi.
      return { event: top.name, events: evs.map((e) => e.name).join("+"), ms: Math.round(ms), delay: Math.round(firstPs - start), proc: Math.round(proc), present: Math.max(0, Math.round(end - lastPe)), ...(wantFull ? { full: full > start ? Math.round(full - start) : -1 } : {}) };
    });
  }, wantFull);
}

const SCENARIOS = {
  "/ogrenci": async (page, act) => {
    const res = [];
    for (let i = 0; i < 6; i++) {
      const btn = page.locator('main button[aria-pressed][aria-label*="olarak işaretle"]').first();
      await btn.evaluate((el) => window.__arm(el));
      await act(btn);
      await page.waitForTimeout(250);
      res.push(...(await interactions(page, true)).map((x) => ({ ...x, step: `görev aç/kapa #${i + 1}` })));
    }
    return res;
  },
  "/ogrenci/plan": async (page, act) => {
    const res = [];
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => window.__arm(null, null, true));
      await act(page.getByRole("button", { name: "Görev ekle" }).first());
      const dlg = page.getByRole("dialog");
      await dlg.getByRole("textbox", { name: "Konu", exact: true }).waitFor();
      res.push(...(await interactions(page, true)).map((x) => ({ ...x, step: `"Görev ekle" aç #${i + 1}` })));
      await dlg.getByRole("textbox", { name: "Konu", exact: true }).fill(`INP ölçüm görevi ${i + 1}`);
      await dlg.getByRole("textbox", { name: "Süre (dk)", exact: true }).fill("30");
      const qn = dlg.getByRole("textbox", { name: "Soru sayısı", exact: true });
      if (await qn.count()) await qn.fill("20");
      await interactions(page); // doldurma (fill) olayları ölçüme katılmaz
      await page.evaluate((t) => window.__arm(null, t), `INP ölçüm görevi ${i + 1}`);
      await act(dlg.getByRole("button", { name: "Ekle", exact: true }));
      await dlg.waitFor({ state: "detached", timeout: 10000 }).catch(() => {});
      res.push(...(await interactions(page, true)).map((x) => ({ ...x, step: `"Ekle" #${i + 1}` })));
    }
    return res;
  },
};

(async () => {
  const browser = await engine.launch();
  const rows = [];
  const fails = [];
  for (const theme of ["light", "dark"]) {
    for (const vp of [{ name: "390 mobil", width: 390, height: 844, mobile: true }, { name: "1440 masaüstü", width: 1440, height: 900, mobile: false }]) {
      for (const [route, scen] of Object.entries(SCENARIOS)) {
        if (process.env.ONLY && !process.env.ONLY.split(",").includes(route)) continue;
        const runs = [];
        for (let run = 0; run < N; run++) {
          const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme, isMobile: vp.mobile, hasTouch: vp.mobile });
          await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme);
          await ctx.addInitScript(observe);
          const page = await ctx.newPage();
          const errs = [];
          page.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
          await page.goto(B + route, { waitUntil: "load", timeout: 60000 });
          await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
          await page.waitForTimeout(500);
          await page.evaluate(() => (window.__ev = []));
          const cdp = await ctx.newCDPSession(page);
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
          const act = (loc) => (vp.mobile ? loc.tap() : loc.click());
          let list = [];
          try {
            list = await scen(page, act);
          } catch (e) {
            fails.push(`${theme} ${vp.name} ${route} #${run + 1}: senaryo tamamlanamadı — ${e.message.split("\n")[0].slice(0, 160)}`);
          }
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
          if (!list.length) fails.push(`${theme} ${vp.name} ${route} #${run + 1}: hiç etkileşim ölçülemedi`);
          for (const e of errs) fails.push(`${theme} ${vp.name} ${route} #${run + 1}: sayfa hatası — ${e}`);
          runs.push({ inp: list.length ? Math.max(...list.map((x) => x.ms)) : 0, list });
          await ctx.close();
        }
        const inps = runs.map((r) => r.inp);
        const inp = p75(inps);
        const worstRun = runs.reduce((a, r) => (r.inp > a.inp ? r : a), runs[0]);
        const top = [...worstRun.list].sort((a, b) => b.ms - a.ms)[0];
        const fulls = runs.flatMap((r) => r.list.filter((x) => x.full !== undefined).map((x) => x.full));
        const missing = fulls.filter((x) => x < 0).length;
        const okFulls = fulls.filter((x) => x >= 0).sort((a, b) => a - b);
        const full = { n: fulls.length, missing, median: okFulls.length ? okFulls[Math.floor((okFulls.length - 1) / 2)] : null, max: okFulls.length ? okFulls[okFulls.length - 1] : null };
        rows.push({ theme, viewport: vp.name, route, runs: inps, inp, max: Math.max(...inps), interactions: runs.reduce((t, r) => t + r.list.length, 0), worst: top, full, list: runs.map((r) => r.list) });
        if (inp > INP_MAX) fails.push(`${theme} ${vp.name} ${route}: INP p75 ${inp} ms > ${INP_MAX} ms (koşular ${inps.join(", ")}; en uzun: ${top?.step})`);
        if (missing) fails.push(`${theme} ${vp.name} ${route}: ${missing} etkileşimde sayfa güncellenmedi (tam güncelleme gözlenmedi)`);
        if (full.max !== null && full.max > FULL_MAX) fails.push(`${theme} ${vp.name} ${route}: tam güncelleme en çok ${full.max} ms > ${FULL_MAX} ms`);
        if (!fulls.length) fails.push(`${theme} ${vp.name} ${route}: tam güncelleme ölçülemedi`);
      }
    }
  }
  await browser.close();
  console.log(`motor: chromium · CPU ${CPU}× yavaşlatma · sınır ${INP_MAX} ms (koşuların p75'i) · durum başına ${N} koşu · tam güncelleme sınırı ${FULL_MAX} ms`);
  for (const r of rows) {
    const top = r.worst;
    console.log(`${(r.theme === "light" ? "açık" : "koyu").padEnd(5)} ${r.viewport.padEnd(14)} ${r.route.padEnd(14)} ${String(r.interactions).padStart(3)} etkileşim · INP p75 ${String(r.inp).padStart(4)} ms · koşular ${r.runs.join("/")}${top ? ` · en kötü: ${top.step} (gecikme ${top.delay} · işleme ${top.proc} [${top.event}] · sunum ${top.present})` : ""} · tam güncelleme ortanca ${r.full.median} / en çok ${r.full.max} ms (${r.full.n} ölçüm)`);
  }
  if (out) fs.writeFileSync(out, JSON.stringify({ base: B, cpu: CPU, limit: INP_MAX, fullLimit: FULL_MAX, n: N, rows, fails }, null, 1));
  if (fails.length) {
    fails.slice(0, 20).forEach((f) => console.log("  ✗ " + f));
    console.log("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  console.log("SONUÇ: GEÇTİ");
})();
