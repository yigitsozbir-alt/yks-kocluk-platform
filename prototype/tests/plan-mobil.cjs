// Koç Plan ekranı, telefon ve masaüstü: "Dosyadan program yükle" penceresinin telefon düzeni ve plan kartlarının ayrıntısı.
//   M) Pencere. Telefonda (393×695: iPhone 16 Safari'nin görünür alanı; 375×667: iPhone SE) ekranın altına yaslı, tam
//      genişlikte çekmece: başlık ve alt bölüm sabit, yalnızca orta içerik kayar; gövde görünümün en az %70'i; ilk ekranda
//      önizleme satırı görünür; alt düğmeler 44 px ve görünür alanda; alt bölümün dolgusu alt güvenli alanı
//      (env(safe-area-inset-bottom)) gözetir; yatay taşma yok; gerçek dokunmatik kaydırma (CDP dokunma olayları) gövdeyi
//      kaydırır, sayfayı kaydırmaz; açıklama gövdenin başında görünür ve ekran okuyucuya pencerenin açıklaması olarak kalır.
//      Masaüstünde (1440×900) pencere öncekiyle aynı: ortada, 42rem, köşeler yuvarlak, başlık 79 px, alt bölüm 101 px.
//      Uyarılar ilgili alanın yanında: sütun uyarısı eşleşme bloğunun içinde; "Kontrol etmen gerekenler" kutusu yok;
//      telefonda eşleşme satırında sütun adı ile seçim kutusu yan yana.
//   C) Kartlar. Kartın her yeri ayrıntıyı açar. Bekleyen koç görevi: "Görevi düzenle" formu açar, kayıt kartı günceller;
//      "Görevi sil" onay ister, "Vazgeç" görevi bırakır, onay siler. Öğrencinin işaretlediği görev ve öğrencinin kendi
//      görevi salt okunur; koçta durum (tamamlanma) denetimi yoktur. Tablo görünümündeki satır da ayrıntıyı açar.
//      Telefonda ayrıntı düğmeleri ve taslak düğmeleri 44 px. Ayrıntı ve onay penceresinde axe (WCAG 2.2 AA) ihlali yok.
//   K) Öğrencinin kaydı korunur. Kısmen işaretlenmiş koç görevi düzenlenir: gün, ders ve tür kilitli (neden alanın altında),
//      soru sayısı azaltılamaz (engellenir, form açık kalır), kaydı koruyan düzenleme kaydedilir ve sonuç, süre, not aynen
//      kalır. Kaydı olan görev silinmez: "Plandan kaldır" onay ister, görev "Plandan kaldırılanlar" listesine geçer, oradan
//      "Plana geri al" ile döner. Öğrenci panelinde (aynı oturum, bağlam seçici) görev "Koçunun plandan kaldırdığı
//      görevler" altında kaydıyla görünür. Taslak çöp kutusu (gün kartı ve tablo) onay penceresi açar.
//      Kaldırılan görev koçun haftalık sayılarından (görev, çalışma süresi, çözülen soru) ve öğrencinin gün sayısından düşer.
//   A) Atlandı: öğrencinin "Atlandı" işaretleyip not yazdığı koç görevi düzenlenir (gün, ders, tür kilitli; süre değişir),
//      not ve durum korunur; silinmez, plandan kaldırılır.
//   B) Telefonda bildirimler alt işlem alanlarının üstünde: açık çekmecenin alt düğmeleri, "Görev ekle", alt sekmeler.
//   Z) Dış istek yok, GET dışında istek yok, sayfa hatası yok.
// Veriler sentetiktir (örnek öğrenci, tests/fixtures/odev/). Gerçek bir iPhone'da Safari testi DEĞİLDİR: Chromium emülasyonudur.
// Kullanım: BASE_URL=http://localhost:3100 node tests/plan-mobil.cjs [çıktı.json]   (STATIK=1: statik çıktı)
//           PLAN_GORUNTU=<klasör> verilirse durumların ekran görüntüleri oraya yazılır.
const fs = require("fs");
const path = require("path");
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];
const SHOTS = process.env.PLAN_GORUNTU || "";
const FX = path.join(__dirname, "fixtures", "odev");
const AXE = path.join(__dirname, "..", "node_modules", "axe-core", "axe.min.js");

const VIEWPORTS = [
  { name: "393×695 telefon", width: 393, height: 695, mobile: true, minRows: 2 },
  { name: "375×667 telefon", width: 375, height: 667, mobile: true, minRows: 1 },
  { name: "1440×900 masaüstü", width: 1440, height: 900, mobile: false, minRows: 4 },
];
const canon = (r) => {
  if (!STATIK) return r;
  const [p, q] = r.split("?");
  return (p.endsWith("/") ? p : p + "/") + (q ? "?" + q : "");
};
const results = [];

async function scenario(vp) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: "light" }));
  const page = await ctx.newPage();
  const errors = [];
  const external = [];
  const nonGet = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && errors.push(m.text().slice(0, 160)));
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  ctx.on("request", (r) => {
    const u = r.url();
    if (r.method() !== "GET") nonGet.push(`${r.method()} ${u}`);
    if (!u.startsWith(B) && !/^(data|blob):/.test(u)) external.push(u);
  });

  const ok = (name, pass, detail = "") => {
    results.push({ viewport: vp.name, name, pass: !!pass, detail: pass ? "" : String(detail) });
    console.log(`${pass ? "  ✓" : "  ✗"} ${vp.name} · ${name}${pass ? "" : " — " + detail}`);
  };
  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      ok(name, false, e.message.split("\n")[0].slice(0, 200));
      await shot("hata-" + name.split(" ")[0]).catch(() => {});
      await page.keyboard.press("Escape").catch(() => {});
      await page.keyboard.press("Escape").catch(() => {});
    }
  };
  const act = (loc) => (vp.mobile ? loc.tap() : loc.click());
  const pause = (ms) => page.waitForTimeout(ms);
  const dialog = () => page.getByRole("dialog");
  const named = (n) => page.getByRole("dialog", { name: n });
  const shot = async (name) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, `${vp.width}x${vp.height}-${name}.png`) });
  };
  const scan = async () => {
    if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
    return page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      return r.violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].target.join(" ")}`);
    });
  };
  /** Dosyayı seçer; okuma bitip özet o dosyanın adını gösterene dek bekler. */
  const upload = async (file) => {
    await page.locator('[data-testid="program-dosya"]').setInputFiles(path.join(FX, file));
    await page.waitForFunction(
      (f) => {
        const d = document.querySelector('[role="dialog"]');
        const st = d && d.querySelector('[role="status"]');
        return d && !d.textContent.includes("okunuyor") && st && st.textContent.includes(f) && /görev okundu/.test(st.textContent);
      },
      file,
      { timeout: 30000 },
    );
    await pause(300);
  };
  /** Pencerenin bölgeleri ve telefon düzeni ölçümleri. */
  const geo = () =>
    page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const body = [...d.children].find((c) => getComputedStyle(c).overflowY === "auto");
      const head = body.previousElementSibling;
      const foot = body.nextElementSibling;
      const R = (e) => e.getBoundingClientRect();
      const b = R(body);
      const rows = [...body.querySelectorAll("li[data-satir]")];
      const fullRows = rows.filter((r) => {
        const x = R(r);
        return x.top >= b.top - 0.5 && x.bottom <= b.bottom + 0.5;
      }).length;
      // Alt bölümün dolgusu alt güvenli alanı gözetiyor mu: alt bölüme uyan bir CSS kuralında env(safe-area-inset-bottom).
      let safe = false;
      const walk = (rules) => {
        for (const r of rules) {
          if (r.cssRules) walk(r.cssRules);
          if (r.selectorText && r.style && /safe-area-inset-bottom/.test(r.style.paddingBottom || "")) {
            try {
              if (foot && foot.matches(r.selectorText)) safe = true;
            } catch {}
          }
        }
      };
      for (const s of document.styleSheets) {
        try {
          walk(s.cssRules);
        } catch {}
      }
      const descId = d.getAttribute("aria-describedby");
      const desc = descId ? document.getElementById(descId) : null;
      const copy = body.firstElementChild?.matches("p[aria-hidden]") ? body.firstElementChild : null;
      const dr = R(d);
      return {
        top: dr.top,
        bottom: dr.bottom,
        left: dr.left,
        width: dr.width,
        height: dr.height,
        vw: innerWidth,
        vh: innerHeight,
        radiusBottom: getComputedStyle(d).borderBottomLeftRadius,
        head: R(head).height,
        body: b.height,
        bodyTop: b.top,
        bodyLeft: b.left,
        foot: foot ? R(foot).height : 0,
        ratio: Math.round((body.clientHeight / innerHeight) * 100),
        rows: rows.length,
        fullRows,
        footButtons: foot ? [...foot.querySelectorAll("button")].map((x) => ({ t: x.textContent.trim(), h: Math.round(R(x).height), bottom: R(x).bottom })) : [],
        safe,
        pageOverflow: document.documentElement.scrollWidth > innerWidth,
        dialogOverflow: d.scrollWidth > d.clientWidth + 1 || body.scrollWidth > body.clientWidth + 1,
        descText: desc ? desc.textContent.trim() : "",
        descWidth: desc ? R(desc).width : 0,
        copyText: copy && R(copy).height > 0 ? copy.textContent.trim() : "",
      };
    });
  /** Gerçek dokunma olaylarıyla (CDP) ya da tekerlekle gövdeyi kaydırır; gövde, sayfa ve başlığın kaymasını döndürür. */
  const scrollBody = async (dy) => {
    const before = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const body = [...d.children].find((c) => getComputedStyle(c).overflowY === "auto");
      const r = body.getBoundingClientRect();
      return { x: Math.round(r.left + 10), y: Math.round(r.top + r.height / 2), cx: Math.round(r.left + r.width / 2), st: body.scrollTop, sy: scrollY, head: body.previousElementSibling.getBoundingClientRect().top };
    });
    if (vp.mobile && engineName === "chromium") {
      const c = await ctx.newCDPSession(page);
      await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: before.x, y: before.y }] });
      for (let i = 1; i <= 12; i++) await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: before.x, y: Math.round(before.y - (dy * i) / 12) }] });
      await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await c.detach();
    } else {
      await page.mouse.move(before.cx, before.y);
      await page.mouse.wheel(0, dy);
    }
    await pause(400);
    const after = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const body = [...d.children].find((c) => getComputedStyle(c).overflowY === "auto");
      return { st: body.scrollTop, sy: scrollY, head: body.previousElementSibling.getBoundingClientRect().top, listbox: !!document.querySelector('[role="listbox"]') };
    });
    return { body: after.st - before.st, page: after.sy - before.sy, head: after.head - before.head, listbox: after.listbox, touch: vp.mobile && engineName === "chromium" };
  };
  /** Kartın ya da satırın görev adından uzak bir noktasına dokunur: yatay orta, alt kenara yakın (taslak düğmeleri üst sağda). */
  /** Açık bildirimleri kapatma düğmeleriyle kapatır (kullanıcı gibi); bildirim, altındaki kartın dokunmasını almasın. */
  const dismissToasts = async () => {
    for (let i = 0; i < 4; i++) {
      const c = page.locator(".anim-toast[data-state='open'] button[aria-label='Bildirimi kapat']");
      if (!(await c.count())) break;
      await act(c.first()).catch(() => {});
      await pause(150);
    }
    await page.waitForFunction(() => !document.querySelector(".anim-toast[data-state='open']"), null, { timeout: 3000 }).catch(() => {});
  };
  const tapCard = async (li) => {
    await dismissToasts();
    const box = await li.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height - 5;
    if (vp.mobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  const cardByName = (name) => page.locator("section[aria-label] li").filter({ has: page.locator("[data-gorev-ac]", { hasText: name }) });
  const openCard = async (name) => {
    const li = cardByName(name).first();
    await li.scrollIntoViewIfNeeded();
    await tapCard(li);
    await named(name).waitFor({ state: "visible", timeout: 6000 });
    await pause(350);
  };
  /** Açık bildirimler alttaki işlem alanlarının (data-alt-eylem: alt sekme çubuğu, pencere alt bölümü, yüzen düğme) üstünü kapatıyor mu. */
  const toastClear = (title) =>
    page.evaluate((title) => {
      const h = innerHeight;
      const R = (e) => {
        const r = e.getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) };
      };
      const toasts = [...document.querySelectorAll(".anim-toast[data-state='open']")].filter((t) => !title || t.textContent.includes(title)).map(R);
      const alts = [...document.querySelectorAll("[data-alt-eylem]")]
        .filter((e) => !e.closest('[role="dialog"][data-state="closed"]'))
        .map((e) => ({ ...R(e), n: e.tagName.toLowerCase() + (e.textContent.trim().slice(0, 24) ? ":" + e.textContent.trim().slice(0, 24) : "") }))
        .filter((a) => a.bottom > a.top && a.top < h && a.top >= h / 2);
      const hits = [];
      for (const t of toasts) for (const a of alts) if (t.left < a.right && a.left < t.right && t.top < a.bottom && a.top < t.bottom) hits.push(a.n);
      return { toasts, alts, hits, inView: toasts.every((t) => t.top >= 0 && t.bottom <= h) };
    }, title);
  /** Koçun Özet sekmesindeki bu haftanın sayıları (görev, tamamlanan, çalışma dakikası, çözülen soru); sonra Plan → Bu hafta. */
  const coachWeekKpi = async () => {
    await dismissToasts();
    await act(page.getByRole("tab", { name: "Özet", exact: true }));
    const dl = page.locator("dl[aria-label='Akademik özet']");
    await dl.waitFor({ state: "visible", timeout: 6000 });
    const t = await dl.innerText();
    await act(page.getByRole("tab", { name: "Plan", exact: true }));
    await page.getByRole("radio", { name: "Bu hafta" }).waitFor({ timeout: 6000 });
    await act(page.getByRole("radio", { name: "Bu hafta" }));
    await pause(400);
    const g = t.match(/(\d+)\/(\d+) görev/);
    const dur = t.match(/Bu hafta çalışma\s+(?:(\d+) sa)?\s*(?:(\d+) dk)?/);
    const q = t.match(/([\d.]+) soru/);
    return { done: +g[1], total: +g[2], minutes: (+(dur[1] || 0)) * 60 + +(dur[2] || 0), questions: +q[1].replace(/\./g, ""), raw: t.replace(/\s+/g, " ") };
  };
  /** Öğrenci planındaki gün düğmesinin ekran okuyucu metni ("Pazartesi, 7 Aralık, 4 görev, 4 tamamlandı"). */
  const studentDayText = (dayLabel) =>
    page.evaluate((dayLabel) => [...document.querySelectorAll("[role='group'][aria-label='Gün seç'] button")].map((b) => b.textContent.replace(/\s+/g, " ")).find((x) => x.includes(dayLabel)) ?? "", dayLabel);
  // Escape önce en üstteki katmanı kapatır: açık bir bildirim varsa önce o kapanır (Radix), sonra pencere.
  const closeDetail = async () => {
    for (let i = 0; i < 4 && (await dialog().count()); i++) {
      await page.keyboard.press("Escape");
      await pause(250);
    }
    await dialog().first().waitFor({ state: "hidden", timeout: 6000 });
    await pause(250);
  };

  await page.goto(B + canon("/koc/ogrenciler/elif?sekme=plan"), { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Dosyadan yükle" }).waitFor();

  await step("M pencere düzeni", async () => {
    // Gelecek hafta (öğrencinin boş haftası) seçili gelir.
    const next = page.getByRole("radio", { name: /Gelecek hafta/ });
    if ((await next.getAttribute("aria-checked")) !== "true" && (await next.getAttribute("data-state")) !== "on") await act(next);
    await act(page.getByRole("button", { name: "Dosyadan yükle" }));
    await dialog().waitFor({ state: "visible", timeout: 6000 });
    await pause(350);
    let g = await geo();
    const cancel = g.footButtons.find((b) => b.t === "Vazgeç");
    ok("M0 seçim ekranında Vazgeç", cancel && (vp.mobile ? cancel.h >= 44 : cancel.h >= 32), JSON.stringify(g.footButtons));
    await upload("koc-liste.xlsx");
    g = await geo();
    await shot("onizleme");
    if (vp.mobile) {
      ok("M1 telefonda alta yaslı tam genişlik çekmece", Math.abs(g.bottom - g.vh) <= 1 && g.left === 0 && Math.abs(g.width - g.vw) <= 1 && g.top >= 7.5 && g.radiusBottom === "0px", JSON.stringify(g));
      ok("M2 başlık ve alt bölüm kısa", g.head <= 64 && g.foot <= 110, `başlık ${g.head}, alt ${g.foot}`);
      ok("M3 gövde görünümün en az %70'i", g.ratio >= 70, `%${g.ratio}`);
      ok("M5 alt düğmeler 44 px ve görünür alanda", g.footButtons.length >= 2 && g.footButtons.every((b) => b.h >= 44 && b.bottom <= g.vh), JSON.stringify(g.footButtons));
      ok("M6 alt bölüm alt güvenli alanı gözetir", g.safe);
      ok("M8 açıklama gövdenin başında görünür, ekran okuyucuya açıklama olarak kalır", g.descWidth <= 1 && g.descText && g.copyText === g.descText, JSON.stringify({ w: g.descWidth, d: g.descText, c: g.copyText }));
      ok("M8a kısa sonuç satırı görünür", await dialog().getByText("7 görev atanır, 2 satır taslak kalır.", { exact: true }).isVisible());
    } else {
      ok("M1 masaüstünde pencere öncekiyle aynı yerde", Math.abs(g.left - (g.vw - 672) / 2) <= 1 && g.width === 672 && Math.abs(g.top - 12) <= 1 && Math.abs(g.height - 876) <= 1 && g.radiusBottom !== "0px", JSON.stringify(g));
      ok("M2 masaüstünde başlık 79 px, alt bölüm 101 px (önceki ölçü)", Math.abs(g.head - 79) <= 1 && Math.abs(g.foot - 101) <= 1, `başlık ${g.head}, alt ${g.foot}`);
      ok("M5 masaüstünde alt düğmeler eski boyda (32–40 px)", g.footButtons.length >= 2 && g.footButtons.every((b) => b.h >= 32 && b.h <= 40), JSON.stringify(g.footButtons));
      ok("M8 masaüstünde açıklama başlıkta, gövdede kopya yok", g.descWidth > 1 && g.copyText === "", JSON.stringify({ w: g.descWidth, c: g.copyText }));
    }
    ok(`M4 ilk ekranda en az ${vp.minRows} tam önizleme satırı`, g.fullRows >= vp.minRows, `${g.fullRows}/${g.rows}`);
    ok("M7 yatay taşma yok", !g.pageOverflow && !g.dialogOverflow, JSON.stringify({ sayfa: g.pageOverflow, pencere: g.dialogOverflow }));
    const s = await scrollBody(300);
    ok(`M9 ${s.touch ? "dokunmatik " : ""}kaydırma gövdeyi kaydırır, sayfa ve başlık yerinde`, s.body >= 100 && s.page === 0 && Math.abs(s.head) < 1 && !s.listbox, JSON.stringify(s));
    ok("M9a gövde kaydırılınca alt düğmeler yerinde", (await geo()).footButtons.every((b) => b.bottom <= g.vh));
    // Sütun eşleşmesi: uyarı eşleşme bloğunda; telefonda ad ve seçim aynı satırda.
    await upload("belirsiz-sutun.csv");
    const map = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const det = [...d.querySelectorAll("details")].find((x) => x.querySelector("summary")?.textContent.startsWith("Sütun eşleşmesi"));
      if (!det) return null;
      const lis = [...det.querySelectorAll("li")];
      return {
        open: det.open,
        warnInside: /Ders için 2 sütun var/.test(det.textContent),
        warnOutside: [...d.querySelectorAll("p")].some((p) => /Ders için 2 sütun var/.test(p.textContent) && !det.contains(p)),
        rowMax: Math.max(...lis.map((l) => l.getBoundingClientRect().height)),
        selectMin: Math.min(...lis.map((l) => l.querySelector('[role="combobox"]').getBoundingClientRect().width)),
        sideBySide: lis.every((l) => {
          const s = l.querySelector("span").getBoundingClientRect();
          const c = l.querySelector('[role="combobox"]').getBoundingClientRect();
          return c.left >= s.right - 1 && Math.abs(c.top + c.height / 2 - (s.top + s.height / 2)) < 12;
        }),
      };
    });
    ok("M10 sütun uyarısı eşleşme bloğunun içinde, kutu yok", map && map.open && map.warnInside && !map.warnOutside && (await dialog().getByText("Kontrol etmen gerekenler").count()) === 0, JSON.stringify(map));
    ok("M11 eşleşme satırında sütun adı ve seçim yan yana", map && map.sideBySide && map.rowMax <= 48 && map.selectMin >= 120, JSON.stringify(map));
    await shot("sutun-eslesmesi");
    await upload("koc-liste.xlsx");
    await act(dialog().getByRole("button", { name: "7 görevi ata" }));
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    await pause(400);
  });

  await step("C kartlar", async () => {
    const cards = await page.evaluate(() =>
      [...document.querySelectorAll("section[aria-label] li")]
        .filter((l) => l.querySelector("[data-gorev-ac]"))
        .map((l) => ({ name: l.querySelector("[data-gorev-ac]").firstChild.textContent.trim(), draft: /Taslak|Seçim gerekiyor/.test(l.textContent), text: l.textContent })),
    );
    ok("C0 atanan ve taslak kartlar", cards.length === 9 && cards.filter((c) => c.draft).length === 2, JSON.stringify(cards.map((c) => c.name)));
    const assigned = cards.find((c) => !c.draft);
    // Kartın tamamı dokunma alanı: görev adından uzak bir nokta da ayrıntı düğmesine düşer.
    const hit = await cardByName(assigned.name)
      .first()
      .evaluate((li) => {
        li.scrollIntoView({ block: "center" });
        const r = li.getBoundingClientRect();
        const el = document.elementFromPoint(r.right - 14, r.top + r.height / 2);
        return !!el?.closest("[data-gorev-ac]") && li.contains(el);
      });
    ok("C1 kartın her yeri ayrıntıyı açar (dokunma alanı kartı kaplar)", hit);
    const sameName = await cardByName(assigned.name).count();
    await openCard(assigned.name);
    const d = named(assigned.name);
    const edit = d.getByRole("button", { name: "Görevi düzenle" });
    const del = d.getByRole("button", { name: "Görevi sil" });
    const eh = (await edit.boundingBox())?.height ?? 0;
    const dh = (await del.boundingBox())?.height ?? 0;
    ok("C2 atanmış görev ayrıntısı: düzenle ve sil", (await edit.count()) === 1 && (await del.count()) === 1 && (vp.mobile ? eh >= 44 && dh >= 44 : eh >= 32), `düzenle ${eh}, sil ${dh}`);
    ok("C2a koçta tamamlanma denetimi yok", (await d.getByRole("radio").count()) === 0 && (await d.getByRole("checkbox").count()) === 0 && (await d.getByText("Durumu yalnızca öğrenci işaretler.", { exact: false }).count()) === 1);
    let v = await scan();
    ok("C2b ayrıntı axe", v.length === 0, v.join(" | "));
    await shot("ayrinti");
    await act(edit);
    await named("Görevi düzenle").waitFor({ state: "visible", timeout: 6000 });
    await pause(350);
    const form = named("Görevi düzenle");
    ok("C3 düzenleme formu atanmış görevi söyler", (await form.getByText(/^Görev öğrenciye atanmış; kaydettiğin değişikliği planında hemen görür\.$/).count()) === 1);
    const NEW = "Düzenlenen görev (örnek)";
    await form.getByRole("textbox", { name: /^Görev adı/ }).fill(NEW);
    await act(form.getByRole("button", { name: "Kaydet" }));
    await form.waitFor({ state: "hidden", timeout: 6000 });
    await pause(400);
    const edited = cardByName(NEW);
    ok("C3a kayıt kartı günceller, durum Bekliyor kalır", (await edited.count()) === 1 && /Bekliyor/.test(await edited.first().innerText()) && (await cardByName(assigned.name).count()) === sameName - 1, await edited.count());
    // Silme onay ister; Vazgeç görevi bırakır.
    await openCard(NEW);
    await act(named(NEW).getByRole("button", { name: "Görevi sil" }));
    const confirm = named("Görevi sil");
    await confirm.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    ok("C4 silme onay ister", (await confirm.getByText(/planından silinir; öğrenci artık görmez\. Öğrenci bu görevde henüz bir şey girmedi\.$/).count()) === 1);
    v = await scan();
    ok("C4a onay penceresi axe", v.length === 0, v.join(" | "));
    await shot("silme-onayi");
    await act(confirm.getByRole("button", { name: "Vazgeç" }));
    await confirm.waitFor({ state: "hidden", timeout: 6000 });
    await pause(300);
    ok("C4b Vazgeç görevi bırakır", (await cardByName(NEW).count()) === 1 && (await named(NEW).isVisible()));
    await act(named(NEW).getByRole("button", { name: "Görevi sil" }));
    await confirm.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    await act(confirm.getByRole("button", { name: "Görevi sil" }));
    await confirm.waitFor({ state: "hidden", timeout: 6000 });
    await pause(500);
    ok("C4c onaydan sonra görev silinir", (await cardByName(NEW).count()) === 0 && (await dialog().count()) === 0 && (await page.getByText("Görev silindi", { exact: true }).count()) >= 1);
    // Taslak kartı: ayrıntı açılır; telefonda taslak düğmeleri 44 px.
    const draft = cards.find((c) => c.draft);
    const icons = await cardByName(draft.name).first().locator("button[aria-label]:not([data-gorev-ac])").evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().height)));
    ok("C5 taslak düğmeleri", icons.length === 2 && icons.every((h) => (vp.mobile ? h >= 44 : h >= 32)), JSON.stringify(icons));
    await openCard(draft.name);
    ok("C5a taslak ayrıntısı: düzelt ve sil", (await named(draft.name).getByRole("button", { name: "Taslağı düzelt" }).count()) === 1 && (await named(draft.name).getByRole("button", { name: "Taslağı sil" }).count()) === 1);
    await closeDetail();
    ok("C5b kartlar dokunmayla açıldıktan sonra sayfa kilitli kalmaz", await page.evaluate(() => getComputedStyle(document.body).pointerEvents !== "none" && !document.body.hasAttribute("data-scroll-locked")));
  });

  await step("C salt okunur görevler", async () => {
    await act(page.getByRole("radio", { name: "Bu hafta" }));
    await pause(400);
    // Öğrencinin tamamladığı koç görevi: geçmiş korunur.
    const DONE = "Türev — temel kurallar";
    await openCard(DONE);
    let d = named(DONE);
    ok(
      "C6 işaretlenmiş görev salt okunur",
      (await d.getByRole("button", { name: /Görevi düzenle|Görevi sil/ }).count()) === 0 && (await d.getByText(/Geçmiş korunur: görev düzenlenemez ve silinemez\./).count()) === 1 && (await d.getByRole("button", { name: "Kapat" }).count()) >= 1,
    );
    ok("C6a öğrencinin girdiği sonuç görünür (ilerleme paylaşımı açık)", (await d.getByText("Öğrencinin girdiği", { exact: true }).count()) === 1 && (await d.getByText(/32 doğru, 5 yanlış, 3 boş/).count()) === 1);
    ok("C6b koçta tamamlanma denetimi yok", (await d.getByRole("radio").count()) === 0);
    await shot("salt-okunur");
    await act(d.getByRole("button", { name: "Kapat" }).last());
    await d.waitFor({ state: "hidden", timeout: 6000 });
    await pause(250);
    // Öğrencinin kendi eklediği görev.
    const SELF = "Dil bilgisi — fiilimsiler";
    await openCard(SELF);
    d = named(SELF);
    ok("C7 öğrencinin görevi salt okunur", (await d.getByRole("button", { name: /Görevi düzenle|Görevi sil/ }).count()) === 0 && (await d.getByText(/kendisi ekledi\. Yalnızca görüntüleyebilirsin/).count()) === 1);
    await closeDetail();
    // Tablo görünümü: satır da ayrıntıyı açar.
    await act(page.getByRole("radio", { name: "Tablo" }));
    await pause(400);
    const ROW = "Kimyasal tepkimeler";
    const row = page.locator("ul[aria-label='Haftanın görevleri'] > li").filter({ has: page.locator("[data-gorev-ac]:visible", { hasText: ROW }) }).first();
    await row.scrollIntoViewIfNeeded();
    await tapCard(row);
    await named(ROW).waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    ok("C8 Tablo görünümünde satır ayrıntıyı açar", (await named(ROW).getByRole("button", { name: "Görevi düzenle" }).count()) === 1);
    await closeDetail();
    await act(page.getByRole("radio", { name: "Günler" }));
    if (vp.mobile) ok("C9 yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  });

  // K) Öğrencinin kaydı korunur (kullanıcı kararı, 17.12.2026): kısmen ve atlandı görev düzenlenir ve silinir; düzenleme kaydı
  //    koruyamıyorsa engellenir; kaydı olan görev silinmez, plandan kaldırılır ve iki panelde de kayıtla görünür.
  await step("K kayıt koruma", async () => {
    const MOL = "Mol kavramı";
    const RESULT = /12 doğru, 4 yanlış, 9 boş/;
    const NOTE = "Son 9 soruya vakit kalmadı.";
    await openCard(MOL);
    let d = named(MOL);
    ok(
      "K1 kısmen görev: düzenle ve plandan kaldır (sil değil)",
      (await d.getByRole("button", { name: "Görevi düzenle" }).count()) === 1 && (await d.getByRole("button", { name: "Plandan kaldır" }).count()) === 1 && (await d.getByRole("button", { name: "Görevi sil" }).count()) === 0,
    );
    ok("K1a neden yazıyor ve kayıt görünür", (await d.getByText(/Düzenleyebilirsin; gün, ders ve tür değişmez, öğrencinin kaydı korunur\./).count()) === 1 && (await d.getByText(RESULT).count()) === 1 && (await d.getByText(NOTE).count()) === 1);
    await act(d.getByRole("button", { name: "Görevi düzenle" }));
    const form = named("Görevi düzenle");
    await form.waitFor({ state: "visible", timeout: 6000 });
    await pause(350);
    ok("K2 gün, ders ve tür kilitli, neden alanların altında", (await form.getByRole("combobox").count()) === 0 && (await form.getByRole("radiogroup", { name: "Görev türü" }).count()) === 0 && (await form.getByText(/gün, ders ve tür değiştirilemez: kaydı bu güne ve bu derse ait\./).count()) === 1);
    ok("K2a soru sayısının yanında: azaltılamaz", (await form.getByText("Azaltılamaz; öğrenci sonuç girdi.", { exact: true }).count()) === 1);
    let v = await scan();
    ok("K2b kilitli düzenleme formu axe", v.length === 0, v.join(" | "));
    await shot("kilitli-duzenleme");
    const q = form.getByRole("textbox", { name: /^Soru sayısı/ });
    await q.fill("20");
    await act(form.getByRole("button", { name: "Kaydet" }));
    await pause(400);
    ok("K3 soru sayısını azaltmak engellenir, form açık kalır", (await form.isVisible()) && (await form.getByText("Öğrenci sonuç girdiği için soru sayısı azaltılamaz; artırabilirsin.", { exact: true }).count()) === 1);
    await q.fill("30");
    const NEWTOPIC = "Mol soruları, ikinci tur (örnek)";
    await form.getByRole("textbox", { name: /^Görev adı/ }).fill(NEWTOPIC);
    await act(form.getByRole("button", { name: "Kaydet" }));
    await form.waitFor({ state: "hidden", timeout: 6000 });
    await pause(400);
    ok("K4 kaydı koruyan düzenleme kaydedilir, durum Kısmen kalır", (await cardByName(NEWTOPIC).count()) === 1 && /Kısmen/.test(await cardByName(NEWTOPIC).first().innerText()));
    await openCard(NEWTOPIC);
    d = named(NEWTOPIC);
    ok("K4a öğrencinin sonucu, süresi ve notu aynen duruyor", (await d.getByText(RESULT).count()) === 1 && (await d.getByText(NOTE).count()) === 1 && (await d.getByText("35 dk", { exact: true }).count()) === 1);
    await closeDetail();
    const kpiBefore = await coachWeekKpi();
    await openCard(NEWTOPIC);
    d = named(NEWTOPIC);
    // Plandan kaldır: onay; Vazgeç bırakır; onay görevi plandan çıkarır, kaydı silmez.
    await act(d.getByRole("button", { name: "Plandan kaldır" }));
    const confirm = named("Görevi plandan kaldır");
    await confirm.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    ok("K5 kaldırma onay ister ve kaydın silinmeyeceğini söyler", (await confirm.getByText(/Öğrencinin girdiği kayıt silinmez/).count()) === 1);
    v = await scan();
    ok("K5a kaldırma onayı axe", v.length === 0, v.join(" | "));
    await shot("kaldirma-onayi");
    await act(confirm.getByRole("button", { name: "Vazgeç" }));
    await confirm.waitFor({ state: "hidden", timeout: 6000 });
    await pause(300);
    ok("K5b Vazgeç görevi bırakır", (await cardByName(NEWTOPIC).count()) === 1);
    await act(named(NEWTOPIC).getByRole("button", { name: "Plandan kaldır" }));
    await confirm.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    await act(confirm.getByRole("button", { name: "Plandan kaldır" }));
    await confirm.waitFor({ state: "hidden", timeout: 6000 });
    await pause(500);
    const removedList = page.locator("section[aria-labelledby='plandan-kaldirilanlar']");
    ok(
      "K5c görev günden çıkar, “Plandan kaldırılanlar”da kalır",
      (await cardByName(NEWTOPIC).count()) === 0 && (await removedList.count()) === 1 && (await removedList.getByText(NEWTOPIC).count()) === 1 && (await page.getByText("Görev plandan kaldırıldı", { exact: true }).count()) >= 1,
    );
    ok("K5e “Plandan kaldırılanlar” ikinci düzey başlıktır (sayfa başlığından sonra düzey atlanmaz)", (await removedList.getByRole("heading", { level: 2, name: "Plandan kaldırılanlar" }).count()) === 1);
    // Haftalık sayılar: kaldırılan görev (kısmen, 35 dk, 12 doğru + 4 yanlış) görev sayısından, çalışma süresinden ve
    // çözülen sorudan düşer; tamamlanan sayısı değişmez (kısmen tamamlandı sayılmaz).
    const kpiAfter = await coachWeekKpi();
    ok(
      "K5d kaldırılan görev koçun haftalık sayılarına katılmaz",
      kpiAfter.total === kpiBefore.total - 1 && kpiAfter.done === kpiBefore.done && kpiAfter.minutes === kpiBefore.minutes - 35 && kpiAfter.questions === kpiBefore.questions - 16,
      JSON.stringify({ once: kpiBefore.raw, sonra: kpiAfter.raw }),
    );
    // Listeden açılır: kayıt görünür, "Plana geri al" görevi geri getirir.
    const removedRow = removedList.locator("li").filter({ hasText: NEWTOPIC }).first();
    await removedRow.scrollIntoViewIfNeeded();
    await tapCard(removedRow);
    d = named(NEWTOPIC);
    await d.waitFor({ state: "visible", timeout: 6000 });
    await pause(350);
    ok("K6 kaldırılan görev: kayıt görünür, düzenleme yok, “Plana geri al” var", (await d.getByText(RESULT).count()) === 1 && (await d.getByText("Plandan kaldırıldı", { exact: true }).count()) === 1 && (await d.getByRole("button", { name: "Görevi düzenle" }).count()) === 0 && (await d.getByRole("button", { name: "Plana geri al" }).count()) === 1);
    v = await scan();
    ok("K6a kaldırılan görev ayrıntısı axe", v.length === 0, v.join(" | "));
    await act(d.getByRole("button", { name: "Plana geri al" }));
    await page.getByText("Görev plana geri alındı", { exact: true }).waitFor({ timeout: 6000 });
    await pause(500);
    if (vp.mobile) {
      const tc = await toastClear("Görev plana geri alındı");
      ok("B1 bildirim açık çekmecenin alt düğmelerini kapatmaz", tc.toasts.length === 1 && tc.hits.length === 0 && tc.inView && tc.alts.length >= 1, JSON.stringify(tc));
      await shot("bildirim-cekmece");
    }
    ok("K6b plana geri alınır: kart geri gelir, liste kalkar", (await cardByName(NEWTOPIC).count()) === 1 && (await removedList.count()) === 0);
    await closeDetail();
    await openCard(NEWTOPIC);
    ok("K6c geri alınan görevde kayıt aynen duruyor", (await named(NEWTOPIC).getByText(RESULT).count()) === 1 && (await named(NEWTOPIC).getByText(NOTE).count()) === 1);
    // Yeniden kaldır; öğrenci panelinde de kayıtla görünmeli (aynı oturum, bağlam seçici; sayfa yenilenmez).
    await act(named(NEWTOPIC).getByRole("button", { name: "Plandan kaldır" }));
    await confirm.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    await act(confirm.getByRole("button", { name: "Plandan kaldır" }));
    await confirm.waitFor({ state: "hidden", timeout: 6000 });
    await pause(400);

    // Taslak çöp kutusu da onay penceresi açar (gün kartı ve tablo).
    await act(page.getByRole("radio", { name: /Gelecek hafta/ }));
    await pause(400);
    const draftCard = page.locator("section[aria-label] li").filter({ has: page.locator("button[aria-label='Taslağı sil']") }).first();
    const draftName = (await draftCard.locator("[data-gorev-ac]").first().innerText()).trim();
    const draftCount = async () => page.locator("section[aria-label] li").filter({ has: page.locator("button[aria-label='Taslağı sil']") }).count();
    const before = await draftCount();
    await act(draftCard.locator("button[aria-label='Taslağı sil']"));
    const dconf = named("Taslağı sil");
    await dconf.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    ok("K7 gün kartındaki çöp kutusu onay penceresi açar", (await dconf.getByText(/taslağı silinir\. Öğrenci bu taslağı görmedi\./).count()) === 1);
    await act(dconf.getByRole("button", { name: "Vazgeç" }));
    await dconf.waitFor({ state: "hidden", timeout: 6000 });
    await pause(300);
    ok("K7a Vazgeç taslağı bırakır", (await draftCount()) === before);
    await act(draftCard.locator("button[aria-label='Taslağı sil']"));
    await dconf.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    await act(dconf.getByRole("button", { name: "Taslağı sil" }));
    await dconf.waitFor({ state: "hidden", timeout: 6000 });
    await pause(400);
    ok("K7b onaydan sonra taslak silinir", (await draftCount()) === before - 1 && (await cardByName(draftName).count()) === 0, draftName);
    await act(page.getByRole("radio", { name: "Tablo" }));
    await pause(400);
    const tableTrash = page.locator("ul[aria-label='Haftanın görevleri'] button[aria-label$=': taslağı sil']:visible").first();
    const rowsBefore = await page.locator("ul[aria-label='Haftanın görevleri'] > li").count();
    await act(tableTrash);
    await dconf.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    ok("K7c tablodaki çöp kutusu da onay penceresi açar", await dconf.isVisible());
    await act(dconf.getByRole("button", { name: "Vazgeç" }));
    await dconf.waitFor({ state: "hidden", timeout: 6000 });
    await pause(300);
    ok("K7d tabloda Vazgeç satırı bırakır", (await page.locator("ul[aria-label='Haftanın görevleri'] > li").count()) === rowsBefore);
    await act(page.getByRole("radio", { name: "Günler" }));
    await pause(300);

    // Öğrenci paneli (aynı oturum): görev planda yok, kayıt "Koçunun plandan kaldırdığı görevler" altında.
    await act(page.getByRole("button", { name: /^Etkin bağlam: Koç/ }));
    await act(page.getByRole("menuitemradio", { name: /^Öğrenci/ }));
    await page.waitForURL(/\/ogrenci\/?$/, { timeout: 10000 });
    await pause(400);
    await act(page.getByRole("link", { name: "Plan", exact: true }).first());
    await page.waitForURL(/\/ogrenci\/plan/, { timeout: 10000 });
    await pause(500);
    const sec = page.locator("section[aria-labelledby='kaldirilan-gorevler']");
    ok("K8 öğrenci planında kaldırılan görev ayrı listede, kaydıyla", (await sec.count()) === 1 && (await sec.getByText(NEWTOPIC).count()) === 1 && (await sec.getByText(RESULT).count()) === 1 && (await sec.getByText(NOTE).count()) === 1 && (await sec.getByText("Kısmen", { exact: true }).count()) === 1);
    const day7 = await studentDayText("7 Aralık");
    ok("K8c öğrencinin gün sayısında da yok (7 Aralık: 5 görevden 4'e)", /7 Aralık, 4 görev, 4 tamamlandı/.test(day7), day7);
    ok("K8a görev öğrencinin günlük listesinde yok", (await page.locator("main [role='button'], main button").filter({ hasText: NEWTOPIC }).count()) === 0);
    v = await scan();
    ok("K8b öğrenci planı axe", v.length === 0, v.join(" | "));
    await shot("ogrenci-kaldirilan");
    // Öğrenci bir görevi tamamlayınca çıkan bildirim "Görev ekle" düğmesini ve alt sekme çubuğunu kapatmaz.
    await act(page.getByRole("button", { name: /: tamamlandı olarak işaretle$/ }).first());
    await page.locator(".anim-toast[data-state='open']").first().waitFor({ timeout: 6000 });
    await pause(500);
    if (vp.mobile) {
      const tc = await toastClear("");
      ok("B2 bildirim “Görev ekle” düğmesini ve alt sekmeleri kapatmaz", tc.toasts.length >= 1 && tc.hits.length === 0 && tc.inView && tc.alts.some((a) => /Görev ekle/.test(a.n)), JSON.stringify(tc));
      await shot("bildirim-ogrenci-plan");
    }
    if (vp.mobile) ok("K9 yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  });

  ok("Z1 dış istek yok", external.length === 0, external.slice(0, 3).join(", "));
  ok("Z2 GET dışında istek yok", nonGet.length === 0, nonGet.slice(0, 3).join(", "));
  // A) Atlandı: öğrenci bir koç görevini "Atlandı" işaretleyip not yazar; koç düzenler (gün, ders, tür kilitli; süre
  //    değişebilir), kayıt korunur; silinemez, plandan kaldırılır. Aynı oturum (bağlam seçici), sayfa yenilenmez.
  await step("A atlandı görev", async () => {
    const OSM = "Osmanlı kuruluş dönemi";
    const SKIP_NOTE = "Okul gezisi vardı (örnek).";
    if (!/\/ogrenci\/plan/.test(page.url())) {
      await act(page.getByRole("button", { name: /^Etkin bağlam:/ }));
      await act(page.getByRole("menuitemradio", { name: /^Öğrenci/ }));
      await page.waitForURL(/\/ogrenci\/?$/, { timeout: 10000 });
      await act(page.getByRole("link", { name: "Plan", exact: true }).first());
      await page.waitForURL(/\/ogrenci\/plan/, { timeout: 10000 });
      await pause(400);
    }
    await dismissToasts();
    const row = page.locator("main li").filter({ hasText: OSM }).locator("button:visible").filter({ hasText: OSM }).first();
    await row.scrollIntoViewIfNeeded();
    await act(row);
    const sheet = named(OSM);
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    await pause(400);
    await act(sheet.getByRole("radio", { name: "Atlandı" }));
    await sheet.getByRole("textbox", { name: /^Kendi notun/ }).fill(SKIP_NOTE);
    await act(sheet.getByRole("button", { name: "Kaydet" }));
    await sheet.waitFor({ state: "hidden", timeout: 6000 });
    await pause(400);
    await dismissToasts();
    // Koç paneline geç (aynı oturum): Elif'in planı, bu hafta.
    await act(page.getByRole("button", { name: /^Etkin bağlam:/ }));
    await act(page.getByRole("menuitemradio", { name: /^Koç/ }));
    await page.waitForURL(/\/koc\/?$/, { timeout: 10000 });
    await pause(500);
    // Masaüstünde seçili öğrencinin yan panelinde "Plan" bağlantısı var; telefonda kart öğrenci sayfasını açar.
    const planLink = page.locator(`a[href="${canon("/koc/ogrenciler/elif?sekme=plan")}"]:visible`).first();
    if (await planLink.count()) {
      await planLink.scrollIntoViewIfNeeded();
      await act(planLink);
      await page.waitForURL(/\/koc\/ogrenciler\/elif/, { timeout: 10000 });
    } else {
      const card = page.locator(`a[href="${canon("/koc/ogrenciler/elif")}"]:visible`).first();
      await card.scrollIntoViewIfNeeded();
      await act(card);
      await page.waitForURL(/\/koc\/ogrenciler\/elif/, { timeout: 10000 });
      await act(page.getByRole("tab", { name: "Plan", exact: true }));
    }
    await page.getByRole("radio", { name: "Bu hafta" }).waitFor({ timeout: 8000 });
    await act(page.getByRole("radio", { name: "Bu hafta" }));
    await pause(400);
    ok("A1 koç planında görev Atlandı görünür", (await cardByName(OSM).count()) === 1 && /Atlandı/.test(await cardByName(OSM).first().innerText()));
    await openCard(OSM);
    let d = named(OSM);
    ok(
      "A2 atlandı görev: düzenle ve plandan kaldır (sil değil), not görünür",
      (await d.getByRole("button", { name: "Görevi düzenle" }).count()) === 1 && (await d.getByRole("button", { name: "Plandan kaldır" }).count()) === 1 && (await d.getByRole("button", { name: "Görevi sil" }).count()) === 0 && (await d.getByText(SKIP_NOTE).count()) === 1,
    );
    await act(d.getByRole("button", { name: "Görevi düzenle" }));
    const form = named("Görevi düzenle");
    await form.waitFor({ state: "visible", timeout: 6000 });
    await pause(350);
    ok("A3 gün, ders ve tür kilitli; süre değişebilir", (await form.getByRole("combobox").count()) === 0 && (await form.getByRole("radiogroup", { name: "Görev türü" }).count()) === 0 && (await form.getByRole("textbox", { name: /^Süre/ }).count()) === 1);
    const NEWNAME = "Osmanlı tekrarı, yeniden (örnek)";
    await form.getByRole("textbox", { name: /^Görev adı/ }).fill(NEWNAME);
    await form.getByRole("textbox", { name: /^Süre/ }).fill("30");
    await act(form.getByRole("button", { name: "Kaydet" }));
    await form.waitFor({ state: "hidden", timeout: 6000 });
    await pause(400);
    ok("A4 düzenleme kaydedilir, durum Atlandı kalır", (await cardByName(NEWNAME).count()) === 1 && /Atlandı/.test(await cardByName(NEWNAME).first().innerText()) && /30 dk/.test(await cardByName(NEWNAME).first().innerText()));
    await openCard(NEWNAME);
    d = named(NEWNAME);
    ok("A4a öğrencinin notu aynen duruyor", (await d.getByText(SKIP_NOTE).count()) === 1 && (await d.getByText("Atlandı", { exact: true }).count()) >= 1);
    await act(d.getByRole("button", { name: "Plandan kaldır" }));
    const confirm = named("Görevi plandan kaldır");
    await confirm.waitFor({ state: "visible", timeout: 6000 });
    await pause(300);
    await act(confirm.getByRole("button", { name: "Plandan kaldır" }));
    await confirm.waitFor({ state: "hidden", timeout: 6000 });
    await pause(500);
    const removedList = page.locator("section[aria-labelledby='plandan-kaldirilanlar']");
    ok("A5 atlandı görev plandan kaldırılır, kaydıyla listede kalır", (await cardByName(NEWNAME).count()) === 0 && (await removedList.getByText(NEWNAME).count()) === 1);
    if (vp.mobile) ok("A6 yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  });

  ok("Z3 sayfa hatası yok", errors.length === 0, errors.slice(0, 3).join(" | "));
  await browser.close();
}

(async () => {
  console.log(`plan-mobil · ${engineName} · ${B}${STATIK ? " · statik" : ""}`);
  for (const vp of VIEWPORTS) {
    console.log(`\n■ ${vp.name}`);
    await scenario(vp);
  }
  const failed = results.filter((r) => !r.pass);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ base: B, engine: engineName, statik: STATIK, total: results.length, failed: failed.length, results }, null, 1));
  console.log(`\n${results.length - failed.length}/${results.length} denetim geçti`);
  console.log(`SONUÇ: ${failed.length ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => {
  console.error(e);
  console.log("SONUÇ: BAŞARISIZ");
  process.exit(1);
});
