// Ödev yükleme — yayın öncesi kabul testi (gerçek tarayıcı akışı, sentetik veri; olustur-gercekci.py / .cjs dosyaları).
//   R) Gerçekçi dosyalar: koç ızgarası (Excel ve PDF), liste Excel'i, Google E-Tablolar CSV'si, Türkçe Excel CSV'si, Word PDF'i →
//      beklenen özetler; tablo altı notlar "atlandı" listesinde; sayı ile birimi aynı satırda; telefonda atama düğmesi 44 px.
//   S) Atama güvenliği: dosya seçimi, sayfa seçimi, sütun eşleşmesi, satır düzeltme, satırı dışarıda bırakma, süzgeç,
//      değiştir/ekle seçimi, "Başka dosya seç", Escape ve "Kapat" → öğrencinin iki haftalık planı ve öğrenci ekranı değişmez.
//   T) Aynı dosya iki kez: "Dosyadakilerle değiştir" çoğaltmaz; "Yanına ekle" yinelenenleri eklemez.
//   U) Çift tıklama: aynı olay döngüsünde iki tıklama ve (masaüstünde) gerçek çift tıklama tek atama yapar.
//   V) Bu haftayı değiştirme: bekleyen koç görevleri değişir; tamamlanan, kısmen yapılan, geçmiş ve öğrencinin kendi görevleri kalır.
//   W) Öğrenci görevi tamamlar, koç aynı dosyayı yeniden yükler: tamamlanan görev kalır, yinelenmez, öğrencide tamamlanmış görünür.
//   Z) Dış istek yok, GET dışında istek yok, sayfa hatası yok; telefonda yatay taşma yok.
// Profiller: 1440 masaüstü ve iPhone cihaz tanımları (SE 1. nesil 320, SE 3. nesil 375, 13 390, 15 Pro Max 430).
//   BROWSER=chromium (varsayılan): iPhone profilleri Chromium'da cihaz öykünmesidir (SİMÜLASYON; Safari/WebKit değildir).
//   BROWSER=webkit: aynı akış WebKit motorunda koşar (WebKit kurulu bir makinede; gerçek iPhone yerine geçmez).
// Kullanım: BASE_URL=http://localhost:3400 STATIK=1 node tests/odev-kabul.cjs [çıktı.json]   (KABUL_PROFIL=1440,iphone-13 ile süzülür)
const fs = require("fs");
const path = require("path");
const { devices } = require("playwright");
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];
const FX = path.join(__dirname, "fixtures", "odev");

const device = (name) => {
  const { defaultBrowserType, ...d } = devices[name];
  return d;
};
const PROFILES = [
  { id: "1440", name: "1440 masaüstü", mobile: false, options: { viewport: { width: 1440, height: 900 } } },
  { id: "iphone-se", name: "iPhone SE 320 (simülasyon)", mobile: true, options: device("iPhone SE") },
  { id: "iphone-se3", name: "iPhone SE 3. nesil 375 (simülasyon)", mobile: true, options: device("iPhone SE (3rd gen)") },
  { id: "iphone-13", name: "iPhone 13 390 (simülasyon)", mobile: true, options: device("iPhone 13") },
  { id: "iphone-15-pro-max", name: "iPhone 15 Pro Max 430 (simülasyon)", mobile: true, options: device("iPhone 15 Pro Max") },
].filter((p) => !process.env.KABUL_PROFIL || process.env.KABUL_PROFIL.split(",").includes(p.id));
// Gelecek hafta (14–20 Ara 2026) seçiliyken beklenen özetler.
const REALISTIC = [
  ["koc-haftalik-izgara.xlsx", "14 görev okundu, 5 satırda seçim gerekiyor, 1 satır atlandı.", true],
  ["koc-izgara.pdf", "14 görev okundu, 5 satırda seçim gerekiyor, 1 satır atlandı.", true],
  ["koc-liste.xlsx", "9 görev okundu, 2 satırda seçim gerekiyor.", false],
  ["koc-google-sheets.csv", "6 görev okundu.", false],
  ["koc-excel-tr.csv", "5 görev okundu.", false],
  ["koc-word-tablo.pdf", "7 görev okundu, 1 satırda seçim gerekiyor, 3 satır atlandı.", true],
];
const canon = (r) => {
  if (!STATIK) return r;
  const [p, q] = r.split("?");
  return (p.endsWith("/") ? p : p + "/") + (q ? "?" + q : "");
};
const sp = (s) => String(s ?? "").replace(/ /g, " ");
const results = [];

async function run(profile) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ ...profile.options, colorScheme: "light" }));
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
  const vp = profile.name;
  const ok = (name, pass, detail = "") => {
    results.push({ profile: vp, name, pass: !!pass, detail: pass ? "" : String(detail) });
    console.log(`${pass ? "  ✓" : "  ✗"} ${vp} · ${name}${pass ? "" : " — " + detail}`);
  };
  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      ok(name, false, e.message.split("\n")[0].slice(0, 200));
      for (let i = 0; i < 3 && (await dialog().count()); i++) await page.keyboard.press("Escape").catch(() => {});
    }
  };
  const act = (loc) => (profile.mobile ? loc.tap() : loc.click());
  const dialog = () => page.getByRole("dialog");
  const fileInput = () => page.locator('[data-testid="program-dosya"]');
  const choose = async (trigger, option) => {
    await act(trigger);
    await act(page.getByRole("option", { name: option, exact: true }));
    await page.waitForTimeout(150);
  };
  const openUpload = async () => {
    const b = page.getByRole("button", { name: "Dosyadan yükle" });
    await b.scrollIntoViewIfNeeded();
    await act(b);
    await dialog().waitFor({ state: "visible", timeout: 6000 });
    await page.waitForTimeout(250);
  };
  const settle = async () => {
    await page.waitForFunction(() => {
      const d = document.querySelector('[role="dialog"]');
      return d && !d.textContent.includes("okunuyor") && (d.querySelector('[role="alert"]') || /görev okundu/.test(d.textContent));
    }, null, { timeout: 30000 });
    const alert = dialog().getByRole("alert");
    if (await alert.count()) return { error: sp(await alert.first().innerText()).split("\n")[0].trim() };
    return { summary: await summaryText() };
  };
  const upload = async (file) => {
    await fileInput().setInputFiles(path.join(FX, file));
    return settle();
  };
  const summaryText = async () => sp(await dialog().getByRole("status").first().innerText()).split("\n").map((s) => s.trim()).filter(Boolean)[1] || "";
  const assignBtn = () => dialog().getByRole("button", { name: /^(\d+ görevi|Görev) ata$/ });
  /** Sayım satırında ve atama düğmesinin üstündeki sonuç metninde sayı satır sonunda, birimi sonraki satırda kalmış mı?
   *  Ayrılan "sayı birim" çiftlerini döndürür (boş dizi = sorun yok). */
  const splitCounts = () =>
    page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const btn = [...(d?.querySelectorAll("button[aria-describedby]") ?? [])].find((b) => /ata$/.test(b.textContent.trim()));
      const els = [d?.querySelector('[role="status"]'), btn ? document.getElementById(btn.getAttribute("aria-describedby")) : null].filter(Boolean);
      const bad = [];
      for (const el of els) {
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          const re = /(\d+)[ \u00a0](\S+)/g;
          let m;
          while ((m = re.exec(n.nodeValue))) {
            const a = document.createRange();
            a.setStart(n, m.index);
            a.setEnd(n, m.index + m[1].length);
            const b = document.createRange();
            b.setStart(n, m.index + m[1].length + 1);
            b.setEnd(n, m.index + m[0].length);
            const ra = a.getClientRects()[0];
            const rb = b.getClientRects()[0];
            if (ra && rb && rb.top > ra.top + ra.height / 2) bad.push(m[0]);
          }
        }
      }
      return bad;
    });
  const assignLabel = async () => sp(await assignBtn().innerText()).trim();
  const removeLine = () => dialog().getByText(/^Bu haftalardaki \d+\seski koç görevi kaldırılır\.$/);
  const closed = () => dialog().waitFor({ state: "hidden", timeout: 6000 });
  const closeDialog = async () => {
    for (let i = 0; i < 3 && (await dialog().count()); i++) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
    }
    await closed();
  };
  const week = async (which) => {
    await act(page.getByRole("radio", { name: which === "next" ? /^Gelecek hafta/ : "Bu hafta" }));
    await page.waitForTimeout(150);
  };
  const table = async () => {
    const r = page.getByRole("radio", { name: "Tablo" });
    if ((await r.getAttribute("aria-checked")) !== "true") await act(r);
    await page.waitForTimeout(100);
  };
  /** Planın parmak izi: seçili haftanın tablo satırları (gün, ders, tür, konu, soru, süre, durum) ve taslak sayısı.
   *  DOM'dan okunur; pencere açıkken arka plandaki plan aria-hidden olsa da okunabilir. */
  const fp = () =>
    page.evaluate(() => {
      const ul = document.querySelector('ul[aria-label="Haftanın görevleri"]');
      const rows = ul
        ? [...ul.children].map((li) => [...li.querySelectorAll("*")].filter((n) => n.children.length === 0 && n.getClientRects().length && n.textContent.trim()).map((n) => n.textContent.trim()).join(" | ")).sort()
        : null;
      const drafts = [...document.querySelectorAll("body *")].filter((n) => n.children.length === 0 && /^\d+ taslak görev$/.test(n.textContent.trim())).map((n) => n.textContent.trim());
      return JSON.stringify({ rows, drafts });
    });
  /** İki parmak izi arasındaki fark (eksilen ve eklenen satırlar, taslak sayısı). */
  const fpDiff = (a, b) => {
    const A = JSON.parse(a);
    const Bx = JSON.parse(b);
    const minus = (A.rows ?? []).filter((x) => !(Bx.rows ?? []).includes(x));
    const plus = (Bx.rows ?? []).filter((x) => !(A.rows ?? []).includes(x));
    return `eksilen ${JSON.stringify(minus).slice(0, 160)}; eklenen ${JSON.stringify(plus).slice(0, 160)}; taslak ${JSON.stringify(A.drafts)} → ${JSON.stringify(Bx.drafts)}`;
  };
  const rows = () => page.getByRole("list", { name: "Haftanın görevleri" }).locator(":scope > li");
  const count = (text) => page.getByText(text, { exact: true }).filter({ visible: true }).count();
  const rowOf = (text) => rows().filter({ has: page.getByText(text, { exact: true }) }).filter({ visible: true });
  const toCtx = async (who) => {
    await act(page.getByRole("button", { name: /Bağlamı değiştir/ }));
    await act(page.getByRole("menuitemradio", { name: new RegExp(`^${who}`) }));
    await page.waitForURL(who === "Öğrenci" ? /\/ogrenci\/?$/ : /\/koc\/?$/, { timeout: 15000 });
    await page.waitForTimeout(300);
  };
  /** Öğrenci "Bugün" ekranındaki görevlerin işaretleme düğmeleri (ad ve durum). */
  const studentToday = () =>
    page.evaluate(() =>
      JSON.stringify([...document.querySelectorAll("button[aria-pressed]")].map((b) => `${b.getAttribute("aria-label")}=${b.getAttribute("aria-pressed")}`).filter((s) => /işaretle=/.test(s)).sort()),
    );
  /** Koç ana ekranından Elif'in plan sekmesine uygulama içinden gider (sayfa yenilenmez, durum korunur). */
  const elifPlan = async () => {
    await act(page.getByRole("link", { name: /Elif Aksoy/ }).filter({ visible: true }).first());
    if (!profile.mobile) await act(page.locator('a[href*="/koc/ogrenciler/elif"][href*="sekme=plan"]').filter({ visible: true }).first());
    await page.waitForURL(/\/koc\/ogrenciler\/elif/, { timeout: 15000 });
    await act(page.getByRole("tab", { name: "Plan" }));
    await page.waitForTimeout(200);
  };
  // Seçili hafta sayfa yenilense de korunur: her başlangıçta açıkça "Bu hafta" seçilir.
  const fresh = async () => {
    await page.goto(B + canon("/koc/ogrenciler/elif?sekme=plan"), { waitUntil: "networkidle" });
    await week("this");
    await table();
  };

  /* ---------------- S: atama güvenliği (bu hafta, değiştirilecek bekleyen görevler var) ---------------- */
  await step("S atama güvenliği", async () => {
    await page.goto(B + canon("/ogrenci"), { waitUntil: "networkidle" });
    const studentBefore = await studentToday();
    await fresh();
    const thisBefore = await fp();
    await week("next");
    const nextBefore = await fp();
    await week("this");
    ok("S0 parmak izi alındı", JSON.parse(thisBefore).rows?.length > 0 && JSON.parse(studentBefore).length > 0, thisBefore.slice(0, 120));
    const same = async (label) => {
      const now = await fp();
      ok(`${label}: plan değişmedi`, now === thisBefore, fpDiff(thisBefore, now));
    };
    await openUpload();
    let r = await upload("koc-liste.xlsx");
    ok("S1 dosya okundu, atanmadı", /görev okundu/.test(r.summary || "") && (await dialog().isVisible()), JSON.stringify(r));
    await same("S1 dosya seçimi");
    ok("S1a değiştirilecek görev sayısı yazılı", (await removeLine().count()) === 1);
    await choose(dialog().getByRole("combobox", { name: "Okunan sayfa" }), "Geçen hafta");
    await same("S2 sayfa seçimi (Geçen hafta)");
    await choose(dialog().getByRole("combobox", { name: "Okunan sayfa" }), "Bu hafta");
    await same("S2a sayfa seçimi (Bu hafta)");
    await act(dialog().locator("summary", { hasText: "Sütun eşleşmesi" }));
    await choose(dialog().getByRole("combobox", { name: "AÇIKLAMA (7. sütun)" }), "Kullanma");
    await same("S3 sütun eşleşmesi");
    await act(dialog().getByRole("button", { name: "Haftalık tekrar: düzelt" }));
    const edit = dialog().getByRole("listitem", { name: "Satırı düzenle" });
    await edit.waitFor({ timeout: 4000 });
    await choose(edit.getByLabel("Ders", { exact: true }), "Matematik");
    await same("S4 satır düzenlenirken");
    await act(edit.getByRole("button", { name: "Düzeltmeyi kaydet" }));
    ok("S4a düzeltme kaydedildi (yalnızca önizlemede)", await dialog().getByText("Düzelttin.").count());
    await same("S4 satır düzeltme");
    const cb = dialog().getByRole("checkbox", { name: /Üçgenler$/ });
    await act(cb);
    await same("S5 satırı dışarıda bırakma");
    await act(cb);
    await act(dialog().getByRole("radio", { name: /^Seçim gereken/ }));
    await same("S6 süzgeç (Seçim gereken)");
    await act(dialog().getByRole("radio", { name: /^Tümü/ }));
    await act(dialog().getByRole("radio", { name: /Yanına ekle/ }));
    await same("S7 Yanına ekle seçimi");
    await act(dialog().getByRole("radio", { name: /Dosyadakilerle değiştir/ }));
    await same("S7a Dosyadakilerle değiştir seçimi");
    const [chooser] = await Promise.all([page.waitForEvent("filechooser", { timeout: 6000 }), act(dialog().getByRole("button", { name: "Başka dosya seç" }))]);
    await chooser.setFiles(path.join(FX, "koc-izgara.pdf"));
    r = await settle();
    ok("S8 Başka dosya seç: yeni dosya okundu", /görev okundu/.test(r.summary || ""), JSON.stringify(r));
    await same("S8 Başka dosya seç");
    await closeDialog();
    await same("S9 Escape ile kapatma");
    await openUpload();
    await upload("koc-google-sheets.csv");
    await act(dialog().getByRole("button", { name: "Kapat" }));
    await closed();
    await same("S10 Kapat ile kapatma");
    ok("S11 bildirim yok (Plan atandı görünmedi)", !(await page.getByText("Plan atandı").count()));
    await week("next");
    ok("S12 gelecek hafta da değişmedi", (await fp()) === nextBefore, (await fp()).slice(0, 200));
    await toCtx("Öğrenci");
    ok("S13 öğrenci ekranı (Bugün) değişmedi", (await studentToday()) === studentBefore, (await studentToday()).slice(0, 200));
  });

  /* ---------------- R: gerçekçi dosyalar (gelecek hafta) ---------------- */
  await step("R gerçekçi dosyalar", async () => {
    await fresh();
    await week("next");
    await openUpload();
    for (const [f, want, note] of REALISTIC) {
      const r = await upload(f);
      ok(`R ${f}`, r.summary === want, JSON.stringify(r));
      const split = await splitCounts();
      ok(`R ${f}: sayı ile birimi aynı satırda`, split.length === 0, JSON.stringify(split));
      if (note) ok(`R ${f}: not satırı atlananlarda`, (await dialog().getByText(/Not satırı; görev bilgisi yok/).count()) > 0);
    }
    const r = await upload("koc-google-sheets.csv");
    ok("R1 Google E-Tablolar CSV atanmaya hazır", r.summary === "6 görev okundu." && (await assignLabel()) === "6 görevi ata", await assignLabel().catch(() => ""));
    if (profile.mobile) {
      const h = (await assignBtn().boundingBox())?.height ?? 0;
      ok("R2 telefonda atama düğmesi 44 px", h >= 44, `${h}px`);
      ok("R3 pencerede yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    }
    await act(assignBtn());
    await closed();
    ok("R4 Plan atandı", await page.getByText("Plan atandı").first().isVisible());
    ok("R5 gelecek hafta 6 görev", (await rows().count()) === 6, await rows().count());
  });

  /* ---------------- T: aynı dosya iki kez ---------------- */
  await step("T aynı dosya iki kez", async () => {
    await openUpload();
    await upload("koc-google-sheets.csv");
    ok("T1 değiştir varsayılan, 6 eski görev kaldırılır", (await dialog().getByText("Bu haftalardaki 6 eski koç görevi kaldırılır.", { exact: true }).count()) === 1);
    await act(assignBtn());
    await closed();
    ok("T2 değiştir: çoğalmadı (6)", (await rows().count()) === 6, await rows().count());
    await openUpload();
    await upload("koc-google-sheets.csv");
    await act(dialog().getByRole("radio", { name: /Yanına ekle/ }));
    ok("T3 yanına ekle: hepsi yinelenen", (await summaryText()) === "6 görev okundu, 6 satır yinelenen." && (await assignBtn().isDisabled()), await summaryText());
    await closeDialog();
    ok("T4 yanına ekle kapatılınca da 6", (await rows().count()) === 6, await rows().count());
  });

  /* ---------------- U: çift tıklama ---------------- */
  await step("U çift tıklama", async () => {
    await openUpload();
    await upload("koc-excel-tr.csv");
    const a = assignBtn();
    ok("U1 5 görev hazır, 6 eski görev değişecek", (await assignLabel()) === "5 görevi ata" && (await dialog().getByText("Bu haftalardaki 6 eski koç görevi kaldırılır.", { exact: true }).count()) === 1, await assignLabel());
    await a.evaluate((b) => {
      b.click();
      b.click();
    });
    await closed();
    ok("U2 aynı olay döngüsünde iki tıklama: tek atama (5)", (await rows().count()) === 5, await rows().count());
    await openUpload();
    await upload("koc-word-tablo.pdf");
    ok("U3 Word PDF: 6 görev hazır", (await assignLabel()) === "6 görevi ata", await assignLabel());
    if (profile.mobile) {
      await assignBtn().evaluate((b) => {
        b.click();
        b.click();
      });
    } else await assignBtn().dblclick();
    await closed();
    ok(`U4 ${profile.mobile ? "iki hızlı dokunma" : "gerçek çift tıklama"}: 6 görev + 1 taslak`, (await rows().count()) === 7 && (await page.getByText("1 taslak görev", { exact: true }).count()) === 1, await rows().count());
    ok("U5 Word PDF'in tablo altı notları plana girmedi", !(await count("Genel notlar")) && !(await count("Pazar günü dinlen.")));
  });

  /* ---------------- V: bu haftayı değiştirme, tamamlanan görevler korunur ---------------- */
  const keep = ["Türev — uygulamalar", "Üçgende benzerlik", "Türev — temel kurallar", "Mol kavramı", "Hücre bölünmeleri", "Dil bilgisi — fiilimsiler", "Sinir sistemi", "Mol kavramı — eksikler", "Kalıtım — özet"];
  const gone = ["Elektrik akımı", "Osmanlı kuruluş dönemi", "İntegral — giriş", "Çember ve daire", "Kurtuluş Savaşı", "Elektrik ve manyetizma"];
  const added = ["Basınç", "Sözcükte anlam", "Kimyasal tepkimeler", "Osmanlı kuruluş"];
  await step("V bu haftayı değiştirme", async () => {
    await fresh();
    const before = await rows().count();
    const keepBefore = [];
    for (const t of keep) keepBefore.push(await count(t));
    ok("V0 korunacak görevler başta planda", keepBefore.every((n) => n >= 1), JSON.stringify(keepBefore));
    await openUpload();
    const r = await upload("koc-excel-tr.csv");
    ok("V1 geçmiş gün (Pazartesi 7 Ara) atlanır", r.summary === "4 görev okundu, 1 satır atlandı.", JSON.stringify(r));
    ok("V2 19 bekleyen koç görevi kaldırılacak", (await dialog().getByText("Bu haftalardaki 19 eski koç görevi kaldırılır.", { exact: true }).count()) === 1, await removeLine().allInnerTexts().catch(() => ""));
    ok("V2a sayı ile birimi aynı satırda (sayım ve sonuç metni)", (await splitCounts()).length === 0, JSON.stringify(await splitCounts()));
    await act(assignBtn());
    await closed();
    const after = await rows().count();
    ok("V3 satır sayısı: önce − 19 + 4", after === before - 19 + 4, `${before} → ${after}`);
    const keepAfter = [];
    for (const t of keep) keepAfter.push(await count(t));
    ok("V4 tamamlanan, kısmen yapılan, geçmiş ve öğrencinin görevleri kaldı", JSON.stringify(keepAfter) === JSON.stringify(keepBefore), `${JSON.stringify(keepBefore)} → ${JSON.stringify(keepAfter)}`);
    const goneAfter = [];
    for (const t of gone) goneAfter.push(await count(t));
    ok("V5 bekleyen koç görevleri kaldırıldı", goneAfter.every((n) => n === 0), JSON.stringify(goneAfter));
    const addedAfter = [];
    for (const t of added) addedAfter.push(await count(t));
    ok("V6 dosyadaki 4 görev birer kez eklendi", addedAfter.every((n) => n === 1), JSON.stringify(addedAfter));
    ok("V7 tamamlanan görev hâlâ Tamamlandı", (await rowOf("Türev — uygulamalar").getByText(/Tamamlandı/).count()) > 0);
  });

  /* ---------------- W: öğrenci tamamlar, koç aynı dosyayı yeniden yükler ---------------- */
  await step("W tamamlanan görev korunur", async () => {
    await toCtx("Öğrenci");
    const tog = page.getByRole("button", { name: /Basınç: tamamlandı olarak işaretle$/ }).filter({ visible: true }).first();
    await act(tog);
    await page.waitForTimeout(300);
    ok("W1 öğrenci Basınç'ı tamamladı", (await page.getByRole("button", { name: /Basınç: tamamlandı\. Tamamlanmadı olarak işaretle$/ }).count()) > 0);
    await toCtx("Koç");
    await elifPlan();
    await week("this");
    await table();
    await openUpload();
    await upload("koc-excel-tr.csv");
    ok("W2 yalnızca 3 bekleyen görev değişecek", (await dialog().getByText("Bu haftalardaki 3 eski koç görevi kaldırılır.", { exact: true }).count()) === 1, await removeLine().allInnerTexts().catch(() => ""));
    ok("W3 tamamlanan görev yeniden eklenmeyecek", (await dialog().getByText("Planda zaten var (tamamlandı); eklenmeyecek.", { exact: true }).count()) === 1 && (await assignLabel()) === "3 görevi ata", await assignLabel());
    await act(assignBtn());
    await closed();
    const n = [];
    for (const t of added) n.push(await count(t));
    ok("W4 her görev bir kez (Basınç yinelenmedi)", n.every((x) => x === 1), JSON.stringify(n));
    ok("W5 Basınç koç planında Tamamlandı", (await rowOf("Basınç").getByText(/Tamamlandı/).count()) > 0);
    await toCtx("Öğrenci");
    ok("W6 öğrencide Basınç hâlâ tamamlanmış", (await page.getByRole("button", { name: /Basınç: tamamlandı\. Tamamlanmadı olarak işaretle$/ }).count()) > 0);
  });

  ok("Z1 dış istek yok", external.length === 0, external.slice(0, 3).join(" | "));
  ok("Z2 GET dışında istek yok", nonGet.length === 0, nonGet.slice(0, 3).join(" | "));
  ok("Z3 sayfa hatası yok", errors.length === 0, errors.slice(0, 3).join(" | "));
  if (profile.mobile) ok("Z4 yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await browser.close();
}

(async () => {
  console.log(`odev-kabul · ${engineName} · ${B}${STATIK ? " · statik" : ""}`);
  if (engineName === "chromium") console.log("Not: iPhone profilleri Chromium cihaz öykünmesidir (simülasyon), Safari/WebKit değildir.");
  for (const p of PROFILES) {
    console.log(`\n■ ${p.name}`);
    await run(p);
  }
  const failed = results.filter((r) => !r.pass);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ base: B, engine: engineName, statik: STATIK, simulation: engineName === "chromium", total: results.length, failed: failed.length, results }, null, 1));
  console.log(`\n${results.length - failed.length}/${results.length} denetim geçti`);
  console.log(`SONUÇ: ${failed.length ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => {
  console.error(e);
  console.log("SONUÇ: BAŞARISIZ");
  process.exit(1);
});
