// Önizleme hazırlığı (P1) denetimleri:
//   1. Önizleme şeridi her adreste, üç genişlikte: tek tane, en üstte, örtülmemiş, taşmıyor, odaklanabilir öğe içermiyor.
//   2. Her adres arama motorlarına kapalı (`noindex` etiketi). STATIK=1 ise yanıt başlıkları da aranır: X-Robots-Tag,
//      Permissions-Policy ve CSP. Hiçbir adres CSP'ye aykırı kaynak yüklemez.
//   3. Koç öğrenci ayrıntısında `?sekme=` artık istemcide okunuyor: doğrudan adresle ve uygulama içi bağlantıyla doğru sekme açılır.
//   4. Herkese açık sayfalarda mobil menü, üst çubuğun hemen altından başlar (sayfa başında ve kaydırıldıktan sonra).
//   5. Hiçbir istek 400 ve üzeri durumla dönmez (bilerek açılan /olmayan-sayfa dışında); uygulama içi geçiş tam sayfa yenilemesi yapmaz.
// Kullanım:
//   BASE_URL=http://localhost:3100 node tests/preview.cjs [çıktı.json]              → normal derleme (next start)
//   STATIK=1 BASE_URL=http://localhost:3400 node tests/preview.cjs [çıktı.json]     → statik çıktı (npm run onizleme:sun)
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");

const B = process.env.BASE_URL || "http://localhost:3000";
const STATIK = process.env.STATIK === "1";
const out = process.argv[2];
const ROUTES = eval(fs.readFileSync(path.join(__dirname, "crawl.cjs"), "utf8").match(/const ROUTES = (\[[\s\S]*?\]);/)[1]);
const TEXT = fs.readFileSync(path.join(__dirname, "..", "src", "components", "shell", "preview-strip.tsx"), "utf8").match(/PREVIEW_STRIP_TEXT = "([^"]+)"/)[1];
const WIDTHS = [320, 390, 1440];
const MAX_H = { 320: 100, 390: 80, 1440: 44 }; // şerit en çok: 320'de 4 satır, 390'da 3 satır, 1440'ta 1 satır
const NOT_FOUND = "/olmayan-sayfa";
const norm = (u) => new URL(u).pathname.replace(/\/$/, "") || "/";

(async () => {
  const browser = await engine.launch();
  const fails = [];
  const rows = [];
  const bad = []; // 400+ yanıtlar
  const heights = {};

  // --- 1, 2, 5: şerit ve noindex ---------------------------------------------------------------
  for (const width of WIDTHS) {
    const ctx = await browser.newContext(contextOptions({ viewport: { width, height: width < 800 ? 844 : 900 }, colorScheme: "light", deviceScaleFactor: 1 }));
    // CSP aykırılıkları (raporlama kipinde de olay üretir): yükleme sırasında kaçmasın diye sayfa betiklerinden önce dinlenir.
    await ctx.addInitScript(() => {
      window.__csp = [];
      document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.effectiveDirective} ${e.blockedURI}`));
    });
    const page = await ctx.newPage();
    let current = "";
    page.on("response", (r) => {
      if (r.status() >= 400 && !(current === NOT_FOUND && norm(r.url()) === NOT_FOUND)) bad.push(`${current} @${width}: ${r.status()} ${r.url().replace(B, "")}`);
    });
    for (const r of ROUTES) {
      current = r;
      const resp = await page.goto(B + r, { waitUntil: "load", timeout: 60000 });
      await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
      // Yazışma sayfaları telefonda en son mesaja kaydırılarak açılır; şerit belgenin başında ölçülür.
      const scrolledOnLoad = await page.evaluate(() => {
        const y = Math.round(window.scrollY);
        if (y) window.scrollTo(0, 0);
        return y;
      });
      const info = await page.evaluate((TEXT) => {
        const all = document.querySelectorAll("[data-preview-strip]");
        const el = all[0];
        if (!el) return { count: 0 };
        const b = el.getBoundingClientRect();
        const top = document.elementFromPoint(Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2));
        const robots = document.querySelector('meta[name="robots"]');
        return {
          count: all.length,
          y: Math.round(b.top + window.scrollY),
          h: Math.round(b.height),
          left: Math.round(b.left),
          right: Math.round(b.right),
          vw: document.documentElement.clientWidth,
          covered: !(top && el.contains(top)),
          text: el.textContent.replace(/\s+/g, " ").trim(),
          hasText: el.textContent.includes("Önizleme.") && el.textContent.replace(/\s+/g, " ").includes(TEXT),
          focusables: el.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])').length,
          inner: (() => {
            const p = el.querySelector("p");
            return p ? p.scrollWidth - p.clientWidth : 0;
          })(),
          role: el.getAttribute("role"),
          label: el.getAttribute("aria-label"),
          robots: robots ? robots.getAttribute("content") : null,
          csp: [...new Set(window.__csp)],
        };
      }, TEXT);
      const tag = `${r} @${width}`;
      const headers = resp ? resp.headers() : {};
      const header = headers["x-robots-tag"] || null;
      rows.push({ route: r, width, status: resp ? resp.status() : null, header, scrolledOnLoad, ...info });
      if (info.count !== 1) {
        fails.push(`${tag}: şerit sayısı ${info.count} (1 olmalı)`);
        continue;
      }
      heights[width] = Math.max(heights[width] || 0, info.h);
      if (info.y > 1) fails.push(`${tag}: şerit sayfanın en üstünde değil (y=${info.y})`);
      if (info.h < 20 || info.h > MAX_H[width]) fails.push(`${tag}: şerit yüksekliği ${info.h}px (beklenen 20–${MAX_H[width]})`);
      if (info.right > info.vw + 1 || info.left < -1 || info.inner > 1) fails.push(`${tag}: şerit taşıyor (sol ${info.left}, sağ ${info.right}, görünüm ${info.vw}, iç taşma ${info.inner})`);
      if (info.covered) fails.push(`${tag}: şeridin üstü başka bir öğeyle örtülü`);
      if (!info.hasText) fails.push(`${tag}: şerit metni beklenen cümleyi içermiyor: "${info.text}"`);
      if (info.focusables) fails.push(`${tag}: şeritte ${info.focusables} odaklanabilir öğe var (0 olmalı)`);
      if (info.role !== "note" || !info.label) fails.push(`${tag}: şeridin rolü/adı eksik (role=${info.role}, aria-label=${info.label})`);
      if (!info.robots || !/noindex/.test(info.robots)) fails.push(`${tag}: noindex etiketi yok (robots="${info.robots}")`);
      if (STATIK && (!header || !/noindex/.test(header))) fails.push(`${tag}: X-Robots-Tag başlığı yok (statik çıktı)`);
      if (STATIK && !/camera=\(\)/.test(headers["permissions-policy"] || "")) fails.push(`${tag}: Permissions-Policy başlığı yok (statik çıktı)`);
      if (STATIK && !/default-src 'self'/.test(headers["content-security-policy-report-only"] || headers["content-security-policy"] || "")) fails.push(`${tag}: CSP başlığı yok (statik çıktı)`);
      if (info.csp.length) fails.push(`${tag}: CSP'ye aykırı ${info.csp.length} kaynak: ${info.csp.slice(0, 3).join(", ")}`);
      if (STATIK && r === NOT_FOUND && resp.status() !== 404) fails.push(`${tag}: durum ${resp.status()} (404 olmalı)`);
    }
    await ctx.close();
  }

  // --- 3: ?sekme= ------------------------------------------------------------------------------
  const selectedTab = (p) => p.evaluate(() => (document.querySelector('[role="tab"][aria-selected="true"]') || {}).textContent || null);
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on("response", (r) => r.status() >= 400 && bad.push(`sekme: ${r.status()} ${r.url().replace(B, "")}`));
    // doğrudan adres
    for (const [q, label] of [["", "Özet"], ["?sekme=plan", "Plan"], ["?sekme=denemeler", "Denemeler"], ["?sekme=yok", "Özet"]]) {
      await page.goto(`${B}/koc/ogrenciler/elif${q}`, { waitUntil: "load" });
      const ok = await page
        .waitForFunction((l) => ((document.querySelector('[role="tab"][aria-selected="true"]') || {}).textContent || "").trim() === l, label, { timeout: 8000 })
        .then(() => true)
        .catch(() => false);
      if (!ok) fails.push(`sekme: /koc/ogrenciler/elif${q} → seçili sekme "${await selectedTab(page)}" (beklenen "${label}")`);
    }
    // uygulama içi bağlantı: koç ana ekranındaki "?sekme=plan" bağlantısı tam sayfa yenilemesi yapmadan Plan sekmesini açar
    await page.goto(`${B}/koc`, { waitUntil: "load" });
    await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => (window.__ayniBelge = true));
    const link = page.locator('a[href*="sekme=plan"]').first();
    if (!(await link.count())) {
      // bağlantı önizleme panelinde; bir satır seçilince görünür
      await page.locator("table tbody tr").first().click().catch(() => {});
    }
    if (await link.count()) {
      await link.click();
      const ok = await page
        .waitForFunction(() => /\/koc\/ogrenciler\//.test(location.pathname) && ((document.querySelector('[role="tab"][aria-selected="true"]') || {}).textContent || "").trim() === "Plan", null, { timeout: 8000 })
        .then(() => true)
        .catch(() => false);
      if (!ok) fails.push(`sekme: /koc → "?sekme=plan" bağlantısı Plan sekmesini açmadı (seçili: "${await selectedTab(page)}", adres ${page.url().replace(B, "")})`);
      else if (!(await page.evaluate(() => window.__ayniBelge === true))) fails.push("sekme: uygulama içi geçiş tam sayfa yenilemesi yaptı (istemci gezinmesi bekleniyordu)");
    } else {
      fails.push('sekme: /koc üzerinde "?sekme=plan" bağlantısı bulunamadı');
    }
    await ctx.close();
  }

  // --- 4: mobil menü konumu --------------------------------------------------------------------
  {
    const ctx = await browser.newContext(contextOptions({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
    const page = await ctx.newPage();
    for (const scroll of [0, 400]) {
      await page.goto(`${B}/`, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
      await page.evaluate((y) => window.scrollTo(0, y), scroll);
      await page.waitForTimeout(150);
      // Parmakla dokunma: Playwright'ın click() çağrısı yapışkan üst çubuktaki düğme için sayfayı başa kaydırıyor
      // (araç davranışı; gerçek dokunmada ve DOM tıklamasında kaydırma olmuyor), bu yüzden dokunma kullanılır.
      const bb = await page.locator('button[aria-controls="mobil-menu"]').boundingBox();
      await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await page.locator("#mobil-menu").waitFor({ timeout: 5000 });
      await page.waitForTimeout(150);
      const m = await page.evaluate(() => {
        const h = document.querySelector("header").getBoundingClientRect();
        const el = document.getElementById("mobil-menu");
        const menu = el.getBoundingClientRect();
        const link = el.querySelector("a[href]");
        const lb = link.getBoundingClientRect();
        const hit = document.elementFromPoint(Math.round(lb.left + lb.width / 2), Math.round(lb.top + lb.height / 2));
        return {
          scrollY: Math.round(window.scrollY),
          headerBottom: Math.round(h.bottom),
          menuTop: Math.round(menu.top),
          menuBottom: Math.round(menu.bottom),
          vh: window.innerHeight,
          links: el.querySelectorAll("a[href]").length,
          firstLinkHit: !!(hit && link.contains(hit)),
        };
      });
      const tag = `mobil menü (kaydırma ${scroll})`;
      if (Math.abs(m.scrollY - scroll) > 1) fails.push(`${tag}: menü açılınca sayfa kaydı (${scroll} → ${m.scrollY})`);
      if (Math.abs(m.menuTop - m.headerBottom) > 1) fails.push(`${tag}: menü üstü ${m.menuTop}, üst çubuk altı ${m.headerBottom} (eşit olmalı)`);
      if (Math.abs(m.menuBottom - m.vh) > 1) fails.push(`${tag}: menü altı ${m.menuBottom}, görünüm ${m.vh}`);
      if (m.menuBottom - m.menuTop < 400) fails.push(`${tag}: menü yüksekliği ${m.menuBottom - m.menuTop}px (en az 400 beklenir)`);
      if (m.links < 5 || !m.firstLinkHit) fails.push(`${tag}: menü bağlantıları görünmüyor ya da tıklanamıyor (bağlantı ${m.links}, ilk bağlantı erişilebilir: ${m.firstLinkHit})`);
      // Escape menüyü kapatır
      await page.keyboard.press("Escape");
      const closed = await page.locator("#mobil-menu").waitFor({ state: "detached", timeout: 3000 }).then(() => true).catch(() => false);
      if (!closed) fails.push(`${tag}: Escape menüyü kapatmadı`);
      rows.push({ check: "mobil-menu", scroll, ...m, closed });
    }
    await ctx.close();
  }

  await browser.close();
  for (const b of [...new Set(bad)]) fails.push(`başarısız istek: ${b}`);

  console.log(`motor: ${engineName} · ${STATIK ? "statik çıktı" : "uygulama sunucusu"} · ${B}`);
  console.log(`${ROUTES.length} adres × ${WIDTHS.length} genişlik = ${ROUTES.length * WIDTHS.length} yükleme`);
  console.log(`şerit en çok: ${WIDTHS.map((w) => `${w}px → ${heights[w]}px`).join(", ")}`);
  console.log(`noindex etiketi: ${rows.filter((x) => x.route && x.robots && /noindex/.test(x.robots)).length}/${ROUTES.length * WIDTHS.length}` + (STATIK ? ` · X-Robots-Tag: ${rows.filter((x) => x.route && x.header && /noindex/.test(x.header)).length}/${ROUTES.length * WIDTHS.length}` : ""));
  const scrolled = [...new Set(rows.filter((x) => x.route && x.scrolledOnLoad).map((x) => x.route))];
  console.log(`açılışta kaydırılan (şerit ilk ekranda görünmeyen) adres: ${scrolled.length}${scrolled.length ? " → " + scrolled.join(", ") : ""}`);
  const mm = rows.filter((x) => x.check === "mobil-menu");
  console.log(`mobil menü: ${mm.map((x) => `kaydırma ${x.scroll} → üst ${x.menuTop}, alt ${x.menuBottom}, bağlantı ${x.links}`).join("; ")}`);
  console.log(`400+ yanıt (bilerek açılan 404 dışında): ${new Set(bad).size}`);
  if (out) fs.writeFileSync(out, JSON.stringify({ engine: engineName, statik: STATIK, base: B, heights, rows, fails }, null, 1));
  if (fails.length) {
    fails.slice(0, 60).forEach((f) => console.log("  ✗ " + f));
    if (fails.length > 60) console.log(`  … ve ${fails.length - 60} sorun daha`);
    console.log("SONUÇ: BAŞARISIZ");
    process.exit(1);
  }
  console.log("SONUÇ: GEÇTİ");
})().catch((e) => {
  console.error(e);
  console.log("SONUÇ: BAŞARISIZ (betik hatası)");
  process.exit(1);
});
