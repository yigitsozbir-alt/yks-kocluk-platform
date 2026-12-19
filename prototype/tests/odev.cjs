// Koç plan sekmesi — dosyadan program yükleme (Excel, CSV, PDF), önizleme, atama güvenliği, Tablo görünümü ve Excel'e aktarma.
//   A) Araç çubuğu: "Dosyadan yükle", "Excel’e aktar", Günler / Tablo seçimi.
//   B) Pencere: gizlilik satırı, boş şablon indirilir (.xlsx, ZIP imzası, yardım sayfası), boş şablon yüklenince "görev satırı yok".
//   C) Okunamayan dosyalar: .xls, .xlsb, adı .xlsx olan ODS, resim, parolalı, bozuk, adı .pdf olan metin, taranmış PDF,
//      kapanmayan tırnaklı CSV → yön gösteren hata; odak pencerede kalır.
//   D) Biçimler: CSV (UTF-8, Windows-1254, virgül, noktalı virgül, sekme), XLSX (tarihli, gün sütunlu, İngilizce başlık, Türkçe
//      karakter, çok sayfalı), PDF (tablo, gün sütunlu, liste, çok sayfalı, taranmış sayfa içeren) → beklenen özetler.
//   K) Önizleme: uyarılar, gizli satır/sütun, yinelenen, HTML metin olarak kalır; sayfa seçimi; sütun eşleşmesi; satırı
//      önizlemede düzeltme (klavye, Escape pencereyi kapatmaz); süre birimi (düzeltmeler korunur); satırı dışarıda bırakma;
//      kapatınca, yenileyince ve okunurken kapatınca hiçbir görev eklenmez.
//   E) Atama: dosya seçmek atamaz; hazır satırlar tek onayla atanır, seçim gereken satırlar taslak kalır; çift tık tek atama.
//   F) Eşitleme: "Dosyadakilerle değiştir" çoğaltmaz; aynı dosya "Yanına ekle" ile yinelenmez (koç isterse ekler).
//   G) Tablo görünümü: seçim bekleyen alanlar boş gelir; ders, soru sayısı, süre yerinde düzeltilir; "Satır ekle" doğrular.
//   H) Excel'e aktar → yeniden yükle → "Dosyadakilerle değiştir": tüm satırlar alan alan aynı kalır.
//   J) Başka öğrenci: pencere temiz açılır; başka dosyayla aynı hafta değiştirilir; ilk öğrencinin planı değişmez.
//   I) Öğrenci tarafı: atanan görevler öğrencinin planında görünür.
//   X) Açık ve koyu tema: pencerenin seçim, önizleme, düzeltme ve hata durumlarında axe (WCAG 2.2 AA) ihlali yok.
//   P) Performans (yalnızca chromium, 4× CPU yavaşlatma): büyük Excel, büyük CSV, çok sayfalı PDF; okuma 15 sn içinde biter,
//      ana iş parçacığında 500 ms'den uzun görev olmaz (sayfa donmaz).
//   Z) Dış istek yok, GET dışında istek yok, sayfa hatası yok; telefonda yatay taşma yok, birincil eylem 44 px.
// Örnek dosyalar: tests/fixtures/odev/ (sentetik; olustur.cjs ve olustur-xlsx.py ile üretildi). Büyük CSV'ler test sırasında üretilir.
// Kullanım: BASE_URL=http://localhost:3100 node tests/odev.cjs [çıktı.json]   (STATIK=1: statik çıktı, adresler sonda / ile)
//           ODEV_GORUNTU=<klasör> verilirse önizleme durumlarının ekran görüntüleri oraya yazılır.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];
const SHOTS = process.env.ODEV_GORUNTU || "";
const FX = path.join(__dirname, "fixtures", "odev");
// Sayım metinlerinde sayı ile birimi bölünmez boşlukla bağlı (telefonda satır sonunda ayrılmasın); karşılaştırmada boşluğa çevrilir.
const sp = (s) => String(s ?? "").replace(/\u00a0/g, " ");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "odev-"));
const AXE = path.join(__dirname, "..", "node_modules", "axe-core", "axe.min.js");

const VIEWPORTS = [
  { name: "1440 masaüstü", width: 1440, height: 900, mobile: false },
  { name: "390 mobil", width: 390, height: 844, mobile: true },
];
// Gelecek hafta (14–20 Ara 2026) seçiliyken beklenen okuma sonuçları.
const FORMATS = [
  ["program-1254.csv", /^3 görev okundu\.$/],
  ["virgul.csv", /^4 görev okundu\.$/],
  ["noktali-virgul.csv", /^3 görev okundu\.$/],
  ["sekme.csv", /^2 görev okundu\.$/],
  ["program-tarihli.xlsx", /^3 görev okundu, 2 satır atlandı\.$/],
  ["program-gunler.xlsx", /^9 görev okundu, 1 satırda seçim gerekiyor\.$/],
  ["farkli-basliklar.xlsx", /^4 görev okundu\.$/],
  ["turkce-karakter.xlsx", /^5 görev okundu\.$/],
  ["cok-sayfali.xlsx", /^3 görev okundu\.$/],
  ["program-tablo.pdf", /^39 görev okundu\.$/],
  ["program-gunler.pdf", /^11 görev okundu, 1 satırda seçim gerekiyor\.$/],
  ["program-liste.pdf", /^4 görev okundu, 1 satırda seçim gerekiyor, 2 satır atlandı\.$/],
  ["cok-sayfa.pdf", /^60 görev okundu\.$/],
  ["karisik.pdf", /^2 görev okundu\.$/],
];
const BAD_FILES = [
  ["eski.xls", "Eski Excel dosyası (.xls) okunamıyor"],
  ["kitap.xlsb", "Excel ikili çalışma kitabı (.xlsb) okunamıyor"],
  ["ods-adi-xlsx.xlsx", "OpenDocument (.ods) dosyası okunamıyor"],
  ["resim.xlsx", "Bu bir resim dosyası"],
  ["sifreli.xlsx", "Excel dosyası parolalı"],
  ["bozuk.xlsx", "Dosya açılamadı"],
  ["sahte.pdf", "Dosya açılamadı"],
  ["taranmis.pdf", "Bu PDF'te okunabilir metin yok"],
  ["kapanmayan-tirnak.csv", "CSV dosyası düzgün okunamadı"],
];
const canon = (r) => {
  if (!STATIK) return r;
  const [p, q] = r.split("?");
  return (p.endsWith("/") ? p : p + "/") + (q ? "?" + q : "");
};
const results = [];
const perf = [];

/** Gelecek haftaya (14–20 Ara) dağılmış, sentetik n görevlik CSV. */
function bigCsv(n) {
  const days = ["14.12.2026", "15.12.2026", "16.12.2026", "17.12.2026", "18.12.2026", "19.12.2026", "20.12.2026"];
  const subj = ["Matematik", "Fizik", "Kimya", "Biyoloji", "Türkçe", "Tarih", "Coğrafya"];
  const lines = ["Tarih;Ders;Tür;Konu;Soru sayısı;Süre (dk)"];
  for (let i = 0; i < n; i++) lines.push(`${days[i % 7]};${subj[(i * 3) % 7]};Soru;Örnek konu ${i + 1};${10 + (i % 30)};${20 + (i % 40)}`);
  const f = path.join(TMP, `buyuk-${n}.csv`);
  fs.writeFileSync(f, "﻿" + lines.join("\r\n"));
  return f;
}

/** Ders ve Branş sütunları birlikte (belirsiz): n satırın her 20.'si gelecek haftada, kalanı geçmiş günde. */
function ambiguousCsv(n) {
  const subj = ["Matematik", "Fizik", "Kimya", "Biyoloji", "Türkçe", "Tarih", "Coğrafya"];
  const lines = ["Tarih;Ders;Branş;Konu;Soru sayısı;Süre (dk)"];
  for (let i = 0; i < n; i++) {
    const day = i % 20 === 0 ? `${14 + ((i / 20) % 7)}.12.2026` : `${String(1 + (i % 28)).padStart(2, "0")}.06.2026`;
    lines.push(`${day};${subj[i % 7]};${i % 2 ? "Sözel" : "Sayısal"};Örnek konu ${i + 1};${10 + (i % 30)};${20 + (i % 40)}`);
  }
  const f = path.join(TMP, `belirsiz-${n}.csv`);
  fs.writeFileSync(f, lines.join("\n"));
  return f;
}

async function scenario(vp) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: "light", acceptDownloads: true }));
  const page = await ctx.newPage();
  const errors = [];
  const external = [];
  const nonGet = [];
  const jsDialogs = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && errors.push(m.text().slice(0, 160)));
  page.on("dialog", (d) => {
    jsDialogs.push(d.message());
    d.dismiss().catch(() => {});
  });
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
      await page.keyboard.press("Escape").catch(() => {});
      await page.keyboard.press("Escape").catch(() => {});
    }
  };
  const act = (loc) => (vp.mobile ? loc.tap() : loc.click());
  const dialog = () => page.getByRole("dialog");
  const fileInput = () => page.locator('[data-testid="program-dosya"]');
  const shot = async (name) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, `${vp.width}-${name}.png`), fullPage: false });
  };
  const openUpload = async () => {
    const b = page.getByRole("button", { name: "Dosyadan yükle" });
    await b.scrollIntoViewIfNeeded();
    await act(b);
    await dialog().waitFor({ state: "visible", timeout: 6000 });
    await page.waitForTimeout(250); // açılış animasyonu
  };
  /** Okuma bitince özet metnini (ya da hata başlığını) döndürür. */
  const settle = async () => {
    await page.waitForFunction(() => {
      const d = document.querySelector('[role="dialog"]');
      return d && !d.textContent.includes("okunuyor") && (d.querySelector('[role="alert"]') || /görev okundu/.test(d.textContent));
    }, null, { timeout: 30000 });
    const alert = dialog().getByRole("alert");
    if (await alert.count()) return { error: (await alert.first().innerText()).split("\n")[0].trim(), text: await alert.first().innerText() };
    const summary = sp(await dialog().getByRole("status").first().innerText()).split("\n").map((s) => s.trim()).filter(Boolean);
    return { summary: summary[1] || "", file: summary[0] };
  };
  const upload = async (file) => {
    await fileInput().setInputFiles(file);
    return settle();
  };
  const summaryText = async () => sp(await dialog().getByRole("status").first().innerText()).split("\n").map((s) => s.trim()).filter(Boolean)[1] || "";
  const closeDialog = async () => {
    await page.keyboard.press("Escape");
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
  };
  // Atanacak görev yoksa düğme "Görev ata" olur ve kapalıdır.
  const assignBtn = () => dialog().getByRole("button", { name: /^(\d+ görevi|Görev) ata$/ });
  const assignLabel = async () => (await assignBtn().innerText()).trim();
  /** Önizlemenin ilk görev satırı pencerenin kaydırılmadan görünen alanına giriyor mu (satırın üst 40 px'i)? */
  const firstRow = () =>
    page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const row = d?.querySelector("li[data-satir]");
      if (!row) return { fits: false, why: "satır yok" };
      let sc = row.parentElement;
      while (sc && sc !== d && !/auto|scroll/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
      const view = sc.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      return { fits: sc.scrollTop === 0 && r.top + 40 <= view.bottom, rowTop: Math.round(r.top - view.top), view: Math.round(view.height) };
    });
  /** Alt bilgideki sonuç metni atama düğmesinin üstünde mi ve düğmeyi açıklıyor mu? */
  const outcome = async () => {
    const btn = assignBtn();
    const id = await btn.getAttribute("aria-describedby");
    const box = await btn.boundingBox();
    return page.evaluate(
      ([id, top]) => {
        const el = id ? document.getElementById(id) : null;
        if (!el) return { text: "", above: false };
        return { text: el.innerText.replace(/\s+/g, " ").trim(), above: el.getBoundingClientRect().bottom <= top };
      },
      [id, box?.y ?? 0],
    );
  };
  const choose = async (trigger, option) => {
    await act(trigger);
    await act(page.getByRole("option", { name: option, exact: true }));
    await page.waitForTimeout(150);
  };
  // Tablo satırları telefon ve masaüstü düzenini birlikte taşır; yalnızca görüneni say.
  const seen = (loc) => loc.filter({ visible: true }).count();
  const review = () => seen(page.getByText("Seçim gerekiyor", { exact: true }));
  const rows = () => page.getByRole("list", { name: "Haftanın görevleri" }).locator(":scope > li");
  const rowTexts = async () =>
    (await rows().evaluateAll((els) => els.map((el) => [...el.querySelectorAll("*")].filter((n) => n.children.length === 0 && n.getClientRects().length && n.textContent.trim()).map((n) => n.textContent.trim()).join(" | ")))).sort();
  const planHas = async (text) => (await seen(page.getByText(text, { exact: true }))) > 0;
  const download = async (loc) => {
    const [d] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), act(loc)]);
    const f = path.join(TMP, `${vp.width}-${d.suggestedFilename()}`);
    await d.saveAs(f);
    return { name: d.suggestedFilename(), file: f, bytes: fs.readFileSync(f) };
  };
  const isXlsx = (buf) => buf.length > 800 && buf[0] === 0x50 && buf[1] === 0x4b && buf.includes("xl/workbook.xml") && buf.includes("xl/worksheets/sheet1.xml");
  const nextWeek = async () => {
    await act(page.getByRole("radio", { name: /Gelecek hafta/ }));
    await page.waitForTimeout(150);
  };

  await page.goto(B + canon("/koc/ogrenciler/elif?sekme=plan"), { waitUntil: "networkidle" });
  await nextWeek();

  await step("A araç çubuğu", async () => {
    ok("A1 Dosyadan yükle düğmesi", await page.getByRole("button", { name: "Dosyadan yükle" }).isEnabled());
    ok("A2 Excel’e aktar düğmesi", await page.getByRole("button", { name: "Excel’e aktar" }).count());
    ok("A3 Günler / Tablo seçimi", (await page.getByRole("radiogroup", { name: "Görünüm" }).getByRole("radio").count()) === 2);
    await act(page.getByRole("button", { name: "Excel’e aktar" }));
    ok("A4 boş haftada aktarma uyarısı", await page.getByText("Bu haftada aktarılacak koç görevi yok").first().isVisible().catch(() => false));
  });

  let template = null;
  await step("B pencere ve şablon", async () => {
    await openUpload();
    ok("B1 başlık", await dialog().getByRole("heading", { name: "Dosyadan program yükle" }).count());
    ok("B2 dosya cihazdan çıkmaz satırı", await dialog().getByText("Dosya bu cihazda okunur; hiçbir yere gönderilmez.").count());
    ok("B3 seçmek atamaz bilgisi", await dialog().getByText(/Dosya seçmek görev atamaz/).count());
    ok("B3a seçim ekranında tam açıklama", await dialog().getByText(/Excel \(\.xlsx\), CSV ya da PDF yükleyebilirsin\.$/).count());
    if (vp.mobile) {
      const h = (await dialog().getByRole("button", { name: "Dosya seç" }).boundingBox())?.height ?? 0;
      ok("B4 telefonda Dosya seç 44 px", h >= 44, `${h}px`);
    }
    template = await download(dialog().getByRole("button", { name: "Boş şablonu indir" }));
    ok("B5 şablon dosya adı", template.name === "haftalik-program-sablonu.xlsx", template.name);
    ok("B6 şablon geçerli .xlsx", isXlsx(template.bytes), `${template.bytes.length} bayt`);
    ok("B7 şablonda yardım ve örnek sayfaları", template.bytes.includes("Nasıl doldurulur") && template.bytes.includes("Örnek (okunmaz)"));
    const r = await upload(template.file);
    ok("B8 boş şablon: görev satırı yok", r.error === "Dosyada görev satırı yok", JSON.stringify(r));
  });

  await step("C okunamayan dosyalar", async () => {
    for (const [f, title] of BAD_FILES) {
      const r = await upload(path.join(FX, f));
      ok(`C ${f}`, r.error === title, JSON.stringify(r));
      if (f === "eski.xls") ok("C .xls için çözüm metni", await dialog().getByText(/Farklı Kaydet/).count());
      if (f === "kapanmayan-tirnak.csv") ok("C CSV hatası satır numarasını söyler", /4\. satırda açılan tırnak/.test(r.text || ""), r.text);
    }
    ok("C hata metninde dosya içeriği yok", !(await dialog().getByRole("alert").innerText()).includes("Kimya"));
    ok("C okuma sonrası odak pencerede", await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')));
    ok("C hata sonrası Başka dosya seç", await dialog().getByRole("button", { name: "Başka dosya seç" }).count());
  });

  await step("D biçimler", async () => {
    for (const [f, re] of FORMATS) {
      const r = await upload(path.join(FX, f));
      ok(`D ${f}`, re.test(r.summary || ""), JSON.stringify(r));
    }
    ok("D çok sayfalı PDF: sayfa sayısı yazılı", (await upload(path.join(FX, "cok-sayfa.pdf"))) && (await dialog().getByText("5 sayfa okundu.").count()));
    await upload(path.join(FX, "karisik.pdf"));
    ok("D taranmış sayfa uyarısı", await dialog().getByText(/2\. sayfada okunabilir metin yok/).count());
  });

  await step("K önizleme", async () => {
    // Uyarılar, gizli satır ve sütun, formül, yinelenen ve HTML içeren hücre
    let r = await upload(path.join(FX, "eksik-veri.xlsx"));
    ok("K1 eksik veri özeti", r.summary === "12 görev okundu, 8 satırda seçim gerekiyor, 1 satır yinelenen, 1 satır atlandı.", JSON.stringify(r));
    // Uyarı kutusu yok: her uyarı ilgili alanın yanında. Seçim yönergesi satır süzgecinin hemen altında, dosya uyarıları dosya adının altında.
    const warn = dialog().getByText("Kontrol etmen gerekenler", { exact: true });
    const guide = dialog().getByText(/^(Uyarı: )?Seçim gereken satırları “Düzelt” ile tamamla\./);
    const filterBox = await dialog().getByRole("radiogroup", { name: "Gösterilen satırlar" }).boundingBox().catch(() => null);
    const guideBox = (await guide.count()) === 1 ? await guide.boundingBox() : null;
    const firstRowBox = await dialog().locator("li[data-satir]").first().boundingBox();
    ok(
      "K2 uyarı kutusu yok; seçim yönergesi süzgecin altında, satırların üstünde",
      (await warn.count()) === 0 && filterBox && guideBox && firstRowBox && guideBox.y >= filterBox.y + filterBox.height - 1 && guideBox.y < firstRowBox.y,
      JSON.stringify({ kutu: await warn.count(), filterBox, guideBox, firstRowBox }),
    );
    const fileWarn = dialog().getByText("Gizli sütun okunmadı: G.");
    const fileNameBox = await dialog().getByText("eksik-veri.xlsx", { exact: true }).boundingBox().catch(() => null);
    const fileWarnBox = (await fileWarn.count()) === 1 ? await fileWarn.boundingBox() : null;
    ok("K2b dosya uyarısı dosya adının altında", fileNameBox && fileWarnBox && fileWarnBox.y > fileNameBox.y && fileWarnBox.y < (filterBox?.y ?? Infinity), JSON.stringify({ fileNameBox, fileWarnBox }));
    if (vp.mobile) {
      const f = await firstRow();
      ok("K2a telefonda ilk görev satırı ilk ekranda (eksik-veri.xlsx)", f.fits, JSON.stringify(f));
    }
    ok("K3 gizli sütun ve okunamayan hücre uyarısı", (await dialog().getByText("Gizli sütun okunmadı: G.").count()) && (await dialog().getByText(/2 hücrenin değeri okunamadı/).count()));
    ok("K4 HTML metin olarak kalır", (await dialog().getByText("<img src=x onerror=alert(1)> Asitler").count()) && (await page.locator('img[src="x"]').count()) === 0);
    ok("K5 yinelenen satır eklenmez", await dialog().getByText("Dosyada 2. satırla aynı; eklenmeyecek.").count());
    ok("K6 gizli satır atlananlarda", await dialog().getByText(/Excel’de gizli satır/).count());
    ok("K7 aralık ve birimsiz süre tahmin edilmez", (await dialog().getByText(/Süre aralık olarak yazılmış/).count()) && (await dialog().getByText(/Süre birimi belli değil/).count()));
    await shot("onizleme-uyari");

    // Sayfa seçimi
    r = await upload(path.join(FX, "cok-sayfali.xlsx"));
    ok("K8 gizli sayfa uyarısı", await dialog().getByText("Gizli sayfa okunmadı: “Eski program”.").count());
    await choose(dialog().getByRole("combobox", { name: "Okunan sayfa" }), "Hafta B");
    ok("K9 ikinci sayfa seçilince yeniden okunur", (await summaryText()) === "2 görev okundu." && (await dialog().getByRole("checkbox", { name: /Kalıtım$/ }).count()), await summaryText());

    // Sütun eşleşmesi
    r = await upload(path.join(FX, "belirsiz-sutun.csv"));
    ok("K10 belirsiz sütun: ders okunmaz", r.summary === "2 görev okundu, 2 satırda seçim gerekiyor." && (await assignLabel()) === "Görev ata" && (await assignBtn().isDisabled()), JSON.stringify(r));
    ok("K10a belirsiz sütun seçimi satırların üstünde", await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const m = [...d.querySelectorAll("details")].find((x) => x.textContent.startsWith("Sütun eşleşmesi"));
      const row = d.querySelector("li[data-satir]");
      return !!m && m.open && !!row && !!(m.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING);
    }));
    await choose(dialog().getByRole("combobox", { name: "Branş (3. sütun)" }), "Kullanma");
    ok("K11 Branş kullanılmayınca dersler okunur", (await summaryText()) === "2 görev okundu." && (await assignLabel()) === "2 görevi ata", await summaryText());
    ok("K11a seçimden sonra odak aynı seçim kutusunda, eşleşme yerinde", await page.evaluate(() => {
      const a = document.activeElement;
      const m = a?.closest("details");
      const row = document.querySelector('[role="dialog"] li[data-satir]');
      return a?.getAttribute("aria-label") === "Branş (3. sütun)" && !!m?.open && !!row && !!(m.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING);
    }));

    // Önizlemede düzeltme, klavye ve Escape
    r = await upload(path.join(FX, "program-satir.csv"));
    ok("K12 program-satir özeti", r.summary === "8 görev okundu, 4 satırda seçim gerekiyor." && (await assignLabel()) === "4 görevi ata", JSON.stringify(r));
    const fixBtn = dialog().getByRole("button", { name: "Bilgi felsefesi: düzelt" });
    await fixBtn.focus();
    await page.keyboard.press("Enter");
    const edit = dialog().getByRole("listitem", { name: "Satırı düzenle" });
    await edit.waitFor({ timeout: 4000 });
    ok("K13 düzeltme açılınca odak satırda", await page.evaluate(() => !!document.activeElement?.closest('[aria-label="Satırı düzenle"]')));
    ok("K14 düzenlerken atama kapalı", await assignBtn().isDisabled());
    ok("K15 seçim bekleyen ders boş gelir", (await edit.getByLabel("Ders", { exact: true }).innerText()).includes("Ders seç"));
    await shot("onizleme-duzeltme");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    ok("K16 Escape düzeltmeyi kapatır, pencere açık kalır", (await dialog().isVisible()) && (await edit.count()) === 0);
    ok("K17 odak düzelt düğmesine döner", await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Bilgi felsefesi: düzelt"));
    await act(fixBtn);
    await edit.waitFor({ timeout: 4000 });
    await act(edit.getByRole("button", { name: "Düzeltmeyi kaydet" }));
    ok("K18 boş ders kaydedilmez", await edit.getByText("Ders seç.").count());
    await choose(edit.getByLabel("Ders", { exact: true }), "Türkçe");
    await act(edit.getByRole("button", { name: "Düzeltmeyi kaydet" }));
    ok("K19 düzeltilen satır atanabilir", (await assignLabel()) === "5 görevi ata" && (await dialog().getByText("Düzelttin.").count()), await assignLabel());

    // Süre birimi: koçun düzeltmesi korunur
    await choose(dialog().getByRole("combobox", { name: "Birimi yazılmamış sürelerin birimi" }), "Saat");
    ok("K20 birim Saat: “2” 2 saat olur", (await assignLabel()) === "6 görevi ata" && (await dialog().getByText(/^Konu · 2 sa/).count()), await assignLabel());
    ok("K21 birim değişince düzeltme korunur", await dialog().getByText("Düzelttin.").count());

    // Satırı dışarıda bırakma
    const cb = dialog().getByRole("checkbox", { name: /Türev — temel kurallar$/ });
    await act(cb);
    ok("K22 dışarıda bırakılan satır sayılmaz", (await assignLabel()) === "5 görevi ata" && (await dialog().getByText(/1\ssatır eklenmez\./).count()), await assignLabel());
    await act(cb);
    ok("K23 yeniden seçilince sayılır", (await assignLabel()) === "6 görevi ata", await assignLabel());

    // Kapatınca hiçbir şey eklenmez
    await closeDialog();
    ok("K24 kapatınca görev eklenmez", !(await planHas("Türev — temel kurallar")) && (await page.getByText(/^\d+ taslak görev$/).count()) === 0);

    // Önizleme açıkken sayfa yenilenirse yarım atama olmaz
    await openUpload();
    await upload(path.join(FX, "program-satir.csv"));
    await page.reload({ waitUntil: "networkidle" });
    await nextWeek();
    ok("K25 yenileyince görev eklenmez", !(await planHas("Türev — temel kurallar")) && (await page.getByText(/^\d+ taslak görev$/).count()) === 0);

    // Okunurken kapatma: geç gelen sonuç yazılmaz
    await openUpload();
    const cdp = engineName === "chromium" ? await ctx.newCDPSession(page) : null;
    if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    await fileInput().setInputFiles(path.join(FX, "buyuk-program.xlsx"));
    const wasReading = await dialog().getByText(/okunuyor/).count();
    await page.keyboard.press("Escape");
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    await page.waitForTimeout(2500);
    if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    ok("K26 okunurken kapatınca pencere kapanır", wasReading > 0, "okuma görülmedi");
    await openUpload();
    ok("K27 yeniden açılınca temiz başlar", (await dialog().getByRole("button", { name: "Dosya seç" }).count()) === 1 && !(await dialog().getByText(/görev okundu/).count()));
    ok("K28 okunurken kapatınca görev eklenmez", !(await page.getByText(/^\d+ taslak görev$/).count()));
    await closeDialog();
  });

  await step("E atama", async () => {
    await openUpload();
    const r = await upload(path.join(FX, "program-satir.csv"));
    ok("E1 CSV özeti", r.summary === "8 görev okundu, 4 satırda seçim gerekiyor.", JSON.stringify(r));
    ok("E2 seçim yönergesi bir kez, uyarı kutusu yok", (await dialog().getByText("Kontrol etmen gerekenler", { exact: true }).count()) === 0 && (await dialog().getByText(/^(Uyarı: )?Seçim gereken satırları “Düzelt” ile tamamla\./).count()) === 1);
    ok("E2a kısa açıklama", (await dialog().getByText(/^Elif Aksoy için\. Gün adı yazılı görevler 14\sAra haftasına yerleşir\.$/).count()) && !(await dialog().getByText(/yükleyebilirsin\.$/).count()));
    const all = dialog().getByRole("radio", { name: "Tümü (8)" });
    const need = dialog().getByRole("radio", { name: "Seçim gereken (4)" });
    ok("E2b süzgeç varsayılanı Tümü", (await all.getAttribute("aria-checked")) === "true" && (await dialog().locator("li[data-satir]").count()) === 8);
    await act(need);
    ok("E2c Seçim gereken: yalnızca 4 satır", (await dialog().locator("li[data-satir]").count()) === 4 && (await dialog().getByText("Seçim gerekiyor", { exact: true }).count()) === 4);
    await act(all);
    ok("E2d Tümü: 8 satır", (await dialog().locator("li[data-satir]").count()) === 8);
    const fix = dialog().getByRole("button", { name: "Bilgi felsefesi: düzelt" });
    ok("E2e sorunlu satırda yazılı Düzelt düğmesi", (await fix.innerText()).trim() === "Düzelt" && (await dialog().getByRole("button", { name: /: düzenle$/ }).count()) === 4);
    const other = dialog().getByRole("button", { name: "Başka dosya seç" });
    const otherBox = await other.boundingBox();
    const rowBox = await dialog().locator("li[data-satir]").first().boundingBox();
    ok("E2f Başka dosya seç dosya adının yanında", (await other.count()) === 1 && otherBox && rowBox && otherBox.y < rowBox.y);
    const o = await outcome();
    ok("E2g sonuç metni atama düğmesinin üstünde", o.above && o.text === "“4 görevi ata” öğrenciye 4 görev gönderir. 4 satır seçim beklediği için taslak olarak kalır.", JSON.stringify(o));
    ok("E3 tahmin yok: ders anlaşılmadı", await dialog().getByText("Ders anlaşılmadı: “Felsefe”").count());
    ok("E4 tahmin yok: birimsiz süre", await dialog().getByText("Süre birimi belli değil (“2”): saat mi, dakika mı?").count());
    ok("E5 boş haftada değiştir seçeneği yok", (await dialog().getByRole("radio", { name: /Dosyadakilerle değiştir/ }).count()) === 0);
    const assign = dialog().getByRole("button", { name: "4 görevi ata" });
    if (vp.mobile) {
      const h = (await assign.boundingBox())?.height ?? 0;
      ok("E6 telefonda birincil eylem 44 px", h >= 44, `${h}px`);
      ok("E7 pencerede yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    }
    await shot("onizleme-atama");
    // Çift tıklama: iki tıklama aynı olay döngüsünde gelir.
    await assign.evaluate((b) => {
      b.click();
      b.click();
    });
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    ok("E8 bildirim: Plan atandı", await page.getByText("Plan atandı").first().isVisible());
    ok("E9 4 taslak kaldı", await page.getByText("4 taslak görev", { exact: true }).count());
    ok("E10 seçim bekleyen taslak atanamaz", await page.getByRole("button", { name: "Öğrenciye ata" }).isDisabled());
    ok("E11 planda Seçim gerekiyor rozeti", (await review()) === 4, await review());
    await act(page.getByRole("radio", { name: "Tablo" }));
    ok("E12 çift tık tek atama: 8 satır", (await rows().count()) === 8, await rows().count());
  });

  await step("F eşitleme", async () => {
    await openUpload();
    await upload(path.join(FX, "program-satir.csv"));
    const replace = dialog().getByRole("radio", { name: /Dosyadakilerle değiştir/ });
    ok("F1 değiştir varsayılan", (await replace.getAttribute("aria-checked")) === "true" || (await replace.isChecked().catch(() => false)));
    ok("F2 kaldırılacak sayı yazılı", await dialog().getByText(/^Bu haftalardaki 8\seski koç görevi kaldırılır\.$/).count());
    let o = await outcome();
    ok("F2a kaldırılacak eski görev sayısı atama düğmesinin üstünde", o.above && o.text.endsWith("Bu haftalardaki 8 eski koç görevi kaldırılır."), JSON.stringify(o));
    if (vp.mobile) {
      const f = await firstRow();
      ok("F2b telefonda ilk görev satırı ilk ekranda (değiştir seçenekleriyle)", f.fits, JSON.stringify(f));
    }
    await act(dialog().getByRole("button", { name: "4 görevi ata" }));
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    ok("F3 değiştir: satırlar çoğalmadı", (await rows().count()) === 8, await rows().count());
    await openUpload();
    await upload(path.join(FX, "program-satir.csv"));
    await act(dialog().getByRole("radio", { name: /Yanına ekle/ }));
    o = await outcome();
    ok("F3a yanına ekle: hiçbir görev kaldırılmaz", o.text.endsWith("Hiçbir görev kaldırılmaz.") && !o.text.includes("eski koç görevi"), JSON.stringify(o));
    ok("F4 aynı dosya yanına: hepsi yinelenen", (await summaryText()) === "8 görev okundu, 4 satırda seçim gerekiyor, 8 satır yinelenen." && (await dialog().getByText(/^Planda zaten var/).count()) === 8, await summaryText());
    ok("F5 yinelenenler eklenmez", (await dialog().getByText(/8\ssatır eklenmez\./).count()) && (await assignBtn().isDisabled()) && (await dialog().getByRole("button", { name: "Taslak olarak ekle" }).isDisabled()));
    await act(dialog().getByRole("checkbox", { name: /Paragraf$/ }));
    ok("F6 koç isterse yinelenen eklenir", (await dialog().getByText("Planda zaten var (bekliyor); yine de eklenecek.").count()) && (await assignLabel()) === "1 görevi ata", await assignLabel());
    await act(dialog().getByRole("button", { name: "Taslak olarak ekle" }));
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    ok("F7 yanına ekle: 9 satır", (await rows().count()) === 9, await rows().count());
    ok("F8 5 taslak", await page.getByText("5 taslak görev", { exact: true }).count());
    await openUpload();
    await upload(path.join(FX, "program-satir.csv"));
    ok("F9 taslaklar da değiştirilir", (await dialog().getByText(/^Bu haftalardaki 9\seski koç görevi kaldırılır\.$/).count()) && (await outcome()).text.endsWith("Bu haftalardaki 9 eski koç görevi kaldırılır."));
    await act(dialog().getByRole("button", { name: "4 görevi ata" }));
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    ok("F10 yeniden 8 satır", (await rows().count()) === 8, await rows().count());
  });

  await step("G tablo düzenleme", async () => {
    await act(page.getByRole("button", { name: "Bilgi felsefesi: düzelt" }));
    let edit = page.getByRole("listitem", { name: "Satırı düzenle" });
    ok("G1 seçim bekleyen ders boş gelir", (await edit.getByLabel("Ders", { exact: true }).innerText()).includes("Ders seç"));
    await choose(edit.getByLabel("Ders", { exact: true }), "Türkçe");
    await act(edit.getByRole("button", { name: "Satırı kaydet" }));
    ok("G2 ders seçilince düzeldi", (await review()) === 3, await review());
    await act(page.getByRole("button", { name: "Hücre: düzelt" }));
    edit = page.getByRole("listitem", { name: "Satırı düzenle" });
    await act(edit.getByRole("button", { name: "Satırı kaydet" }));
    ok("G3 soru sayısı boşken kaydetmez", await edit.getByText("1–300 arası.").count());
    await edit.getByLabel("Soru", { exact: true }).fill("30");
    await edit.getByLabel("Soru", { exact: true }).press("Enter");
    ok("G4 Enter ile kaydedildi", (await review()) === 2, await review());
    await act(page.getByRole("button", { name: "TYT genel deneme: düzelt" }));
    edit = page.getByRole("listitem", { name: "Satırı düzenle" });
    await edit.getByLabel("Soru", { exact: true }).fill("120");
    await edit.getByLabel("Soru", { exact: true }).press("Enter");
    ok("G5 deneme soru sayısı", (await review()) === 1, await review());
    await act(page.getByRole("button", { name: "İklim tipleri: düzelt" }));
    edit = page.getByRole("listitem", { name: "Satırı düzenle" });
    ok("G6 seçim bekleyen süre boş gelir", (await edit.getByLabel("Süre (dk)", { exact: true }).inputValue()) === "");
    await act(edit.getByRole("button", { name: "Satırı kaydet" }));
    ok("G7 süre boşken kaydetmez", await edit.getByText("5–600 dk.").count());
    await edit.getByLabel("Süre (dk)", { exact: true }).fill("120");
    await edit.getByLabel("Süre (dk)", { exact: true }).press("Enter");
    ok("G8 tüm seçimler tamam", (await review()) === 0, await review());
    ok("G9 artık atanabilir", await page.getByRole("button", { name: "Öğrenciye ata" }).isEnabled());
    await act(page.getByRole("button", { name: "Satır ekle" }));
    const fresh = page.getByRole("listitem", { name: "Yeni satır" });
    await act(fresh.getByRole("button", { name: "Satırı ekle" }));
    ok("G10 yeni satır: konu zorunlu", await fresh.getByText("Konu yaz.").count());
    await fresh.getByLabel("Konu", { exact: true }).fill("Olasılık tekrar testi");
    await fresh.getByLabel("Konu", { exact: true }).press("Enter");
    ok("G11 yeni satır eklendi", (await rows().count()) === 9, await rows().count());
    ok("G12 odak Satır ekle düğmesine döndü", await page.evaluate(() => document.activeElement?.textContent?.trim() === "Satır ekle"));
  });

  let elifRows = [];
  await step("H Excel'e aktar ve geri yükle", async () => {
    await act(page.getByRole("button", { name: "Öğrenciye ata" }));
    await dialog().waitFor({ state: "visible", timeout: 6000 });
    await act(dialog().getByRole("button", { name: "Ata", exact: true }));
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    ok("H1 taslak kalmadı", (await page.getByText(/^\d+ taslak görev$/).count()) === 0);
    const before = await rowTexts();
    const x = await download(page.getByRole("button", { name: "Excel’e aktar" }));
    ok("H2 dosya adı", x.name === "haftalik-program-elif-aksoy-2026-12-14.xlsx", x.name);
    ok("H3 geçerli .xlsx", isXlsx(x.bytes), `${x.bytes.length} bayt`);
    await openUpload();
    const r = await upload(x.file);
    ok("H4 aktarılan dosya geri okunur", r.summary === "9 görev okundu." && (await assignLabel()) === "9 görevi ata", JSON.stringify(r));
    ok("H5 değiştirilecek sayı", await dialog().getByText(/^Bu haftalardaki 9\seski koç görevi kaldırılır\.$/).count());
    await act(assignBtn());
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    const after = await rowTexts();
    elifRows = after;
    ok("H6 geri yüklenen satırlar alan alan aynı", after.length === 9 && JSON.stringify(before) === JSON.stringify(after), JSON.stringify(before.filter((t, i) => t !== after[i]).slice(0, 2)) + " ≠ " + JSON.stringify(after.filter((t, i) => t !== before[i]).slice(0, 2)));
  });

  /** Öğrenci listesinden öğrencinin plan sekmesine uygulama içinden gider (sayfa yeniden yüklenmez, durum korunur). */
  const openStudentPlan = async (name, id) => {
    await act(page.getByRole("link", { name: "Öğrenciler" }).first());
    await page.waitForURL(/\/koc\/?$/, { timeout: 15000 });
    await act(page.getByRole("link", { name: new RegExp(name) }).filter({ visible: true }).first());
    // Masaüstünde kart yan paneli açar (mevcut davranış); plan bağlantısı paneldedir.
    if (!vp.mobile) await act(page.locator(`a[href*="/koc/ogrenciler/${id}"][href*="sekme=plan"]`).filter({ visible: true }).first());
    await page.waitForURL(new RegExp(`/koc/ogrenciler/${id}`), { timeout: 15000 });
    await act(page.getByRole("tab", { name: "Plan" }));
    await nextWeek();
  };

  await step("J başka öğrenci", async () => {
    await openStudentPlan("Mert Kaya", "mert");
    await openUpload();
    ok("J1 pencere temiz açılır", (await dialog().getByRole("button", { name: "Dosya seç" }).count()) === 1 && !(await dialog().getByText(/görev okundu/).count()));
    let r = await upload(path.join(FX, "program-gunler.xlsx"));
    ok("J2 ilk dosya", r.summary === "9 görev okundu, 1 satırda seçim gerekiyor." && (await dialog().getByRole("radio", { name: /Dosyadakilerle değiştir/ }).count()) === 0, JSON.stringify(r));
    if (vp.mobile) {
      const f = await firstRow();
      ok("J2a telefonda ilk görev satırı ilk ekranda (program-gunler.xlsx)", f.fits, JSON.stringify(f));
    }
    ok("J2b değiştirilecek görev yokken kaldırma satırı yok", !(await outcome()).text.includes("kaldırıl"));
    await act(dialog().getByRole("button", { name: "8 görevi ata" }));
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    await act(page.getByRole("radio", { name: "Tablo" }));
    ok("J3 Mert: 9 satır", (await rows().count()) === 9, await rows().count());
    await openUpload();
    r = await upload(path.join(FX, "cok-sayfali.xlsx"));
    ok("J4 aynı hafta başka dosya: değiştir önerilir", (await dialog().getByText(/^Bu haftalardaki 9\seski koç görevi kaldırılır\.$/).count()) && (await assignLabel()) === "3 görevi ata", JSON.stringify(r));
    await act(assignBtn());
    await dialog().waitFor({ state: "hidden", timeout: 6000 });
    ok("J5 Mert: yalnızca yeni dosyanın 3 satırı", (await rows().count()) === 3 && (await planHas("Fonksiyonlar")) && !(await planHas("Türev")), await rows().count());
    await openStudentPlan("Elif Aksoy", "elif");
    if ((await page.getByRole("radio", { name: "Tablo" }).getAttribute("aria-checked")) !== "true") await act(page.getByRole("radio", { name: "Tablo" }));
    ok("J6 Elif'in planı değişmedi", JSON.stringify(await rowTexts()) === JSON.stringify(elifRows), (await rows().count()) + " satır");
  });

  await step("I öğrenci tarafı", async () => {
    await act(page.getByRole("button", { name: /Bağlamı değiştir/ }));
    await act(page.getByRole("menuitemradio", { name: /^Öğrenci/ }));
    await page.waitForURL(/\/ogrenci\/?$/, { timeout: 8000 });
    await act(page.getByRole("link", { name: "Plan", exact: true }).first());
    await page.waitForURL(/\/ogrenci\/plan/, { timeout: 8000 });
    await act(page.getByRole("button", { name: "Sonraki hafta" }));
    await page.waitForTimeout(250);
    // Telefonda plan tek gün gösterir: önce o günü seç.
    const shows = async (text, day) => {
      const pick = page.getByRole("group", { name: "Gün seç" }).getByRole("button", { name: new RegExp(day) });
      if (await seen(pick)) await act(pick.filter({ visible: true }));
      return (await seen(page.getByText(text, { exact: true }))) > 0;
    };
    ok("I1 atanan görev öğrencide", await shows("Türev — temel kurallar", "Pazartesi, 14 Aralık"));
    ok("I2 düzeltilen taslak da atandı", await shows("Bilgi felsefesi", "Çarşamba, 16 Aralık"));
    ok("I3 tabloda eklenen satır atandı", await shows("Olasılık tekrar testi", "Pazar, 20 Aralık"));
    ok("I4 başka öğrencinin dosyası görünmez", !(await shows("Fonksiyonlar", "Pazartesi, 14 Aralık")));
  });

  ok("Z1 dış istek yok", external.length === 0, external.slice(0, 3).join(" | "));
  ok("Z2 GET dışında istek yok", nonGet.length === 0, nonGet.slice(0, 3).join(" | "));
  ok("Z3 sayfa hatası yok", errors.length === 0, errors.slice(0, 3).join(" | "));
  ok("Z4 betik iletişim kutusu açılmadı", jsDialogs.length === 0, jsDialogs.join(" | "));
  if (vp.mobile) ok("Z5 yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await browser.close();
}

/** Açık ve koyu temada pencerenin durumlarını axe ile tarar. */
async function themes(vp) {
  const browser = await engine.launch();
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: theme }));
    const page = await ctx.newPage();
    await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme);
    const name = `${vp.name} ${theme === "dark" ? "koyu" : "açık"}`;
    const ok = (n, pass, detail = "") => {
      results.push({ viewport: name, name: n, pass: !!pass, detail: pass ? "" : String(detail) });
      console.log(`${pass ? "  ✓" : "  ✗"} ${name} · ${n}${pass ? "" : " — " + detail}`);
    };
    const act = (loc) => (vp.mobile ? loc.tap() : loc.click());
    const dialog = () => page.getByRole("dialog");
    const scan = async () => {
      if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
      return page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
        return r.violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].target.join(" ")}`);
      });
    };
    const settle = () =>
      page.waitForFunction(() => {
        const d = document.querySelector('[role="dialog"]');
        return d && !d.textContent.includes("okunuyor") && (d.querySelector('[role="alert"]') || /görev okundu/.test(d.textContent));
      }, null, { timeout: 20000 });
    try {
      await page.goto(B + canon("/koc/ogrenciler/elif?sekme=plan"), { waitUntil: "networkidle" });
      const dark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
      ok("X0 tema etkin", dark === (theme === "dark"), dark ? "koyu" : "açık");
      await act(page.getByRole("radio", { name: /Gelecek hafta/ }));
      await act(page.getByRole("button", { name: "Dosyadan yükle" }));
      await dialog().waitFor({ state: "visible" });
      await page.waitForTimeout(350);
      let v = await scan();
      ok("X1 seçim ekranı axe", v.length === 0, v.join(" | "));
      await page.locator('[data-testid="program-dosya"]').setInputFiles(path.join(FX, "eksik-veri.xlsx"));
      await settle();
      await page.waitForTimeout(200);
      v = await scan();
      ok("X2 önizleme (uyarılar, sorunlar, yinelenen) axe", v.length === 0, v.join(" | "));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp.width}-${theme}-onizleme.png`) });
      await act(dialog().getByRole("button", { name: "Formül sonuçsuz: düzelt" }));
      await dialog().getByRole("listitem", { name: "Satırı düzenle" }).waitFor();
      v = await scan();
      ok("X3 önizlemede düzeltme axe", v.length === 0, v.join(" | "));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp.width}-${theme}-duzeltme.png`) });
      await page.keyboard.press("Escape");
      await page.locator('[data-testid="program-dosya"]').setInputFiles(path.join(FX, "belirsiz-sutun.csv"));
      await settle();
      v = await scan();
      ok("X4 sütun eşleşmesi axe", v.length === 0, v.join(" | "));
      await page.locator('[data-testid="program-dosya"]').setInputFiles(path.join(FX, "kapanmayan-tirnak.csv"));
      await settle();
      v = await scan();
      ok("X5 hata ekranı axe", v.length === 0, v.join(" | "));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp.width}-${theme}-hata.png`) });
      if (vp.mobile) ok("X6 yatay taşma yok", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    } catch (e) {
      ok("X tema taraması", false, e.message.split("\n")[0].slice(0, 200));
    }
    await ctx.close();
  }
  await browser.close();
}

/** Büyük dosyalar: 4× CPU yavaşlatmayla okuma süresi ve en uzun ana iş parçacığı görevi. */
async function performance(vp) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile }));
  const page = await ctx.newPage();
  const name = `${vp.name} 4× CPU`;
  const ok = (n, pass, detail = "") => {
    results.push({ viewport: name, name: n, pass: !!pass, detail: pass ? "" : String(detail) });
    console.log(`${pass ? "  ✓" : "  ✗"} ${name} · ${n}${pass ? "" : " — " + detail}${pass && detail ? " (" + detail + ")" : ""}`);
  };
  const act = (loc) => (vp.mobile ? loc.tap() : loc.click());
  const dialog = () => page.getByRole("dialog");
  try {
    await page.goto(B + canon("/koc/ogrenciler/elif?sekme=plan"), { waitUntil: "networkidle" });
    await act(page.getByRole("radio", { name: /Gelecek hafta/ }));
    await act(page.getByRole("button", { name: "Dosyadan yükle" }));
    await dialog().waitFor({ state: "visible" });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const cases = [
      ["buyuk-program.xlsx (4000 satır)", path.join(FX, "buyuk-program.xlsx"), /^182 görev okundu/],
      ["üretilmiş CSV (280 görev)", bigCsv(280), /^280 görev okundu/],
      ["üretilmiş CSV (5000 satır)", bigCsv(5000), null],
      ["cok-sayfa.pdf (5 sayfa)", path.join(FX, "cok-sayfa.pdf"), /^60 görev okundu/],
    ];
    for (const [label, file, re] of cases) {
      await page.evaluate(() => {
        window.__lt = 0;
        window.__obs?.disconnect();
        window.__obs = new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lt = Math.max(window.__lt, e.duration))));
        window.__obs.observe({ type: "longtask" });
      });
      const t0 = Date.now();
      await page.locator('[data-testid="program-dosya"]').setInputFiles(file);
      await page.waitForFunction(() => {
        const d = document.querySelector('[role="dialog"]');
        return d && !d.textContent.includes("okunuyor") && (d.querySelector('[role="alert"]') || /görev okundu/.test(d.textContent));
      }, null, { timeout: 60000 });
      const ms = Date.now() - t0;
      await page.waitForTimeout(300);
      const longest = Math.round(await page.evaluate(() => window.__lt));
      const alert = dialog().getByRole("alert");
      const text = (await alert.count()) ? (await alert.innerText()).split("\n")[0] : sp(await dialog().getByRole("status").first().innerText()).split("\n").map((x) => x.trim()).filter(Boolean)[1] || "";
      perf.push({ viewport: vp.name, file: label, ms, longestTaskMs: longest, result: text });
      const expected = re ? re.test(text) : text === "Dosyada çok fazla görev var";
      ok(`P ${label}: sonuç`, expected, text);
      ok(`P ${label}: 15 sn içinde`, ms < 15000, `${ms} ms`);
      ok(`P ${label}: donma yok (en uzun ana görev < 500 ms)`, longest < 500, `en uzun görev ${longest} ms, toplam ${ms} ms`);
    }
    // Büyük tabloda koç sütun eşleşmesini değiştirir: tablo yeniden yorumlanırken ekran donmaz, atama düğmesi kapalıdır.
    {
      const label = "belirsiz CSV (4000 satır): Branş → Kullanma";
      await page.locator('[data-testid="program-dosya"]').setInputFiles(ambiguousCsv(4000));
      await page.waitForFunction(() => /görev okundu/.test(document.querySelector('[role="dialog"]')?.textContent || ""), null, { timeout: 60000 });
      const before = sp(await dialog().getByRole("status").first().innerText()).split("\n").map((x) => x.trim()).filter(Boolean)[1] || "";
      ok(`P ${label}: önce seçim istenir`, before === "200 görev okundu, 200 satırda seçim gerekiyor, 3800 satır atlandı.", before);
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        window.__lt = 0;
        window.__obs?.disconnect();
        window.__obs = new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lt = Math.max(window.__lt, e.duration))));
        window.__obs.observe({ type: "longtask" });
        // Seçim uygulanırken atama düğmeleri kapalı mı (her DOM değişikliğinde bakılır)?
        window.__busy = [];
        window.__mo?.disconnect();
        const d = document.querySelector('[role="dialog"]');
        window.__mo = new MutationObserver(() => {
          if (!d.textContent.includes("Seçim uygulanıyor")) return;
          const btns = [...d.querySelectorAll("button")].filter((b) => /^(\d+ görevi|Görev) ata$|^Taslak olarak ekle$/.test(b.textContent.trim()));
          window.__busy.push(btns.length === 2 && btns.every((b) => b.disabled));
        });
        window.__mo.observe(d, { subtree: true, childList: true, characterData: true, attributes: true });
      });
      const t0 = Date.now();
      await act(dialog().getByRole("combobox", { name: "Branş (3. sütun)" }));
      await act(page.getByRole("option", { name: "Kullanma", exact: true }));
      await page.waitForFunction(() => {
        const d = document.querySelector('[role="dialog"]');
        return d && !d.textContent.includes("Seçim uygulanıyor") && !/satırda seçim gerekiyor/.test(d.querySelector('[role="status"]')?.textContent || "");
      }, null, { timeout: 60000 });
      const ms = Date.now() - t0;
      await page.waitForTimeout(300);
      const longest = Math.round(await page.evaluate(() => window.__lt));
      const busy = await page.evaluate(() => (window.__mo.disconnect(), window.__busy));
      const text = sp(await dialog().getByRole("status").first().innerText()).split("\n").map((x) => x.trim()).filter(Boolean)[1] || "";
      perf.push({ viewport: vp.name, file: label, ms, longestTaskMs: longest, result: text });
      ok(`P ${label}: sonuç`, text === "200 görev okundu, 3800 satır atlandı." && (await dialog().getByRole("button", { name: "200 görevi ata" }).isEnabled()), text);
      ok(`P ${label}: uygulanırken "Seçim uygulanıyor" görünür, atama düğmeleri kapalı`, busy.length > 0 && busy.every(Boolean), JSON.stringify(busy.slice(0, 5)));
      ok(`P ${label}: 15 sn içinde`, ms < 15000, `${ms} ms`);
      ok(`P ${label}: donma yok (en uzun ana görev < 500 ms)`, longest < 500, `en uzun görev ${longest} ms, toplam ${ms} ms`);
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  } catch (e) {
    ok("P performans", false, e.message.split("\n")[0].slice(0, 200));
  }
  await browser.close();
}

(async () => {
  console.log(`odev · ${engineName} · ${B}${STATIK ? " · statik" : ""}`);
  for (const vp of VIEWPORTS) {
    console.log(`\n■ ${vp.name}`);
    await scenario(vp);
    await themes(vp);
    if (engineName === "chromium") await performance(vp);
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  const failed = results.filter((r) => !r.pass);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ base: B, engine: engineName, statik: STATIK, total: results.length, failed: failed.length, perf, results }, null, 1));
  if (perf.length) {
    console.log("\nPerformans (4× CPU):");
    for (const p of perf) console.log(`  ${p.viewport} · ${p.file}: ${p.ms} ms, en uzun ana görev ${p.longestTaskMs} ms → ${p.result}`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} denetim geçti`);
  console.log(`SONUÇ: ${failed.length ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => {
  console.error(e);
  console.log("SONUÇ: BAŞARISIZ");
  process.exit(1);
});
