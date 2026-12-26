// Koçluğun geçmişi ve bitişi: uçtan uca. Kuralların kendisi birim testlerindedir (tests/birim/); burada ekranın o
// kurallara uyduğu denetlenir. Her senaryo telefonda (390) ve masaüstünde (1440) koşar.
//   H) Geçmiş haftalar: koç, öğrencisinin geçmiş haftalarını girilen durum, sonuç, süre ve notla okur, hiçbirini değiştiremez.
//      Koçluğun başladığı haftadan öncesi açılmaz. İlerleme paylaşımı kapalıysa geçmişin kayıtları da kapalıdır. Atanmadan
//      haftası geçen taslaklar durur ama atanmaz; form ya da tablo satırı açıkken yeni hafta başlarsa da görev değişmez.
//   B) "Koçluğu bitir" penceresi: neden ve onay ister; vazgeçilince hiçbir şey olmaz; klavyeyle kullanılır; üst üste iki
//      basış tek kez işler; arada öğrenci sayfasının kapalı hâli görünmez.
//   K) Bittikten sonra koç: öğrenci listeden çıkar, sayfası ve sohbeti kapanır.
//   O) Bittikten sonra öğrenci: kimin bitirdiğini ve nedenini okur. O koçluğun bütün görevleri (geçmiş, bu ve gelecek hafta)
//      kayıtlarıyla okunur ama işaretlenmez; kendi görevleri açıktır. Koçu yokken ekranlar koçu varmış gibi konuşmaz.
//   V) Bittikten sonra kurum ve veli: satır, koltuk ve denetim kaydı değişir; neden ve not hiçbir ekranlarında yazmaz.
//   D) Öğrencinin bitirmesi: pencere kilidi söyler, sonuç aynıdır; velinin onaylamadığı yeni koçluk başlamamış görünür.
//   T) Pencere ve kilitli ekranlar iki temada axe (WCAG 2.2 AA) ihlali taşımaz (390 ve 1440); 320 pikselde de taşma olmaz.
// Oturum bellekte tutulduğu için kişi değiştirirken sayfa yenilenmez (uygulama içi geçiş). Veriler sentetiktir.
// Kullanım: BASE_URL=http://localhost:3100 node tests/kocluk.cjs [çıktı.json]   (YALNIZ=H,B: yalnızca bu bölümler)
const { engine, engineName, contextOptions, tabKey } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");

const AXE = path.join(__dirname, "..", "node_modules", "axe-core", "axe.min.js");
const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];
const ONLY = (process.env.YALNIZ || "").split(",").filter(Boolean);
const VIEWPORTS = [
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "1440", width: 1440, height: 900, mobile: false },
];
const NOTE = "Sınıfta yeni bir döneme giriyorum, sana yeterince zaman ayıramam.";
const REASON = "Programım artık uygun değil";
const CLOSED_PAGE = "Bu öğrenciyi göremiyorsun";
const ORG_PAGES = ["/kurum", "/kurum/ogrenciler", "/kurum/koclar", "/kurum/iliskiler", "/kurum/faturalama", "/kurum/denetim", "/kurum/raporlar", "/kurum/uyeler", "/kurum/davetler", "/kurum/saklama", "/kurum/sablonlar", "/kurum/ayarlar", "/kurum/hesap", "/kurum/daha-fazla"];
const GUARDIAN_PAGES = ["/veli", "/veli/onaylar", "/veli/faturalama", "/veli/hesap"];
/** Elif ile koçu Burak'ın örnek yazışmasından, başka hiçbir sohbette geçmeyen parçalar. */
const CHAT = /türev ağırlıklı gidiyoruz|denemeden sonra analiz|Pazar akşamı birlikte bakalım|83,75 yaptım|Güzel ilerleme!/;
/** "Bugün"de süren koçluğun son mesajı ya da haftalık notu. */
const COACH_CARD = /Koçun · bugün|Koçundan haftalık not/;
/** Görevi değiştiren düğmeler. Salt okunur haftada ve kilitli görevde hiçbiri bulunmaz. */
const CHANGES = /görev ekle|satır ekle|düzenle|düzelt|görevi sil|taslağı sil|plandan kaldır|plana geri al|kaydet|şablondan uygula|önceki haftayı kopyala|dosyadan yükle|öğrenciye ata/i;

const canon = (r) => {
  const [p, q] = r.split("?");
  return (STATIK && !p.endsWith("/") ? `${p}/` : p) + (q ? `?${q}` : "");
};
const results = [];
const record = (viewport, name, pass, detail) => {
  results.push({ viewport, name, pass: !!pass, detail: pass ? "" : String(detail).slice(0, 300) });
  console.log(`${pass ? "  ✓" : "  ✗"} ${viewport} · ${name}${pass ? "" : " — " + String(detail).slice(0, 300)}`);
};
const text = async (loc) => (await loc.innerText()).replace(/\s+/g, " ").trim();
const cut = (s, re) => (s.match(re) || [`bulunamadı: ${s.slice(0, 160)}`])[0];
const only = (name) => !ONLY.length || ONLY.includes(name[0]);

/** Bir tarayıcı sayfasını sürmek için ortak işler. */
function driver(page, mobile) {
  const d = {
    act: async (loc) => {
      await loc.scrollIntoViewIfNeeded();
      return mobile ? loc.tap() : loc.click();
    },
    go: (r) => page.goto(B + canon(r), { waitUntil: "networkidle" }),
    /** Uygulama içi geçiş: oturumdaki değişiklikler korunur. */
    visit: async (r) => {
      await page.evaluate((p) => window.next.router.push(p), canon(r));
      await page.waitForURL((u) => u.pathname.replace(/\/$/, "") === r.split("?")[0].replace(/\/$/, ""), { timeout: 8000 });
      await page.waitForTimeout(200);
    },
    main: () => text(page.locator("main")),
    dialog: () => page.getByRole("dialog"),
    button: (name) => page.getByRole("button", { name, exact: true }),
    opened: async () => {
      await d.dialog().waitFor({ state: "visible", timeout: 6000 });
      await page.waitForTimeout(250);
      return d.dialog();
    },
    closed: () => d.dialog().waitFor({ state: "hidden", timeout: 6000 }),
    submit: () => d.dialog().getByRole("button", { name: "Koçluğu bitir", exact: true }),
    ack: () => d.dialog().getByRole("checkbox"),
    /** Koçun öğrenci sayfasında bitirme penceresini açar. */
    openEnd: async () => {
      await d.go("/koc/ogrenciler/elif");
      await d.act(page.getByRole("tab", { name: "Kapsam" }));
      await d.act(d.button("Koçluğu bitir"));
      return d.opened();
    },
    /** Koç, "Programım artık uygun değil" nedeniyle ve notla bitirir. */
    coachEnds: async (note = NOTE) => {
      await d.act(d.dialog().getByRole("radio", { name: REASON }));
      await d.dialog().getByRole("textbox").fill(note);
      await d.act(d.ack());
      await d.act(d.submit());
      await page.waitForURL((u) => u.pathname.replace(/\/$/, "") === "/koc", { timeout: 8000 });
      await d.closed();
    },
    /** Ekranda görünen işaretleme düğmeleri: kaçı kilitli, kaçı açık; kaç görevde "Biten koçluktan" okunuyor. Telefonda haftanın günleri tek tek gezilir. */
    marks: async () => {
      const here = () =>
        page.evaluate(() => {
          const all = [...document.querySelectorAll("main button[aria-pressed][aria-label]")].filter((b) => /: tamamlandı|, kilitli$/.test(b.getAttribute("aria-label")) && b.getClientRects().length);
          const ended = [...document.querySelectorAll("main .sr-only")].filter((e) => /Biten koçluktan$/.test(e.textContent) && e.getClientRects().length);
          return { locked: all.filter((b) => b.disabled && /, kilitli$/.test(b.getAttribute("aria-label"))).length, open: all.filter((b) => !b.disabled).length, all: all.length, ended: ended.length };
        });
      const days = page.getByRole("group", { name: "Gün seç" }).getByRole("button");
      if (!(await days.first().isVisible().catch(() => false))) return here();
      const sum = { locked: 0, open: 0, all: 0, ended: 0 };
      for (let i = 0; i < 7; i++) {
        await d.act(days.nth(i));
        await page.waitForTimeout(80);
        const one = await here();
        for (const k of Object.keys(sum)) sum[k] += one[k];
      }
      return sum;
    },
    /** Yatay taşma (piksel). */
    overflow: () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  };
  return d;
}

async function open(browser, vp, theme = "light") {
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: theme, acceptDownloads: true }));
  await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme);
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));
  return { ctx, page, errors, d: driver(page, vp.mobile) };
}

async function scenario(browser, vp) {
  const { ctx, page, errors, d } = await open(browser, vp);
  const { act, go, visit, main, dialog, button, opened, closed, submit, ack, openEnd, coachEnds, marks } = d;
  const ok = (name, pass, detail = "") => record(vp.name, name, pass, detail);
  const step = async (name, fn) => {
    if (!only(name)) return;
    try {
      await fn();
    } catch (e) {
      ok(name, false, e.message.split("\n").slice(0, 2).join(" "));
    }
  };
  const week = async (name) => {
    await act(page.getByRole("radio", { name }));
    await page.waitForTimeout(150);
  };
  const back = async () => {
    await act(button("Önceki hafta"));
    await page.waitForTimeout(150);
  };
  /** Ana bölümde görevi değiştiren düğmelerin adları. */
  const changers = async (scope = page.locator("main")) => {
    const names = await scope.getByRole("button").evaluateAll((all) => all.filter((b) => b.getClientRects().length).map((b) => (b.getAttribute("aria-label") || b.textContent).trim()));
    return names.filter((n) => CHANGES.test(n));
  };
  const range = () => text(page.locator("main p[aria-live=polite]").first());
  /** "Bugün"ün haftalık sayıları: özetteki toplam, günlerin çubukları; "Bu hafta" kartındaki tamamlama, süre ve soru. */
  const weekSums = (s) => [/Bu hafta (\d+\/\d+) görev tamam/, /Plan ((?:\S+ ){7})Pzt/, /Tamamlama (%\d+) Süre/, /Süre (.{1,14}?) Soru \d/, /Soru (\d+) Tamamlama/].map((re) => (s.match(re) || ["", "yok"])[1].trim()).join(" · ");
  /** Kurumun denetim kaydındaki bitiş olayları: [koçun bitirdiği, öğrencinin bitirdiği]. Örnek veride başka bir öğrencinin olayı vardır. */
  const ends = (log) => [/İlişki koç tarafından bitirildi/g, /İlişki öğrenci tarafından bitirildi/g].map((re) => (log.match(re) || []).length);
  /** Olayın yazdığı kişiler: masaüstünde tablo satırı, telefonda liste öğesi. */
  const eventRow = (title) => text(page.locator("main").locator("tr, li").filter({ hasText: title }).filter({ visible: true }).first());
  const size = async (loc) => {
    const box = await loc.boundingBox();
    return box ? Math.round(box.height) : 0;
  };

  /** Velinin gördüğü hafta: tamamlama oranı ve çarşamba, perşembe için planlanan ve tamamlanan görev sayıları. */
  const guardianWeek = async () => {
    await visit("/veli");
    await act(page.getByRole("radio", { name: /Desteklenmiş/ }));
    await page.waitForTimeout(150);
    const all = await main();
    return [/Bu hafta tamamlama %\d+/, /Çarşamba, 9 Aralık \d+ \d+/, /Perşembe, 10 Aralık \d+ \d+/].map((re) => cut(all, re)).join(" · ");
  };

  /** Eksik bir şey varken "Koçluğu bitir"e basar; odağın o alana geçmesini bekler (geçmezse sonraki denetim söyler). */
  const pressMissing = async () => {
    await act(submit());
    const moved = () => !!document.activeElement?.closest('[role="dialog"]') && document.activeElement.matches('textarea, [role="radio"], [role="checkbox"]');
    await page.waitForFunction(moved, null, { timeout: 1500 }).catch(() => {});
  };

  // Örnek veride bugün 8 Aralık'tır. Sabit gün, yalnızca bu tarayıcıya inen dosyada değiştirilebilir yapılır (plan-deneme'deki
  // gibi); uygulamanın geri kalanı olduğu gibi çalışır. Sonraki adım sayfayı yenileyince gün eski yerine döner.
  const SCRIPTS = /\/_next\/static\/chunks\/.*\.js/;
  const movableDay = async () => {
    let found = 0;
    await page.route(SCRIPTS, async (route) => {
      // Sunucu boşta duran bağlantıyı tam o anda kapatabilir (ECONNRESET); istek yalnızca bu durumda yinelenir.
      const res = await route.fetch({ maxRetries: 3 });
      const body = (await res.text()).replace(/new Date\("2026-12-08T14:30:00\+03:00"\),([\w$]+)="2026-12-08"/, (all, name) => {
        found++;
        return `${all},testDay=globalThis.__testDay=(d)=>{${name}=d}`;
      });
      await route.fulfill({ status: res.status(), contentType: "application/javascript; charset=utf-8", body });
    });
    await go("/giris");
    if (found !== 1) throw new Error(`sabit gün ${found} dosyada bulundu`);
  };

  // ---------------------------------------------------------------- H) Geçmiş haftalar
  await step("H geçmiş hafta", async () => {
    await go("/koc/ogrenciler/elif?sekme=plan");
    await week(/^Bu hafta$/);
    const now = await changers();
    ok("H0 karşı denetim: bu haftada görevi değiştiren düğmeler var", ["Görev ekle", "Şablondan uygula", "Önceki haftayı kopyala", "Dosyadan yükle"].every((n) => now.includes(n)), now.join(", "));
    await back();
    const past = await main();
    ok("H1 “Önceki hafta” geçen haftayı açar; hiçbir şey değiştirilemez, nedeni yazar", (await range()) === "30 Kasım – 6 Aralık" && !(await changers()).length && /Geçmiş hafta yalnızca görüntülenir\./.test(past) && (await button("Excel’e aktar").count()) === 1, `${await range()} · ${(await changers()).join(", ")}`);

    // Koçun okuduğu özet, öğrencinin kendi planındakiyle aynıdır.
    const sum = await text(page.locator("[data-hafta-ozeti]"));
    ok("H20 haftanın özeti: oran, tamamlanan ve kısmen yapılan görev sayısı", /Tamamlama %86/.test(sum) && /21\/25 görev, 1’i kısmen/.test(sum), sum);
    ok("H2 görevlerin altında öğrencinin girdiği kayıt yazar", /Kısmen/.test(past) && /Atlandı/.test(past) && /Tamamlandı/.test(past) && /Net 12,50; 1 sa çalıştı; not var/.test(past), cut(past, /Elektrostatik.{0,120}/));
    await act(page.getByRole("button", { name: /Elektrostatik, ayrıntıları aç/ }).nth(1));
    await opened();
    const sheet = await text(dialog());
    ok("H3 görev ayrıntısı durumu, sonucu, süreyi ve notu gösterir; değiştiren düğme yok, nedeni yazar", /Geçmiş haftanın görevi yalnızca görüntülenir/.test(sheet) && /Kısmen/.test(sheet) && /14 doğru.*6 yanlış.*10 boş/.test(sheet) && /1 sa/.test(sheet) && /Süre tutunca son 10 soru boş kaldı\./.test(sheet) && !(await changers(dialog())).length, sheet);
    await page.keyboard.press("Escape");
    await closed();

    await week(/^Tablo$/);
    const table = await main();
    ok("H4 tablo görünümünde de kayıt okunur; düzeltme ve silme yok", !(await changers()).length && /Net 12,50; 1 sa çalıştı; not var/.test(table) && (await page.locator("main [data-gorev-ac]:visible").count()) >= 20, `${(await changers()).join(", ")} · ${cut(table, /Elektrostatik.{0,120}/)}`);
    await week(/^Bu hafta$/);
    ok("H4 karşı denetim: bu haftanın tablosuna satır eklenir", (await changers()).includes("Satır ekle"), (await changers()).join(", "));
    await week(/^Günler$/);

    await visit("/ogrenci/plan");
    await back();
    const own = await main();
    const rate = cut(sum, /%\d+/);
    const hours = cut(sum, /Çalışma süresi .*? dk/).replace("Çalışma süresi ", "");
    ok("H5 koçun gördüğü oran ve süre, öğrencinin gördüğüyle aynı", /^%\d+$/.test(rate) && own.includes(`Tamamlama ${rate}`) && own.includes(hours), `koç ${rate}, ${hours} · öğrenci ${cut(own, /\d+\/\d+ görev.{0,90}/)}`);
  });

  await step("H sonradan işaretlenen görev", async () => {
    // Geçen haftanın yüzdesi dört ekranda yazar; öğrenci geçen haftanın görevini şimdi işaretlerse hepsi birlikte değişir.
    const lastWeek = async () => {
      await visit("/ogrenci");
      const today = cut(await main(), /Geçen hafta: %\d+/);
      await visit("/ogrenci/plan");
      await back();
      const plan = cut(await main(), /Tamamlama %\d+/);
      await visit("/veli");
      const guardian = cut(await main(), /Geçen hafta %\d+/);
      await visit("/koc/ogrenciler/elif");
      const coach = await page.getByRole("list", { name: "Haftalık tamamlama oranları" }).getByRole("listitem").filter({ hasText: "1 hafta önce" }).evaluate((e) => e.textContent);
      return [plan, today, guardian, coach].map((s) => (s.match(/%\d+/) || [s])[0]);
    };
    await go("/ogrenci");
    const before = await lastWeek();
    await visit("/ogrenci/plan");
    await back();
    if (vp.mobile) await act(page.getByRole("group", { name: "Gün seç" }).getByRole("button").nth(1));
    await act(button("Osmanlı kuruluş dönemi: tamamlandı olarak işaretle").filter({ visible: true }).first());
    await page.getByRole("status").filter({ hasText: /Görev tamamlandı|Günün tüm görevleri tamam/ }).first().waitFor({ timeout: 5000 });
    const after = await lastWeek();
    ok("H11 geçen haftanın yüzdesi planda, “Bugün”de, velide ve koçta aynıdır; görev sonradan işaretlenince hepsi değişir", before.every((r) => r === "%86") && after.every((r) => r === "%90"), `${before.join(", ")} → ${after.join(", ")}`);
  });

  await step("H dosyaya aktarma", async () => {
    // Dosyada yalnızca koçun görevleri vardır; ekrandaki öğrenci görevlerinin dosyada olmadığı söylenir.
    const exported = async () => {
      const file = page.waitForEvent("download");
      await act(button("Excel’e aktar"));
      await file;
      const box = page.locator(".anim-toast[data-state='open']").filter({ hasText: "Excel dosyası indirildi" }).first();
      await box.waitFor();
      const said = await text(box);
      await act(box.getByRole("button", { name: "Bildirimi kapat" }));
      await box.waitFor({ state: "hidden" });
      return said;
    };
    await go("/koc/ogrenciler/elif?sekme=plan");
    await week(/^Gelecek hafta/);
    await act(button("Şablondan uygula"));
    await opened();
    await act(dialog().getByRole("button", { name: "Uygula", exact: true }).first());
    await closed();
    const drafts = await exported();
    await week(/^Bu hafta$/);
    await back();
    const past = await exported();
    ok("H12 dosyaya girmeyen öğrenci görevleri sayısıyla söylenir; yoksa yazmaz", /22 görev aktarıldı\. Öğrencinin kendi eklediği 3 görev dosyada yok\./.test(past) && /[1-9]\d* görev aktarıldı\./.test(drafts) && !/kendi eklediği/.test(drafts), `${past} · ${drafts}`);
  });

  await step("H ilk hafta", async () => {
    await go("/koc/ogrenciler/elif?sekme=plan");
    await week(/^Bu hafta$/);
    let n = 0;
    while (n < 30 && (await button("Önceki hafta").getAttribute("aria-disabled")) !== "true") {
      await button("Önceki hafta").focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(40);
      n++;
    }
    const first = await range();
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
    await page.keyboard.press("Enter");
    await page.waitForTimeout(80);
    const start = await main();
    ok("H6 en geri, koçluğun başladığı haftaya gidilir; nedeni yazar, klavye odağı düğmede kalır", first === "31 Ağustos – 6 Eylül" && (await range()) === first && focused === "Önceki hafta" && /Koçluk 2 Eylül 2026 tarihinde başladı; daha öncesini göremezsin\./.test(start), `${n} basış · ${first} · odak ${focused}`);
    // Geçmiş haftada "Bu hafta" ve "Gelecek hafta"nın hiçbiri seçili değildir; ikisi de klavyeyle seçilir.
    const picked = await page.getByRole("radiogroup", { name: "Hafta" }).getByRole("radio", { checked: true }).count();
    const byKey = [];
    for (const keys of [["Space"], ["ArrowRight", "Space"]]) {
      await page.getByRole("radio", { name: /^Bu hafta$/ }).focus();
      for (const k of keys) {
        await page.keyboard.press(k);
        // Ok tuşu odağı bir sonraki işte taşır; odak yerine varmadan basılan tuş eski düğmeye gider.
        if (k === "ArrowRight") await page.waitForFunction(() => /^Gelecek hafta/.test(document.activeElement?.textContent ?? ""), null, { timeout: 2000 });
      }
      await page.waitForTimeout(80);
      byKey.push(await range());
      await button("Önceki hafta").focus();
      for (let i = 0; i <= byKey.length; i++) await page.keyboard.press("Enter");
      await page.waitForTimeout(80);
    }
    ok("H18 geçmiş haftadayken “Bu hafta” ve “Gelecek hafta” klavyeyle seçilir", picked === 0 && byKey[0] === "7 Aralık – 13 Aralık" && byKey[1] === "14 Aralık – 20 Aralık", `${picked} seçili · ${byKey.join(" · ")}`);
    ok("H7 görevi olmayan geçmiş hafta bunu söyler", /Bu haftada görev yok/.test(start) && !(await changers()).length, start.slice(-300));
    if (vp.mobile) ok("H8 telefonda hafta okları en az 44 px", (await size(button("Önceki hafta"))) >= 44 && (await size(button("Sonraki hafta"))) >= 44, `${await size(button("Önceki hafta"))}, ${await size(button("Sonraki hafta"))}`);
  });

  await step("H paylaşım kapalı", async () => {
    await go("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Görev ilerlemesi" }));
    await opened();
    await act(dialog().getByRole("button", { name: "Kapat", exact: true }).last());
    await closed();
    await visit("/koc/ogrenciler/elif?sekme=plan");
    await week(/^Bu hafta$/);
    await back();
    const shut = await main();
    const RECORD = /Kısmen|Atlandı|Tamamlandı|Net \d|çalıştı|not var/;
    await act(page.getByRole("button", { name: /Elektrostatik, ayrıntıları aç/ }).nth(1));
    await opened();
    const sheet = await text(dialog());
    ok("H9 paylaşım kapalıyken geçmiş haftanın görevleri görünür, öğrencinin kaydı görünmez", /Elektrostatik/.test(shut) && !RECORD.test(shut) && (await page.locator("[data-hafta-ozeti]").count()) === 0 && !/doğru|Süre tutunca/.test(sheet), `${cut(shut, RECORD)} · ${sheet.slice(0, 200)}`);
    await page.keyboard.press("Escape");
    await closed();
    await week(/^Tablo$/);
    const table = await main();
    ok("H10 tabloda da: görevler görünür, kayıt görünmez", /Elektrostatik/.test(table) && /Durum kapalı/.test(table) && !RECORD.test(table), cut(table, RECORD));
  });

  await step("H plan paylaşımı kapalı", async () => {
    await go("/koc/ogrenciler/elif?sekme=plan");
    const shown = await button("Önceki hafta").count();
    await visit("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Plan ve görevler" }));
    await opened();
    await act(dialog().getByRole("button", { name: "Kapat", exact: true }).last());
    await closed();
    await visit("/koc/ogrenciler/elif?sekme=plan");
    const shut = await main();
    ok("H19 plan paylaşımı kapalıysa geçmiş haftalar da açılmaz", shown === 1 && /Plan ve görevler paylaşılmıyor/.test(shut) && (await button("Önceki hafta").count()) === 0 && !/Elektrostatik|Türev|Mol kavramı/.test(shut), shut.slice(0, 300));
  });

  await step("H tablonun satırları", async () => {
    const STATUS = /Tamamlandı|Kısmen|Atlandı|Bekliyor/;
    const rows = page.getByRole("list", { name: "Haftanın görevleri" }).getByRole("listitem");
    /** Öğrencinin kendi eklediği her görevin satırında durum yazıyor mu. */
    const own = async () => (await rows.filter({ hasText: "Öğrencinin" }).allInnerTexts()).map((t) => STATUS.test(t));
    const blank = () => page.getByRole("listitem", { name: "Yeni satır" }).count();
    await go("/koc/ogrenciler/elif?sekme=plan");
    await week(/^Bu hafta$/);
    await week(/^Tablo$/);
    const now = await own();
    await act(button("Satır ekle"));
    const added = await blank();
    await back();
    const past = await own();
    const hidden = await blank();
    ok("H13 geçmiş haftanın tablosunda öğrencinin kendi görevinin de durumu yazar", now.length > 0 && !now.some(Boolean) && past.length === 3 && past.every(Boolean), `bu hafta ${now.join(", ")} · geçen hafta ${past.join(", ")}`);
    ok("H14 bu haftada açılan boş satır geçmiş haftanın tablosunda görünmez", added === 1 && hidden === 0, `${added} → ${hidden}`);
  });

  await step("H haftası geçen taslaklar", async () => {
    // Koç taslakları atamaz, bir satırı düzenlemeye açık bırakır ve yeni hafta başlar.
    await movableDay();
    await visit("/koc/ogrenciler/elif?sekme=plan");
    await week(/^Bu hafta$/);
    // Görev formu açıkken hafta geçer: görev eklenmez. Gün eski yerine alınınca aynı form kaydeder.
    await act(button("Görev ekle").first());
    await opened();
    await dialog().getByRole("textbox", { name: /^Konu/ }).fill("Limit denemesi");
    await page.evaluate(() => window.__testDay("2026-12-14"));
    await act(dialog().getByRole("button", { name: "Ekle", exact: true }));
    await page.waitForTimeout(150);
    const late = await text(dialog());
    await page.evaluate(() => window.__testDay("2026-12-08"));
    await act(dialog().getByRole("button", { name: "Ekle", exact: true }));
    await closed();
    ok("H21 görev formu açıkken hafta geçerse görev eklenmez, nedeni yazar", /Görev eklenmedi Geçmiş haftaya görev konamaz; bu haftadan ya da sonrasından bir gün seç\./.test(late) && ((await main()).match(/Limit denemesi/g) || []).length === 1, late.slice(0, 300));
    // Öğrencinin kaydı olan bir görev plandan kaldırılır; ardından taslaklar eklenir.
    await act(page.locator("main").getByRole("button", { name: /^Mol kavramı, ayrıntıları aç$/ }).first());
    await opened();
    await act(dialog().getByRole("button", { name: "Plandan kaldır", exact: true }));
    const confirm = page.getByRole("dialog", { name: "Görevi plandan kaldır" });
    await confirm.waitFor();
    await page.waitForTimeout(250);
    await act(confirm.getByRole("button", { name: "Plandan kaldır", exact: true }));
    await closed();
    await act(button("Şablondan uygula"));
    await opened();
    await act(dialog().getByRole("button", { name: "Uygula", exact: true }).first());
    await closed();
    const before = await main();
    const open = await changers();
    await week(/^Tablo$/);
    const table = await changers();
    await act(page.locator("main").getByRole("button", { name: /: düzenle$/ }).first());
    const editing = () => page.getByRole("listitem", { name: "Satırı düzenle" }).count();
    const edited = await editing();

    // Yeni haftanın pazartesisi. Ekran, hafta oklarıyla yeniden çizilir.
    await page.evaluate(() => window.__testDay("2026-12-14"));
    await act(button("Sonraki hafta"));
    await page.waitForTimeout(150);
    await back();
    const shut = await changers();
    const rows = await text(page.getByRole("list", { name: "Haftanın görevleri" }));
    ok("H15 tablo: haftası geçen taslaklar durur; düzenle ve sil yok, açık kalan satır da kapanır", table.some((n) => /: düzenle$/.test(n)) && table.some((n) => /: taslağı sil$/.test(n)) && edited === 1 && (await editing()) === 0 && !shut.length && /Taslak/.test(rows), `açık satır ${edited} → ${await editing()} · ${shut.join(", ")}`);
    await week(/^Günler$/);
    const after = await main();
    const left = await changers();
    ok("H16 günler: haftası geçen taslaklar atanmaz, düzenlenmez, silinmez; kaç taslak kaldığı yazar", ["Öğrenciye ata", "Taslağı düzenle", "Taslağı sil"].every((n) => open.includes(n)) && !left.length && /Atanmadan kalan [1-9]\d* taslak silinmedi; öğrenci bunları görmedi\./.test(after), `önce ${[...new Set(open)].join(", ")} · sonra ${left.join(", ")} · ${cut(after, /Geçmiş hafta.{0,200}/)}`);
    await act(page.locator("main li").filter({ hasText: "Taslak" }).filter({ visible: true }).first().getByRole("button", { name: /ayrıntıları aç$/ }));
    await opened();
    const draft = await text(dialog());
    const draftChangers = await changers(dialog());
    await page.keyboard.press("Escape");
    await closed();
    await act(page.locator("section[aria-labelledby='plandan-kaldirilanlar']").getByRole("button", { name: /^Mol kavramı, ayrıntıları aç$/ }));
    await opened();
    const removed = await text(dialog());
    const removedChangers = await changers(dialog());
    ok("H17 ayrıntıda da: taslak atanamaz, plandan kaldırılan görev geri alınamaz; öğrencinin kaydı durur", /Açıp plana geri alabilirsin\./.test(before) && /Plandan kaldırılanlar/.test(after) && !/geri alabilirsin/.test(after) && /Taslak atanmadan haftası geçti\./.test(draft) && /haftası geçti; plana geri alınamaz\./.test(removed) && /12 doğru, 4 yanlış, 9 boş/.test(removed) && !draftChangers.length && !removedChangers.length, `${draftChangers.join(", ")} · ${removedChangers.join(", ")} · ${removed.slice(0, 220)}`);
    await page.unroute(SCRIPTS);
  });

  // ---------------------------------------------------------------- B) Bitirme penceresi
  await step("B yanlışlıkla bitirme", async () => {
    await go("/koc/ogrenciler/sude");
    ok("B1 başlamamış koçlukta “Koçluğu bitir” yok", (await button("Koçluğu bitir").count()) === 0 && /Veli onayı bekleniyor/.test(await main()));
    await openEnd();
    const chosen = await dialog().getByRole("radio", { checked: true }).count();
    const focus = await page.evaluate(() => document.activeElement?.textContent?.trim());
    const required = [await dialog().getByRole("radiogroup").getAttribute("aria-required"), await ack().getAttribute("aria-required"), await dialog().getByRole("textbox").getAttribute("aria-required")];
    ok("B15 neden ve onay kutusu zorunlu diye bildirilir; not zorunlu değildir", required[0] === "true" && required[1] === "true" && required[2] !== "true", required.join(", "));
    await pressMissing();
    const missing = await text(dialog());
    const at = await page.evaluate(() => document.activeElement?.getAttribute("role"));
    /** Alanın ekran okuyucuya bildirilen açıklaması. */
    const described = (loc) => loc.evaluate((e) => (e.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" "));
    const links = [await described(dialog().getByRole("radiogroup")), await described(ack())];
    ok("B2 neden seçili gelmez, odak bitiren düğmede başlamaz; eksikle bitmez ve eksik alana gidilir", chosen === 0 && focus !== "Koçluğu bitir" && /Bir neden seç\./.test(missing) && /Devam etmek için bu kutuyu işaretle\./.test(missing) && at === "radio", `${chosen} seçili · odak ${focus} → ${at}`);
    await act(dialog().getByRole("radio", { name: "Başka bir neden" }));
    await pressMissing();
    const need = await text(dialog());
    const area = await page.evaluate(() => document.activeElement?.tagName);
    links.push(await described(dialog().getByRole("textbox")));
    ok("B16 her uyarı kendi alanının açıklaması olarak okunur", /Bir neden seç\./.test(links[0]) && /Devam etmek için bu kutuyu işaretle\./.test(links[1]) && /kısa bir açıklama yaz/.test(links[2]), links.join(" | "));
    ok("B3 “Başka bir neden” açıklama ister", /kısa bir açıklama yaz/.test(need) && area === "TEXTAREA", `odak ${area}`);
    await dialog().getByRole("textbox").fill("x".repeat(400));
    const length = (await dialog().getByRole("textbox").inputValue()).length;
    await act(ack());
    // Pencerenin dışına basmak kapatmaz.
    if (!vp.mobile) await page.mouse.click(8, 450);
    else await page.touchscreen.tap(195, 12);
    await page.waitForTimeout(300);
    const still = await dialog().isVisible();
    if (vp.mobile) ok("B4 telefonda pencerenin düğmeleri en az 44 px", (await size(submit())) >= 44 && (await size(dialog().getByRole("button", { name: "Vazgeç" }))) >= 44, `${await size(submit())}`);
    await act(ack());
    await pressMissing();
    const warned = /Devam etmek için bu kutuyu işaretle\./.test(await text(dialog()));
    await act(dialog().getByRole("button", { name: "Vazgeç" }));
    await closed();
    await act(button("Koçluğu bitir"));
    await opened();
    const clean = warned && !/Devam etmek için bu kutuyu işaretle\./.test(await text(dialog())) && (await dialog().getByRole("radio", { checked: true }).count()) === 0 && (await dialog().getByRole("textbox").inputValue()) === "" && (await ack().getAttribute("aria-checked")) !== "true";
    ok("B5 not 300 karakteri aşmaz, dışarı basmak kapatmaz, “Vazgeç” girilenleri unutur", length === 300 && still && clean, `${length} karakter · açık ${still} · temiz ${clean}`);
    await page.keyboard.press("Escape");
    await closed();
    ok("B6 vazgeçince hiçbir şey değişmez, odak açan düğmeye döner", (await page.evaluate(() => document.activeElement?.textContent?.trim())) === "Koçluğu bitir" && /Etkin ilişki/.test(await main()));
  });

  await step("B kısa ekran", async () => {
    // Pencere uzundur: kısa ya da yan çevrilmiş ekranda uyarı, kaydırılan bölümün görünmeyen yerinde kalmamalı.
    const seen = (message) =>
      page.evaluate((m) => {
        const root = document.querySelector('[role="dialog"]');
        const frame = [...root.querySelectorAll("div")].find((e) => getComputedStyle(e).overflowY === "auto").getBoundingClientRect();
        const inside = (e) => {
          const r = e?.getBoundingClientRect();
          return !!r && r.height > 0 && r.top >= Math.max(0, frame.top) - 1 && r.bottom <= Math.min(innerHeight, frame.bottom) + 1;
        };
        const warning = [...root.querySelectorAll("p")].find((p) => p.textContent.trim() === m);
        return `${inside(warning) ? "uyarı" : ""}+${inside(document.activeElement) ? "alan" : ""}`;
      }, message);
    const found = [];
    for (const size of vp.mobile ? [[390, 600], [320, 640], [844, 390]] : [[1440, 560]]) {
      await page.setViewportSize({ width: size[0], height: size[1] });
      await openEnd();
      await pressMissing();
      const reason = await seen("Bir neden seç.");
      await act(ack());
      await pressMissing();
      const fromBelow = await seen("Bir neden seç.");
      await act(dialog().getByRole("radio", { name: "Başka bir neden" }));
      await pressMissing();
      const note = await seen("“Başka bir neden” seçtiğin için kısa bir açıklama yaz.");
      await dialog().getByRole("textbox").fill(NOTE);
      await act(ack());
      await dialog().getByRole("radio", { name: "Başka bir neden" }).scrollIntoViewIfNeeded();
      await pressMissing();
      const box = await seen("Devam etmek için bu kutuyu işaretle.");
      found.push([size.join("×"), reason, fromBelow, note, box]);
      await page.keyboard.press("Escape");
      await closed();
    }
    await page.setViewportSize({ width: vp.width, height: vp.height });
    ok("B13 kısa ekranda eksik alan ile uyarısı birlikte görünür", found.every((f) => f.slice(1).every((x) => x === "uyarı+alan")), JSON.stringify(found));
  });

  await step("B taslak satırı", async () => {
    await go("/koc/ogrenciler/elif?sekme=plan");
    await act(button("Şablondan uygula"));
    await opened();
    await act(dialog().getByRole("button", { name: "Uygula", exact: true }).first());
    await closed();
    const drafts = Number(cut(await main(), /(\d+) taslak görev/).match(/\d+/)?.[0]);
    await act(page.getByRole("tab", { name: "Kapsam" }));
    await act(button("Koçluğu bitir"));
    await opened();
    ok("B7 pencere atanmamış taslakların gitmeyeceğini sayısıyla söyler", drafts > 0 && (await text(dialog())).includes(`Atamadığın ${drafts} taslak öğrenciye gitmez.`), `${drafts} taslak`);
    await coachEnds("a\n".repeat(150));
    await visit("/ogrenci/plan");
    await act(button("Sonraki hafta"));
    await page.waitForTimeout(150);
    ok("B8 taslaklar öğrenciye gitmez", (await marks()).all === 0 && /plan yok/.test(await main()), JSON.stringify(await marks()));
    await visit("/ogrenci");
    const tall = await page.locator("main").getByText(/^Notu: “a\s/).evaluate((e) => Math.round(e.getBoundingClientRect().height));
    ok("B14 satır sonlarıyla dolu not duyuruyu uzatmaz", tall > 0 && tall <= 240, `${tall} px`);
  });

  await step("B klavye ve çift basış", async () => {
    await go("/koc/ogrenciler/elif");
    await act(page.getByRole("tab", { name: "Kapsam" }));
    await button("Koçluğu bitir").focus();
    await page.keyboard.press("Enter");
    await opened();
    const until = async (test, key = tabKey) => {
      for (let i = 0; i < 25; i++) {
        if (await page.evaluate(test)) return true;
        await page.keyboard.press(key);
        await page.waitForTimeout(30);
      }
      return false;
    };
    const reached = [await until(() => document.activeElement?.getAttribute("role") === "radio")];
    await page.keyboard.press("Space");
    reached.push(await until(() => document.activeElement?.getAttribute("role") === "checkbox"));
    await page.keyboard.press("Space");
    reached.push(await until(() => document.activeElement?.textContent?.trim() === "Koçluğu bitir"));
    const filled = [await dialog().getByRole("radio", { checked: true }).count(), await ack().getAttribute("aria-checked")];
    // Bitiş sırasında sayfada görünen her metin izlenir: öğrenci sayfasının kapalı hâli bir an bile görünmemeli.
    await page.evaluate((closedPage) => {
      window.__flash = 0;
      const look = () => {
        if (document.querySelector("main")?.textContent?.includes(closedPage)) window.__flash++;
      };
      new MutationObserver(look).observe(document.body, { childList: true, subtree: true, characterData: true });
    }, CLOSED_PAGE);
    await page.evaluate(() => {
      const b = document.activeElement;
      b.click();
      b.click();
    });
    await page.waitForURL((u) => u.pathname.replace(/\/$/, "") === "/koc", { timeout: 8000 });
    await closed();
    await page.waitForTimeout(400);
    const flash = await page.evaluate(() => window.__flash);
    ok("B9 yalnızca klavyeyle bitirilir", reached.every(Boolean) && filled[0] === 1 && filled[1] === "true", `${reached.join(", ")} · ${filled.join(", ")}`);
    ok("B10 bitince listeye dönülür; arada kapalı sayfa görünmez", flash === 0, `${flash} kez göründü`);
    const left = await page.evaluate(() => ({ olay: document.body.style.pointerEvents, kilit: document.body.hasAttribute("data-scroll-locked"), gizli: document.querySelectorAll("[data-aria-hidden]").length, odak: document.activeElement?.id, once: scrollY }));
    await page.mouse.move(vp.width / 2, 500);
    await page.mouse.wheel(0, 400);
    await page.waitForFunction((y) => scrollY > y, left.once, { timeout: 2000 }).catch(() => {});
    const scrolled = await page.evaluate(() => scrollY);
    ok("B11 pencereden kalıntı kalmaz: liste kayar, klavye odağı sayfanın içeriğindedir", !left.olay.includes("none") && !left.kilit && !left.gizli && left.odak === "icerik" && scrolled > left.once, `${JSON.stringify(left)} · ${scrolled}`);
    await visit("/kurum/denetim");
    const events = ((await main()).match(/İlişki koç tarafından bitirildi/g) || []).length;
    ok("B12 üst üste iki basış tek kez işler", events === 1, `${events} olay`);
  });

  // ---------------------------------------------------------------- K, O, V) Koç bitirdikten sonra
  if (["K", "O", "V"].some(only)) {
    try {
      // Karşı denetim için önceki hâl; gelecek haftaya da atanmış görev olur.
      await go("/koc");
      const students = () => page.getByRole("list", { name: "Öğrenci listesi" }).getByRole("listitem");
      const before = { row: await students().filter({ hasText: "Elif Aksoy" }).count() };
      await visit("/koc/mesajlar/th-elif");
      before.chat = CHAT.test(await main());
      await visit("/kurum/denetim");
      before.log = ends(await main());
      await visit("/kurum/ogrenciler");
      await page.getByRole("searchbox").fill("Elif Aksoy");
      before.org = await main();
      await visit("/kurum/faturalama");
      before.seats = Number(cut(await main(), /(\d+)\s?\/\s?\d+/).match(/\d+/)?.[0]);
      await visit("/kurum");
      before.waiting = await main();
      await visit("/ogrenci");
      before.card = COACH_CARD.test(await main());
      before.sums = weekSums(await main());
      await visit("/ogrenci/plan");
      before.week = await marks();
      before.rate = cut(await main(), /Bugüne kadar %\d+/);
      before.guardian = await guardianWeek();
      await visit("/koc/ogrenciler/elif?sekme=plan");
      await act(button("Şablondan uygula"));
      await opened();
      await act(dialog().getByRole("button", { name: "Uygula", exact: true }).first());
      await closed();
      await act(button("Öğrenciye ata"));
      await opened();
      const assigned = Number(cut(await text(dialog()), /(\d+) görevi ata/).match(/\d+/)?.[0]);
      await act(dialog().getByRole("button", { name: "Ata", exact: true }));
      await closed();
      await act(page.getByRole("tab", { name: "Kapsam" }));
      await act(button("Koçluğu bitir"));
      await opened();
      const promise = await text(dialog());
      await coachEnds();

      await step("K koçun ekranları", async () => {
        const after = await students().filter({ hasText: "Elif Aksoy" }).count();
        ok("K1 öğrenci koçun listesinden çıkar", before.row === 1 && after === 0 && (await students().count()) > 0, `${before.row} → ${after}`);
        await visit("/koc/ogrenciler/elif");
        const page1 = await main();
        ok("K2 öğrencinin sayfası kapalıdır", page1.includes(CLOSED_PAGE) && (await page.getByRole("tab").count()) === 0 && !/Türev|Elektrostatik|Etkin ilişki/.test(page1), page1.slice(0, 200));
        await visit("/koc/mesajlar");
        const row = page.getByRole("list", { name: "Sohbetler" }).getByRole("listitem").filter({ hasText: "Elif Aksoy" });
        const line = await text(row);
        await act(row.getByRole("link"));
        await page.waitForURL((u) => /th-elif/.test(u.pathname));
        await page.waitForTimeout(200);
        const chat = await main();
        ok("K3 mesajlarda yalnızca adı ve “İlişki sona erdi” kalır; yazışma okunmaz, mesaj yazılmaz", /İlişki sona erdi/.test(line) && before.chat && /Bu koçluk sona erdi; yazışmayı artık göremezsin\./.test(chat) && !CHAT.test(chat) && (await page.locator("main textarea:visible").count()) === 0, `${line} · ${chat.slice(-200)}`);
      });

      // Kurum ve veli önce: bu bölüm hiçbir kaydı değiştirmez, öğrencinin bölümü ise bir görev işaretler.
      await step("V kurum ve veli", async () => {
        await visit("/kurum/ogrenciler");
        await page.getByRole("searchbox").fill("Elif Aksoy");
        const org = await main();
        ok("V1 kurum listesinde satır “Sona erdi” olur ve koç değiştirme düğmesi kalkar", !/Sona erdi/.test(before.org) && /Sona erdi/.test(org) && (await page.locator("main").getByRole("button", { name: /Koç(u)? (değiştir|ata)|Devret/ }).filter({ visible: true }).count()) === 0, cut(org, /Elif Aksoy.{0,160}/));
        await visit("/kurum/faturalama");
        const seats = Number(cut(await main(), /(\d+)\s?\/\s?\d+/).match(/\d+/)?.[0]);
        ok("V2 bir koltuk boşalır", before.seats > 0 && seats === before.seats - 1, `${before.seats} → ${seats}`);
        await visit("/kurum/denetim");
        const log = ends(await main());
        const event = await eventRow("İlişki koç tarafından bitirildi");
        ok("V3 denetim kaydına tek olay düşer: kim, ne yaptı, kiminle", before.log[0] === 0 && log[0] === 1 && log[1] === before.log[1] && /Burak Aydın/.test(event) && /Elif Aksoy/.test(event), `${before.log} → ${log} · ${event}`);
        const leaks = [];
        for (const r of [...ORG_PAGES, ...GUARDIAN_PAGES]) {
          await visit(r);
          const all = await page.evaluate(() => document.body.textContent);
          if (all.includes(NOTE) || all.includes(REASON)) leaks.push(r);
        }
        await visit("/ogrenci/koclarim");
        const own = await page.evaluate(() => document.body.textContent);
        ok("V4 neden ve not kurumun ve velinin hiçbir ekranında yazmaz (öğrencininkinde yazar)", !leaks.length && own.includes(NOTE) && own.includes(REASON), leaks.join(", ") || "öğrencide de yok");
        const guardian = await guardianWeek();
        ok("V6 velinin gördüğü oran değişmez; kalan kilitli görevler günlük sayılara girmez", /9 Aralık 5 0 .* 10 Aralık 5 0$/.test(before.guardian) && /9 Aralık 0 0 .* 10 Aralık 1 0$/.test(guardian) && /^Bu hafta tamamlama %/.test(guardian) && guardian.split(" · ")[0] === before.guardian.split(" · ")[0], `${before.guardian} → ${guardian}`);
        ok("V5 pencerede koça söylenen budur", promise.includes("Kurum, koçluğu senin bitirdiğini görür; seçtiğin nedeni ve notunu görmez."), promise.slice(-400));

        // Boşalan koltuk bekleyen öğrenciye kendiliğinden verilmez. Kurumun ekranları tersini söylemez, bekleyeni de saklamaz.
        const WAITS = /2 öğrenci koltuk bekliyor/;
        await visit("/kurum");
        const notice = await main();
        await visit("/kurum/iliskiler");
        const list = await main();
        await visit("/kurum/faturalama");
        await act(button("Koltuk sayısını değiştir"));
        await opened();
        const idle = await text(dialog());
        await act(dialog().getByRole("button", { name: "Bir koltuk ekle" }));
        const more = await text(dialog());
        await act(dialog().getByRole("button", { name: "Onayla", exact: true }));
        await closed();
        await visit("/kurum/iliskiler");
        const activated = await main();
        ok("V7 koltuk boşalınca uyarı kalkmaz: kaç koltuğun boş, kaç öğrencinin beklediğini söyler", /Koltukların tamamı dolu \(90\/90\)/.test(before.waiting) && WAITS.test(notice) && /1 koltuk boş/.test(notice) && !/tamamı dolu/.test(notice), cut(notice, /.{0,40}koltuk (bekliyor|boş).{0,160}/));
        ok("V8 “hemen etkinleşir” yalnızca koltuk eklenirken yazar ve öyle olur", /koltuk eklenince sırayla etkinleşir/.test(list) && !/koltuk açıl/i.test(list) && !/etkinleşir/.test(idle) && /2 koltuk bekleyen ilişki hemen etkinleşir/.test(more) && /Koltuk bekleyenler \(2\)/.test(list) && /Koltuk bekleyenler \(0\)/.test(activated), `${cut(list, /Koltuk bekleyenler.{0,120}/)} · ${idle.slice(0, 200)} · ${cut(activated, /Koltuk bekleyenler.{0,30}/)}`);
      });

      await step("O öğrencinin ekranları", async () => {
        await visit("/ogrenci");
        const today = await main();
        ok("O1 Bugün: kimin bitirdiği, nedeni, notu ve kilit yazar", today.includes("Burak Aydın koçluğu sona erdirdi") && today.includes(`Nedeni: “${REASON}”`) && today.includes(`Notu: “${NOTE}”`) && /Atadığı görevler kilitlendi/.test(today), today.slice(0, 500));
        const day = await marks();
        ok("O2 Bugün: koçun beş görevi kilitli, öğrencinin kendi görevi açık", day.locked === 5 && day.open === 1 && day.ended === 5 && /2\/3 tamamlandı, 3 kilitli/.test(today), `${JSON.stringify(day)} · ${cut(today, /\d+\/\d+ tamamlandı.{0,12}/)}`);
        await week(/^Derse göre$/);
        const bySubject = await marks();
        const sums = await main();
        await week(/^Sıra$/);
        ok("O14 “Derse göre” görünümünde de kilitli; biten koçun mesajı ve notu öne çıkmaz", bySubject.locked === 5 && bySubject.open === 1 && bySubject.ended === 5 && before.card && !COACH_CARD.test(today), `${JSON.stringify(bySubject)} · önce ${before.card}, sonra ${COACH_CARD.test(today)}`);
        ok("O21 ders toplamına kalan kilitli görevler girmez: dersin hepsi kaldıysa “Kilitli” yazar", ["Fizik", "Kimya", "Tarih"].every((s) => sums.includes(`${s} Kilitli`)) && /Matematik 1\/1/.test(sums) && /Türkçe 0\/1/.test(sums), cut(sums, /Matematik \d.{0,160}/));
        const weekly = weekSums(today);
        ok("O23 “Bu hafta” sayılarına kalan kilitli görevler girmez; çalışılan süre ve çözülen soru azalmaz", before.sums === "6/30 · 4/5 2/6 0/5 0/5 0/4 0/2 0/3 · %93 · 5 sa 32 dk · 117" && weekly === "6/11 · 4/5 2/3 – 0/1 0/1 – 0/1 · %93 · 5 sa 32 dk · 117", `${before.sums} → ${weekly}`);
        const note = page.locator("main").getByRole("button", { name: /^Kapat: Burak Aydın/ });
        if (vp.mobile) ok("O3 telefonda duyurunun düğmeleri en az 44 px", (await size(note)) >= 44 && (await size(page.getByRole("link", { name: "Koçlarım’ı aç" }))) >= 44, `${await size(note)}`);
        await act(note);
        await page.waitForTimeout(150);
        const focus = await page.evaluate(() => document.activeElement?.id);
        await visit("/ogrenci/plan");

        const now = await marks();
        const plan = await main();
        ok("O4 Plan, bu hafta: koçun bütün görevleri kilitli, kendi görevleri açık, görev sayısı aynı", before.week.locked === 0 && now.all === before.week.all && now.locked === 25 && now.open === 5 && before.week.ended === 0 && now.ended === 25, `${JSON.stringify(before.week)} → ${JSON.stringify(now)}`);
        ok("O5 kalan görevler sayılmaz, nedeni yazar; oran değişmez", /Kalan 19 görev haftalık sayılara katılmaz\./.test(plan) && /Biten koçluktan: yalnızca okunur/.test(plan) && !/Koçun atadı:/.test(plan) && plan.includes(before.rate) && /6\/11 görev/.test(plan), `${before.rate} → ${cut(plan, /Bugüne kadar %\d+/)} · ${cut(plan, /\d+\/\d+ görev/)}`);
        await week(/^Liste$/);
        const listed = await marks();
        const days = await main();
        ok("O15 Plan, liste görünümü: aynı görevler kilitli; gün başlığı kilitlileri ayrı sayar", listed.locked === 25 && listed.open === 5 && listed.ended === 25 && /2\/3 görev, 3 kilitli/.test(days) && /5 kilitli görev/.test(days), `${JSON.stringify(listed)} · ${cut(days, /8 Aralık.{0,40}/)}`);
        await week(vp.width >= 1280 ? /^Hafta$/ : /^Gün$/);
        await act(button("Sonraki hafta"));
        await page.waitForTimeout(200);
        const next = await marks();
        ok("O6 Plan, gelecek hafta: atanmış görevlerin hepsi kilitli", assigned > 0 && next.all === assigned && next.locked === assigned && next.open === 0, `${assigned} atandı · ${JSON.stringify(next)}`);
        await act(button("Önceki hafta"));
        await act(button("Önceki hafta"));
        await page.waitForTimeout(200);
        const last = await marks();
        ok("O7 Plan, geçen hafta: koçun 22 görevi kilitli, kendi 3 görevi açık, hiçbiri silinmedi", last.locked === 22 && last.open === 3 && /Tamamlama %86/.test(await main()), `${JSON.stringify(last)} · ${cut(await main(), /Tamamlama %\d+/)}`);

        // Kilitli görevin ayrıntısı: kayıt okunur, alan ve düğme yoktur.
        if (vp.mobile) await act(page.getByRole("group", { name: "Gün seç" }).getByRole("button").nth(2));
        await act(page.locator("main").getByRole("button", { name: /^(?!.*, kilitli$).*Elektrostatik.*30 soru/ }).filter({ visible: true }).first());
        await opened();
        const sheet = await text(dialog());
        const fields = (await dialog().getByRole("textbox").count()) + (await dialog().getByRole("radio").count());
        ok("O8 kilitli görevin ayrıntısı kaydı gösterir, alanı ve değiştiren düğmesi yoktur", /Bu görev kilitli/.test(sheet) && /14 doğru, 6 yanlış, 10 boş/.test(sheet) && /Süre tutunca son 10 soru boş kaldı\./.test(sheet) && fields === 0 && !(await changers(dialog())).length, `${fields} alan · ${sheet.slice(0, 260)}`);
        await act(dialog().getByRole("button", { name: "Kapat", exact: true }).last());
        await closed();

        // Kendi görevi bu haftada işaretlenir.
        await visit("/ogrenci");
        const again = await main();
        ok("O9 duyuru kapatılınca geri gelmez, klavye odağı sayfada kalır", !/koçluğu sona erdirdi/.test(again) && focus === "icerik", `odak ${focus}`);
        await act(page.locator("main button[aria-pressed]:not([disabled])").filter({ visible: true }).first());
        await page.getByRole("status").filter({ hasText: /Görev tamamlandı|Günün tüm görevleri tamam/ }).first().waitFor({ timeout: 5000 });
        ok("O10 kendi görevi yine işaretlenir", /3\/3 tamamlandı, 3 kilitli/.test(await main()), cut(await main(), /\d+\/\d+ tamamlandı.{0,12}/));

        await visit("/ogrenci/koclarim");
        const coaches = await main();
        ok("O11 Koçlarım: biten koçluk tarihleri, kimin bitirdiği, nedeni ve notuyla durur", /2 Eylül 2026 – 8 Aralık 2026/.test(coaches) && coaches.includes("Burak Aydın koçluğu sona erdirdi.") && coaches.includes(`Nedeni: “${REASON}”`) && coaches.includes(`Notu: “${NOTE}”`) && (await button("Koçluğu bitir").count()) === 0, coaches.slice(0, 500));
        await visit("/ogrenci/koc-notlari");
        const notes = await main();
        ok("O12 paylaşılan notlar yazan koçun adıyla okunur, özel not görünmez", /Geçen hafta tamamlama oranın %86/.test(notes) && (notes.match(/Burak Aydın · \d+ [^\s\d]+ \d\d:\d\d/g) || []).length === 3 && !/iki hedefle bitirelim/.test(notes), notes.slice(0, 420));
        await visit("/ogrenci/mesajlar/th-elif");
        const chat = await main();
        ok("O13 geçmiş mesajlar okunur, yenisi yazılmaz", CHAT.test(chat) && /yeni mesaj gönderilemez/.test(chat) && (await page.locator("main textarea:visible").count()) === 0, chat.slice(-200));
      });
    } catch (e) {
      ok("K-O-V hazırlığı", false, e.message.split("\n").slice(0, 2).join(" "));
    }
  }

  // İşareti kaldırılmış ya da yalnızca not yazılmış görev bekler; kilitlenince "kalan iş" sayılmaz, girilen sonuç toplamda kalır.
  await step("O yarım kalan kayıt", async () => {
    const solved = (s) => [/Çözülen soru \d+/, /Süre .{1,14} Soru \d+/].map((re) => cut(s, re)).join(" · ");
    await go("/ogrenci");
    const first = await main();
    await act(page.locator("main").getByRole("button", { name: /^Türev.*Tamamlanmadı olarak işaretle/ }).filter({ visible: true }).first());
    await page.getByRole("status").filter({ hasText: "Görev yeniden bekliyor" }).first().waitFor({ timeout: 5000 });
    await act(page.locator("main").getByRole("button", { name: /^(?!.*işaretle).*Elektrik akımı/ }).filter({ visible: true }).first());
    await opened();
    await dialog().getByRole("textbox").last().fill("Yarın bakacağım");
    await act(dialog().getByRole("button", { name: "Kaydet", exact: true }));
    await closed();
    const during = await main();
    await visit("/ogrenci/koclarim");
    await act(button("Koçluğu bitir"));
    await opened();
    await act(ack());
    await act(submit());
    await closed();
    await visit("/ogrenci");
    const after = await main();
    ok("O16 kilitlenen bekleyen görev, notu ya da eski sonucu olsa da sayılmaz; girilen sonuç “Çözülen soru”da kalır", /1\/6 tamamlandı/.test(during) && /1\/2 tamamlandı, 4 kilitli/.test(after) && /Çözülen soru [1-9]/.test(solved(during)) && solved(during).split(" · ")[0] === solved(after).split(" · ")[0] && /Soru [1-9]/.test(solved(during).split(" · ")[1]) && solved(during).match(/Soru \d+$/)[0] === solved(after).match(/Soru \d+$/)[0], `${solved(first)} → ${solved(during)} → ${solved(after)} · ${cut(after, /\d+\/\d+ tamamlandı.{0,12}/)}`);
    await act(page.locator("main button[aria-pressed=false]:not([disabled])").filter({ visible: true }).first());
    await page.getByRole("status").filter({ hasText: "Günün tüm görevleri tamam" }).first().waitFor({ timeout: 5000 });
    const done = await main();
    ok("O17 yapılabilen son görev bitince gün tamamlanır", /2\/2 tamamlandı, 4 kilitli/.test(done) && (!vp.mobile || /Bugün tamam! Kalan görev yok/.test(done)), cut(done, /\d+\/\d+ tamamlandı.{0,12}/));
  });

  // Koçluk sürerken doğru olan cümle ("koçun da görür", "koçun atadı") bittikten sonra ekranda kalmaz.
  await step("O koçsuz öğrencinin okudukları", async () => {
    await go("/koc/ogrenciler/elif?sekme=plan");
    await week(/^Bu hafta$/);
    await act(page.locator("main li").filter({ hasText: "Kısmen" }).locator("[data-gorev-ac]").first());
    await opened();
    await act(dialog().getByRole("button", { name: "Plandan kaldır", exact: true }));
    await page.getByRole("alertdialog").or(dialog().filter({ hasText: "Görevi plandan kaldır" })).last().getByRole("button", { name: "Plandan kaldır", exact: true }).last().click();
    await closed();
    const read = async () => {
      await visit("/ogrenci/plan");
      const plan = await main();
      await visit("/ogrenci/akademik-profil");
      const profile = await main();
      await visit("/ogrenci");
      await act(page.locator("main").getByRole("button", { name: /^Düzenle/ }).last());
      await opened();
      const goal = await text(dialog());
      await page.keyboard.press("Escape");
      await closed();
      await act(page.locator("main").getByRole("button", { name: /^Dil bilgisi.*ayrıntıları aç$/ }).filter({ visible: true }).first());
      await opened();
      const task = await text(dialog());
      await page.keyboard.press("Escape");
      await closed();
      return { plan, removed: cut(plan, /\S+ \S+ plandan kaldırdığı görevler/), profile, goal, task };
    };
    const during = await read();
    await visit("/ogrenci/koclarim");
    await act(button("Koçluğu bitir"));
    await opened();
    await act(ack());
    await act(submit());
    await closed();
    const after = await read();
    const HAS = [/Kilitli görevleri koçun atadı/, /Koçunun plandan kaldırdığı görevler/, /koçunla “Temel profil” kapsamında paylaşılır/, /koçun da görür/, /Koçun, ilerleme paylaşımın açıkken görebilir/];
    const keys = ["plan", "plan", "profile", "goal", "task"];
    ok("O18 koçluk bitince plan görevleri “eski koçun” atadı der; kaldırılan görevler de onundur", HAS[0].test(during.plan) && HAS[1].test(during.plan) && /Kilitli görevleri eski koçun atadı/.test(after.plan) && /Eski koçunun plandan kaldırdığı görevler/.test(after.plan), `${during.removed} → ${after.removed}`);
    ok("O19 koçu olmayan öğrenciye “koçun görür” denmez", HAS.slice(2).every((re, i) => re.test(during[keys[i + 2]]) && !re.test(after[keys[i + 2]])) && /Hedefini sen belirlersin\./.test(after.goal) && /\/280 karakter\./.test(after.task) && /“Temel profil” kapsamında paylaşılır/.test(after.profile), HAS.slice(2).map((re, i) => `${re.test(during[keys[i + 2]])}/${re.test(after[keys[i + 2]])}`).join(" · "));
  });

  await step("O görevsiz gün", async () => {
    await movableDay();
    await page.evaluate(() => window.__testDay("2026-12-14"));
    const EMPTY = /Bugün için görev yok (Koçun henüz bugüne görev eklemedi\. )?Kendi görevini ekleyebilir/;
    await visit("/ogrenci");
    const during = await main();
    await visit("/ogrenci/koclarim");
    await act(button("Koçluğu bitir"));
    await opened();
    await act(ack());
    await act(submit());
    await closed();
    await visit("/ogrenci");
    const after = await main();
    ok("O22 görevi olmayan günde, koçu olmayan öğrenciye koçundan söz edilmez", !!during.match(EMPTY)?.[1] && !!after.match(EMPTY) && !after.match(EMPTY)[1], `${cut(during, EMPTY)} → ${cut(after, EMPTY)}`);
    await page.unroute(SCRIPTS);
  });

  await step("O iki koçla birlikte", async () => {
    // Kurulumdan ikinci bir koçluk da başlayabilir: ilk koçun mesajı ve notu öne çıkmayı sürdürür, o koçluk bitince kalkar.
    const NEW_MESSAGE = /Burak Aydın Koçun · bugün/;
    const NOTE_CARD = /Koçundan haftalık not/;
    await go("/ogrenci");
    await visit("/baslangic");
    for (const name of [/^12\. sınıf/, /^Sayısal/]) await act(page.getByRole("radio", { name }));
    const assign = page.getByRole("radio", { name: /^Bana koç atansın/ });
    for (let i = 0; i < 6 && !(await assign.isVisible()); i++) {
      await act(button("Devam et"));
      await page.waitForTimeout(200);
    }
    await act(assign);
    await act(button("Kurulumu bitir"));
    await page.getByRole("heading", { name: "Koçun atandı" }).waitFor();
    await visit("/veli/onaylar");
    await act(button("Onayla").first());
    await opened();
    await act(ack());
    await act(dialog().getByRole("button", { name: "Onaylıyorum", exact: true }));
    await closed();
    await visit("/ogrenci/koclarim");
    const running = await main();
    await visit("/ogrenci");
    const both = await main();
    await visit("/ogrenci/mesajlar/th-elif");
    await visit("/ogrenci");
    const read = await main();
    await visit("/ogrenci/koclarim");
    await act(button("Koçluğu bitir").first());
    await opened();
    const ending = await text(dialog());
    await act(ack());
    await act(submit());
    await closed();
    await visit("/ogrenci");
    const left = await main();
    ok("O20 iki koçluk birlikte sürerken ilk koçun mesajı ve notu “Bugün”de durur; o koçluk bitince kalkar", /Burak Aydın Etkin/.test(running) && /Volkan Tezcan Etkin/.test(running) && NEW_MESSAGE.test(both) && NOTE_CARD.test(read) && !NEW_MESSAGE.test(read) && /^Burak Aydın ile koçluğu bitir/.test(ending) && !NEW_MESSAGE.test(left) && !NOTE_CARD.test(left), `mesaj ${NEW_MESSAGE.test(both)}, okununca not ${NOTE_CARD.test(read)}, bitince ${NEW_MESSAGE.test(left) || NOTE_CARD.test(left)} · ${ending.slice(0, 60)}`);
  });

  // ---------------------------------------------------------------- D) Öğrencinin bitirmesi
  await step("D öğrenci bitirir", async () => {
    await go("/kurum/denetim");
    const logBefore = ends(await main());
    await visit("/ogrenci/koclarim");
    await act(button("Koçluğu bitir"));
    await opened();
    const said = await text(dialog());
    const mustTick = await ack().getAttribute("aria-required");
    if (vp.mobile) ok("D1 telefonda pencerenin düğmeleri en az 44 px", (await size(submit())) >= 44, `${await size(submit())}`);
    await act(submit());
    const held = await dialog().isVisible();
    ok("D2 pencere görevlerin kilitleneceğini ve kurumun kimin bitirdiğini göreceğini söyler; onay kutusu işaretlenmeden bitmez", /Koçunun atadığı görevler kilitlenir/.test(said) && /Kavşak Eğitim, koçluğu senin bitirdiğini görür\./.test(said) && !/kilit kalkar/.test(said) && held && mustTick === "true", `zorunlu ${mustTick} · ${said}`);
    // Pencerenin dışına basmak kapatmaz.
    if (!vp.mobile) await page.mouse.click(8, 450);
    else await page.touchscreen.tap(195, 12);
    await page.waitForTimeout(300);
    ok("D14 pencerenin dışına basmak kapatmaz", held && (await dialog().isVisible()));
    await act(ack());
    await act(submit());
    await closed();
    const own = await main();
    ok("D3 biten koçlukta “Koçluğu sen sona erdirdin” yazar, neden yazmaz", /Koçluğu sen sona erdirdin\./.test(own) && !/Nedeni:/.test(own), cut(own, /Burak Aydın.{0,160}/));
    await visit("/ogrenci");
    const today = await marks();
    ok("D4 görevler aynı biçimde kilitlenir; kendi kararı ayrıca duyurulmaz", today.locked === 5 && today.open === 1 && !/sona erdir/.test(await main()) && (await page.getByRole("button", { name: /^Kapat: Burak Aydın/ }).count()) === 0, JSON.stringify(today));
    await visit("/koc/ogrenciler/elif");
    ok("D5 koçun erişimi kapanır", (await main()).includes(CLOSED_PAGE));
    await visit("/kurum/denetim");
    const log = ends(await main());
    const event = await eventRow("İlişki öğrenci tarafından bitirildi");
    ok("D6 kurumun kaydına öğrencinin bitirdiği yazılır", log[1] === logBefore[1] + 1 && log[0] === logBefore[0] && /Elif Aksoy/.test(event) && /Burak Aydın/.test(event), `${logBefore} → ${log} · ${event}`);

    // Yeni koçluk veli onayı bekler; veli onaylamazsa hiç başlamamış görünür.
    await visit("/ogrenci/koclarim");
    await act(button("Bana koç atansın"));
    await page.waitForTimeout(1600);
    await visit("/veli/onaylar");
    await act(page.getByRole("button", { name: /Reddet/ }).first());
    if (await dialog().isVisible().catch(() => false)) {
      await opened();
      await act(dialog().getByRole("button", { name: /Reddet/ }).last());
      await closed();
    }
    await visit("/ogrenci/koclarim");
    const refused = await main();
    ok("D7 velinin onaylamadığı koçluk başlamamış görünür", /Velin onay vermedi; koçluk başlamadı\./.test(refused) && /tarihinde istendi/.test(refused), cut(refused, /Geçmiş.{0,400}/));
    const badges = (s) => [/Başlamadı/g, /Sona erdi/g].map((re) => (s.match(re) || []).length).join("+");
    await visit("/veli");
    const guardian = await main();
    ok("D11 başlamamış koçluğun rozeti “Başlamadı”dır; velide başlamış ilişki sayılmaz", badges(refused) === "1+2" && badges(guardian) === "1+2" && /Etkin koçluk 0 2 ilişkiden/.test(guardian), `öğrenci ${badges(refused)}, veli ${badges(guardian)} · ${cut(guardian, /Etkin koçluk \d+.{0,20}/)}`);
    await visit("/ogrenci/koclarim");
    // Öğrenci de onay beklerken vazgeçebilir.
    await act(button("Bana koç atansın"));
    await page.waitForTimeout(200);
    await act(button("Koçluğu bitir"));
    await opened();
    const waiting = await text(dialog());
    await act(ack());
    await act(submit());
    await closed();
    const toast = await text(page.locator(".anim-toast[data-state='open']").filter({ hasText: /Koçluk bitti|vazgeçtin/ }).last());
    const HAD = /erişimi(nin)? hemen kapan|ilerlemeni|Sohbet salt okunur|yeni bir davet gerekir/;
    ok("D12 başlamamış koçlukta pencere ve bildirim, hiç açılmamış erişimin kapandığını söylemez", HAD.test(said) && !HAD.test(waiting) && /Koçluk henüz başlamadı/.test(waiting) && /koçluk başlamadı/i.test(toast) && !/erişimi kapandı/.test(toast), `${waiting.slice(0, 260)} · ${toast}`);
    const left = await main();
    ok("D8 onay beklerken vazgeçilen koçluk da başlamamış görünür", /Sen vazgeçtin; koçluk başlamadı\./.test(left) && (left.match(/tarihinde istendi/g) || []).length === 2 && (left.match(/Koçluğu sen sona erdirdin\./g) || []).length === 1, cut(left, /Geçmiş.{0,600}/));
  });

  await step("D koç değiştirir", async () => {
    const LOCKS = /Koçunun atadığı görevler kilitlenir/;
    const HAS_COACH = /Zaten bir koçun var Burak Aydın \(Kavşak Eğitim\)/;
    const invitation = async () => {
      await visit("/davet?kod=K7QM-4XPT-29");
      return main();
    };
    await go("/ogrenci/koclarim");
    const during = await invitation();
    await visit("/ogrenci/koclarim");
    await act(button("Koçluğu bitir"));
    await opened();
    await act(ack());
    await act(submit());
    await closed();
    const after = await invitation();
    ok("D9 davet sayfası “Zaten bir koçun var” uyarısını yalnızca süren koçlukta gösterir", HAS_COACH.test(during) && /Selin Demir seninle çalışmak istiyor/.test(after) && !/Zaten bir koçun var/.test(after), cut(after, /Zaten.{0,120}/));

    // Koç değiştirme de koçluğu bitirir: süren koçlukta kilit söylenir; başlamamış koçluğun görevi yoktur, orada yazmaz.
    const change = async () => {
      await visit("/ogrenci/koclarim");
      await act(button("Koçumu değiştir"));
      await opened();
      return text(dialog());
    };
    await visit("/ogrenci/koclarim");
    await act(button("Bana koç atansın"));
    await page.waitForTimeout(1600);
    const pending = await change();
    const mustPick = await dialog().getByRole("radiogroup").getAttribute("aria-required");
    await page.keyboard.press("Escape");
    await closed();
    await visit("/veli/onaylar");
    await act(button("Onayla").first());
    await opened();
    await act(ack());
    await act(dialog().getByRole("button", { name: "Onaylıyorum", exact: true }));
    await closed();
    const active = await change();
    ok("D10 “Koçumu değiştir” penceresi, süren koçluğun görevlerinin kilitleneceğini söyler", LOCKS.test(active) && /Ne olacak\?/.test(pending) && !LOCKS.test(pending), `onay beklerken ${LOCKS.test(pending)}, sürerken ${LOCKS.test(active)}`);
    const SHUTS = /Şu anki koçunun erişimi hemen kapanır/;
    ok("D13 bekleyen koçlukta “erişimi kapanır” demez; neden seçimi zorunlu diye bildirilir", SHUTS.test(active) && !SHUTS.test(pending) && /Bekleyen istek kapanır/.test(pending) && mustPick === "true", `beklerken ${SHUTS.test(pending)}, sürerken ${SHUTS.test(active)} · zorunlu ${mustPick}`);
  });

  if (errors.length || !ONLY.length) ok("Z tarayıcı hatası yok", !errors.length, errors.slice(0, 4).join(" · "));
  await ctx.close();
}

// ---------------------------------------------------------------- T) Temalar ve dar ekran
async function themes(browser) {
  for (const [vp, theme] of [
    [{ name: "320", width: 320, height: 640, mobile: true }, "light"],
    [{ name: "390", width: 390, height: 844, mobile: true }, "dark"],
    [{ name: "1440", width: 1440, height: 900, mobile: false }, "light"],
    [{ name: "1440", width: 1440, height: 900, mobile: false }, "dark"],
  ]) {
    const { ctx, page, errors, d } = await open(browser, vp, theme);
    const label = `${vp.name} ${theme === "dark" ? "koyu" : "açık"}`;
    const found = [];
    const scan = async (where) => {
      if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
      const v = vp.width < 390 ? [] : await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
        return r.violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].target.join(" ")}`);
      });
      const wide = await d.overflow();
      if (v.length || wide > 0) found.push(`${where}: ${v.join(" | ")}${wide > 0 ? ` ${wide} px taşma` : ""}`);
      seen.push(where);
    };
    const seen = [];
    try {
      await d.go("/koc/ogrenciler/elif?sekme=plan");
      await d.act(page.getByRole("radio", { name: /^Bu hafta$/ }));
      await d.act(d.button("Önceki hafta"));
      await page.waitForTimeout(300);
      await scan("koçun geçen haftası");
      await d.act(page.getByRole("tab", { name: "Kapsam" }));
      await d.act(d.button("Koçluğu bitir"));
      await d.opened();
      await scan("bitirme penceresi");
      await d.act(d.submit());
      await page.waitForTimeout(200);
      await scan("bitirme penceresi, eksik alanlar");
      await d.coachEnds();
      await page.waitForTimeout(400);
      await scan("bittikten sonra liste");
      await d.visit("/ogrenci");
      await scan("öğrenci, Bugün");
      await d.visit("/ogrenci/plan");
      await scan("öğrenci, Plan");
      await d.act(page.locator("main").getByRole("button", { name: /Biten koçluktan/ }).filter({ visible: true }).last());
      await d.opened();
      await scan("kilitli görev");
      await page.keyboard.press("Escape");
      await d.closed();
      await d.visit("/ogrenci/koclarim");
      await scan("öğrenci, Koçlarım");
      record(label, `T1 pencerede ve kilitli ekranlarda ${vp.width < 390 ? "" : "axe ihlali ve "}taşma yok`, !found.length && seen.length === 8, found.join(" ; ") || `${seen.length} ekran tarandı`);
      record(label, "T2 tarayıcı hatası yok", !errors.length, errors.slice(0, 4).join(" · "));
    } catch (e) {
      record(label, "T temalar", false, e.message.split("\n").slice(0, 2).join(" "));
    }
    await ctx.close();
  }
}

(async () => {
  const browser = await engine.launch();
  for (const vp of VIEWPORTS) await scenario(browser, vp);
  if (only("T")) await themes(browser);
  await browser.close();
  const failed = results.filter((r) => !r.pass);
  console.log(`motor: ${engineName} · ${results.length - failed.length}/${results.length} geçti`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ engine: engineName, base: B, results }, null, 1));
  console.log(failed.length ? "SONUÇ: BAŞARISIZ" : "SONUÇ: GEÇTİ");
  process.exit(failed.length ? 1 : 0);
})();
