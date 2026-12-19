// Faz 1.3 — ağ ve CPU kısıtlamalı yükleme testi: hydration hatası, LCP ve CLS.
// Yalnızca Chromium: kısıtlama Chrome DevTools Protokolü (CDP) ile yapılır; WebKit ve Firefox'ta bu test atlanır.
//
// Profil (PROFILE): "yavas-4g" (varsayılan; Lighthouse mobil profilinden türetildi: 562,5 ms gidiş-dönüş, 1,6 Mbit/s × 0,9 indirme,
// 750 kbit/s × 0,9 yükleme, 4× CPU yavaşlatma), "hizli-4g" (165 ms, 9 Mbit/s × 0,9, 4× CPU), "yavas-3g" (2 s, 400 kbit/s, 6× CPU).
// Her yükleme yeni ve boş önbellekli bir tarayıcı bağlamında, 390×844 mobil görünümde yapılır.
// Kabul (K8): her rota için LCP p75 ≤ 2500 ms, CLS ≤ 0,1, konsol/sayfa hatası 0, hydration tamam.
// Sınırlar: yerel sunucuda TLS el sıkışması, CDN ve sıkıştırma farkları yoktur; gerçek ağ ölçümü yayın ortamında yapılmalıdır.
//
// Kullanım: BASE_URL=http://localhost:3100 node tests/network.cjs [çıktı.json]
// Ortam: PROFILE, N (rota × tema başına tekrar, varsayılan 3), C (eşzamanlı sekme, varsayılan 1 — CPU yarışını önler),
//        ONLY (virgüllü rota listesi), THEMES (light,dark), LCP_MAX (2500), CLS_MAX (0.1)
const { engine, engineName } = require("./_engine.cjs");
const fs = require("fs");

if (engineName !== "chromium") {
  console.log(`motor: ${engineName} — bu test CDP gerektirir, yalnızca Chromium'da çalışır. SONUÇ: ATLANDI`);
  process.exit(0);
}
const B = process.env.BASE_URL || "http://localhost:3000";
// Statik önizleme çıktısında (STATIK=1) kanonik adres sonda "/" taşır (trailingSlash). "/"siz istek bir yönlendirme,
// yani bir gidiş-dönüş fazlası öder (yavaş 4G profilinde ≈ 570 ms). Uygulamanın kendi bağlantıları "/" ile bittiği için
// ölçüm kanonik adresle yapılır; "/"siz adresin yönlendirildiğini preview.cjs ve crawl.cjs ayrıca dener.
const STATIK = process.env.STATIK === "1";
const canon = (r) => {
  if (!STATIK) return r;
  const [p, q] = r.split("?");
  return (p.endsWith("/") ? p : p + "/") + (q ? "?" + q : "");
};
const out = process.argv[2];
const ROUTES = process.env.ONLY
  ? process.env.ONLY.split(",")
  : ["/", "/fiyatlandirma", "/tasarim", "/giris", "/kayit/ogrenci", "/ogrenci", "/ogrenci/plan", "/koc", "/koc/ogrenciler/elif", "/kurum", "/veli"];
const THEMES = (process.env.THEMES || "light,dark").split(",");
const N = +(process.env.N || 3);
const C = +(process.env.C || 1);
const LCP_MAX = +(process.env.LCP_MAX || 2500);
const CLS_MAX = +(process.env.CLS_MAX || 0.1);
const kb = (kbps) => (kbps * 1000) / 8;
const PROFILES = {
  "yavas-4g": { latency: 562.5, downloadThroughput: kb(1600 * 0.9), uploadThroughput: kb(750 * 0.9), cpu: 4 },
  "hizli-4g": { latency: 165, downloadThroughput: kb(9000 * 0.9), uploadThroughput: kb(1500 * 0.9), cpu: 4 },
  "yavas-3g": { latency: 2000, downloadThroughput: kb(500 * 0.8), uploadThroughput: kb(500 * 0.8), cpu: 6 },
};
const PNAME = process.env.PROFILE || "yavas-4g";
const P = PROFILES[PNAME];
if (!P) throw new Error(`PROFILE bilinmiyor: ${PNAME} (seçenekler: ${Object.keys(PROFILES).join(", ")})`);

// Sayfa içinde: LCP (son aday) ve CLS (web-vitals tanımı: 1 s aralıklı, en çok 5 s'lik oturum pencerelerinin en büyüğü).
function observers(theme) {
  localStorage.setItem("yks2-tema", theme);
  const m = (window.__m = { lcp: 0, lcpEl: "", cls: 0, fcp: 0 });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      m.lcp = e.startTime;
      const el = e.element;
      m.lcpEl = el ? el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (e.url ? " " + e.url.split("/").pop() : "") : e.url || "?";
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
  let win = 0, first = 0, last = 0;
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.hadRecentInput) continue;
      if (win && e.startTime - last < 1000 && e.startTime - first < 5000) win += e.value;
      else { win = e.value; first = e.startTime; }
      last = e.startTime;
      m.cls = Math.max(m.cls, win);
    }
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (e.name === "first-contentful-paint") m.fcp = e.startTime;
  }).observe({ type: "paint", buffered: true });
}

const p75 = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(0.75 * s.length) - 1)];
};

(async () => {
  const browser = await engine.launch();
  const jobs = [];
  for (let i = 0; i < N; i++) for (const t of THEMES) for (const r of ROUTES) jobs.push({ i, t, r });
  const rows = [];
  async function run(j) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: j.t, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await ctx.addInitScript(observers, j.t);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: P.latency, downloadThroughput: P.downloadThroughput, uploadThroughput: P.uploadThroughput });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: P.cpu });
    let bytes = 0;
    cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength || 0));
    const fonts = [];
    page.on("requestfinished", (rq) => {
      if (/\.woff2(\?|$)/.test(rq.url())) fonts.push({ file: rq.url().split("/").pop(), end: Math.round(rq.timing().responseEnd) });
    });
    const errs = [];
    page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 200)));
    page.on("console", (m) => m.type() === "error" && errs.push("console: " + m.text().slice(0, 200)));
    let navErr = null;
    try {
      await page.goto(B + canon(j.r), { waitUntil: "load", timeout: 120000 });
    } catch (e) {
      navErr = e.message.slice(0, 160);
    }
    await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const hydrated = await page
      .evaluate(() => Object.keys(document.body).some((k) => k.startsWith("__reactFiber") || k.startsWith("__reactContainer")) || Object.keys(document.querySelector("main, body > div") || {}).some((k) => k.startsWith("__reactFiber")))
      .catch(() => false);
    if (!hydrated) errs.push("hydration tamamlanmadı");
    const m = await page.evaluate(() => window.__m).catch(() => ({}));
    const ttfb = await page.evaluate(() => performance.getEntriesByType("navigation")[0]?.responseStart || 0).catch(() => 0);
    rows.push({ ...j, navErr, hydrated, ttfb: Math.round(ttfb), fcp: Math.round(m.fcp || 0), lcp: Math.round(m.lcp || 0), lcpEl: m.lcpEl, cls: +(m.cls || 0).toFixed(4), kb: Math.round(bytes / 1024), fonts, errs });
    await ctx.close();
  }
  const q = [...jobs];
  const st = Date.now();
  await Promise.all(Array.from({ length: C }, async () => { while (q.length) await run(q.shift()); }));
  await browser.close();

  const fails = [];
  const perRoute = ROUTES.map((r) => {
    const rs = rows.filter((x) => x.r === r);
    const o = {
      route: r,
      n: rs.length,
      lcpP75: p75(rs.map((x) => x.lcp)),
      lcpMax: Math.max(...rs.map((x) => x.lcp)),
      fcpP75: p75(rs.map((x) => x.fcp)),
      ttfbP75: p75(rs.map((x) => x.ttfb)),
      clsMax: Math.max(...rs.map((x) => x.cls)),
      kb: p75(rs.map((x) => x.kb)),
      lcpEl: [...new Set(rs.map((x) => x.lcpEl))].join(" | "),
      errors: rs.reduce((a, x) => a + x.errs.length + (x.navErr ? 1 : 0), 0),
    };
    if (!(o.lcpP75 > 0)) fails.push(`${r}: LCP ölçülemedi`);
    else if (o.lcpP75 > LCP_MAX) fails.push(`${r}: LCP p75 ${o.lcpP75} ms > ${LCP_MAX} ms`);
    if (o.clsMax > CLS_MAX) fails.push(`${r}: CLS ${o.clsMax} > ${CLS_MAX}`);
    for (const x of rs) {
      if (x.navErr) fails.push(`${r} (${x.t}): gezinme hatası — ${x.navErr}`);
      for (const e of x.errs) fails.push(`${r} (${x.t}): ${e}`);
    }
    return o;
  });

  console.log(`motor: chromium · profil: ${PNAME} (gecikme ${P.latency} ms, indirme ${Math.round((P.downloadThroughput * 8) / 1000)} kbit/s, CPU ${P.cpu}×) · ${rows.length} yükleme · ${Math.round((Date.now() - st) / 1000)} s${STATIK ? " · statik çıktı: kanonik adresler (sonda /)" : ""}`);
  console.log("rota".padEnd(24) + "LCP p75  LCP en çok  FCP p75  TTFB p75  CLS en çok  aktarım  hata  LCP öğesi");
  for (const o of perRoute) {
    console.log(
      o.route.padEnd(24) +
        `${o.lcpP75}`.padStart(7) + " " + `${o.lcpMax}`.padStart(11) + " " + `${o.fcpP75}`.padStart(8) + " " + `${o.ttfbP75}`.padStart(9) + " " +
        `${o.clsMax}`.padStart(11) + " " + `${o.kb} KB`.padStart(8) + " " + `${o.errors}`.padStart(5) + "  " + o.lcpEl.slice(0, 60),
    );
  }
  if (out) fs.writeFileSync(out, JSON.stringify({ base: B, profile: PNAME, conditions: P, n: N, themes: THEMES, limits: { LCP_MAX, CLS_MAX }, perRoute, fails, rows }, null, 1));
  if (fails.length) {
    [...new Set(fails)].slice(0, 25).forEach((f) => console.log("  ✗ " + f));
    console.log("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  console.log("SONUÇ: GEÇTİ");
})();
