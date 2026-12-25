// Haftalık plan ve denemeler: aynı bilgi bütün ekranlarda aynıdır ve her işlem yalnızca kendi haftasına, kendi dersine
// dokunur. Kuralların kendisi birim testlerindedir (tests/birim/); burada ekranın o kurallara uyduğu denetlenir.
// Her senaryo telefonda (390) ve masaüstünde (1440) koşar.
//   Y) Haftalık yüzde: öğrencinin Bugün ve Plan ekranı, koçun listesi ve öğrenci sayfası, veli özeti aynı yüzdeyi yazar.
//      Öğrenci bir görevi işaretleyince hepsi birlikte değişir.
//   A) Koçun ataması: "Öğrenciye ata" yalnızca ekrandaki haftanın taslaklarını atar; pencere haftayı ve sayıyı yazar.
//   H) Öğrencinin haftası: "Görev ekle" yalnızca içinde bulunulan haftadadır; öteki haftalarda nedeni ve dönüş düğmesi
//      görünür. İşaretleme ve "Geri al" her haftada çalışır.
//   D) Branş denemesi: tek dersin denemesi kendi bölümünde görünür; öğrencinin, koçun ve velinin gördüğü genel netler,
//      ortalamalar ve işaretler değişmez. Tam deneme seçiliyken tek ders doldurulursa da branş denemesi olarak kaydedilir;
//      türü yanlış olan kayıt silinmeden, tek dokunuşla çevrilir.
//   G) Başka bir gün: örnek veride bulunmayan durumlar (günü gelen görev yok, görevi olan geçen hafta, günü geçmiş taslak).
// Oturum bellekte tutulduğu için kişi değiştirirken sayfa yenilenmez (uygulama içi geçiş). Veriler sentetiktir.
// Kullanım: BASE_URL=http://localhost:3100 node tests/plan-deneme.cjs [çıktı.json]   (YALNIZ=Y: yalnızca bu bölümler)
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const fs = require("fs");

const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];
const ONLY = (process.env.YALNIZ || "").split(",").filter(Boolean);
const VIEWPORTS = [
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "1440", width: 1440, height: 900, mobile: false },
];
const canon = (r) => {
  const [p, q] = r.split("?");
  return (STATIK && !p.endsWith("/") ? `${p}/` : p) + (q ? `?${q}` : "");
};
const results = [];

async function scenario(vp) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: "light" }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));

  const ok = (name, pass, detail = "") => {
    results.push({ viewport: vp.name, name, pass: !!pass, detail: pass ? "" : String(detail).slice(0, 300) });
    console.log(`${pass ? "  ✓" : "  ✗"} ${vp.name} · ${name}${pass ? "" : " — " + String(detail).slice(0, 300)}`);
  };
  const step = async (name, fn) => {
    if (ONLY.length && !ONLY.includes(name[0])) return;
    try {
      await fn();
    } catch (e) {
      ok(name, false, e.message.split("\n").slice(0, 2).join(" "));
    }
  };
  const act = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    return vp.mobile ? loc.tap() : loc.click();
  };
  const go = (r) => page.goto(B + canon(r), { waitUntil: "networkidle" });
  const text = async (loc) => (await loc.innerText()).replace(/\s+/g, " ").trim();
  const main = () => text(page.locator("main"));
  /** Uygulama içi geçiş: oturumdaki değişiklikler korunur. */
  const visit = async (path) => {
    await page.evaluate((p) => window.next.router.push(p), canon(path));
    await page.waitForURL((u) => u.pathname.replace(/\/$/, "") === path.split("?")[0].replace(/\/$/, ""), { timeout: 8000 });
    await page.waitForTimeout(200);
  };
  const dialog = () => page.getByRole("dialog");
  const opened = async () => {
    await dialog().waitFor({ state: "visible", timeout: 6000 });
    await page.waitForTimeout(250);
  };
  const closed = () => dialog().waitFor({ state: "hidden", timeout: 6000 });
  /** Ekrandaki bildirimin metni. */
  const toastText = async (title) => {
    const t = page.getByRole("status").filter({ hasText: title }).first();
    await t.waitFor({ state: "visible", timeout: 5000 });
    return text(t);
  };
  /** Koçun plan ekranında açık olan haftayı değiştirir. */
  const coachWeek = async (name) => {
    await act(page.getByRole("radio", { name }));
    await page.waitForTimeout(200);
  };
  const cut = (s, re) => (s.match(re) || [`bulunamadı: ${s.slice(0, 160)}`])[0];

  // ---------------------------------------------------------------- Y) Haftalık yüzde
  /** Aynı oranı gösteren yerler. Koçun tablosu ve önizleme paneli yalnızca masaüstündedir. */
  const everywhere = async () => {
    const seen = {};
    await visit("/ogrenci");
    seen["öğrenci, Bugün"] = cut(await main(), /Tamamlama (%\d+|—)/);
    await visit("/ogrenci/plan");
    seen["öğrenci, Plan"] = cut(await main(), /Bugüne kadar (%\d+|—)/);
    await visit("/koc");
    const list = () => page.getByRole("list", { name: "Öğrenci listesi" }).getByRole("listitem").filter({ hasText: "Elif Aksoy" }).first();
    if (!vp.mobile) {
      await act(page.getByRole("radio", { name: "Kart" }));
      const preview = await text(page.getByRole("complementary").filter({ hasText: "Elif Aksoy" }).first());
      seen["koç, önizleme"] = /İlerleme paylaşımı kapalı\./.test(preview) ? "Kapalı" : cut(preview, /Bu hafta (%\d+|—)/);
    }
    seen["koç, liste"] = cut(await text(list()), /Bu hafta (%\d+|—|Kapalı)/);
    if (!vp.mobile) {
      await act(page.getByRole("radio", { name: "Tablo" }));
      const head = (await page.getByRole("columnheader").allInnerTexts()).map((t) => t.trim());
      const cells = await page.getByRole("row").filter({ hasText: "Elif Aksoy" }).first().getByRole("cell").allInnerTexts();
      seen["koç, tablo"] = (cells[head.indexOf("Bu hafta")] || "sütun yok").replace(/\s+/g, " ").trim();
      await act(page.getByRole("radio", { name: "Kart" }));
    }
    await visit("/koc/ogrenciler/elif");
    seen["koç, öğrenci sayfası"] = cut(await main(), /Bu hafta tamamlama (%\d+|—|Kapalı)/);
    // Son haftalar: bu haftanın çubuğu yoksa nedeni yazılıdır.
    const bars = page.getByRole("list", { name: "Haftalık tamamlama oranları" });
    const why = await main();
    const last = (await bars.count()) ? await text(bars) : "";
    seen["koç, son haftalar"] = /Bu hafta/.test(last) ? cut(last, /Bu hafta: (%\d+)/) : /Bu hafta henüz günü gelen görev yok\./.test(why) ? "—" : /İlerleme paylaşımı kapalı\./.test(why) ? "Kapalı" : `açıklama yok: ${last}`;
    await visit("/veli");
    seen["veli, özet"] = cut(await main(), /Bu hafta tamamlama (%\d+|—)/);
    seen["veli, cümle"] = cut(await main(), /Bu hafta şu ana kadar (%\d+|—)/);
    return seen;
  };
  const same = (seen, want) => Object.entries(seen).filter(([, v]) => !new RegExp(`${want}$`).test(v)).map(([k, v]) => `${k}: ${v}`);
  await step("Y haftalık yüzde", async () => {
    await go("/ogrenci/plan");
    const row = await main();
    ok("Y1 Plan ekranı görev sayısını ve bugüne kadarki yüzdeyi ayrı yazar", /6\/30 görev/.test(row) && /Bugüne kadar %93/.test(row), cut(row, /6\/30 görev.{0,80}/));
    const bar = page.getByRole("progressbar", { name: "Haftanın görevleri" });
    const said = (await bar.count()) ? [await bar.getAttribute("aria-valuenow"), await bar.getAttribute("aria-valuemax"), await bar.getAttribute("aria-valuetext")].join(" | ") : "çubuk yok";
    ok("Y2 çubuk haftanın tamamını gösterir ve ekran okuyucuya sayıyla okunur", said === "6 | 30 | 30 görevden 6 tanesi tamamlandı", said);
    const first = await everywhere();
    ok("Y3 öğrenci, koç ve veli ekranları aynı yüzdeyi yazar: %93", !same(first, "%93").length, same(first, "%93").join(" · "));
    await visit("/koc/ogrenciler/elif");
    const kpi = cut(await main(), /Bu hafta tamamlama .{0,60}/);
    ok("Y4 koç, yüzdenin yanında kısmen yapılanı da okur", /%93 6\/7 görev, 1’i kısmen/.test(kpi), kpi);

    /** Öğrenci, seçili gündeki ilk bekleyen görevi tamamlar. */
    const completeFirst = async () => {
      await act(page.locator("main").getByRole("button", { name: /: tamamlandı olarak işaretle$/ }).first());
      await page.waitForTimeout(500);
    };
    await visit("/ogrenci");
    await completeFirst();
    const second = await everywhere();
    ok("Y5 öğrenci bugünün bir görevini bitirince hepsi birlikte %94 olur", !same(second, "%94").length, same(second, "%94").join(" · "));

    // "Kapalı" paylaşımın kapalı olduğunu, "—" günü gelen görev olmadığını söyler; ikisi karışmaz.
    await visit("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Görev ilerlemesi" }));
    await opened();
    await act(dialog().getByRole("button", { name: "Kapat", exact: true }).last());
    await closed();
    const third = await everywhere();
    const wrong = Object.entries(third).filter(([k, v]) => !(k.startsWith("koç") ? /Kapalı( \(paylaşım açık değil\))?$/ : /%94$/).test(v));
    ok("Y6 paylaşım kapanınca koçun bütün ekranları “Kapalı” yazar, öğrenci ve veli yüzdeyi görür", !wrong.length, wrong.map(([k, v]) => `${k}: ${v}`).join(" · "));
  });

  // ---------------------------------------------------------------- A) Koçun ataması
  await step("A koçun ataması", async () => {
    await go("/koc/ogrenciler/elif?sekme=plan");
    const drafts = async () => Number((((await main()).match(/(\d+) taslak görev/) || [])[1]) || 0);
    /** Açık haftaya ilk şablonu taslak olarak ekler. */
    const template = async () => {
      await act(page.getByRole("button", { name: "Şablondan uygula" }));
      await opened();
      await act(dialog().getByRole("button", { name: "Uygula", exact: true }).first());
      await closed();
    };
    await coachWeek(/^Bu hafta$/);
    await template();
    const here = await drafts();
    await coachWeek(/^Gelecek hafta/);
    await template();
    const there = await drafts();
    ok("A0 iki haftada da taslak var ve sayıları farklı", here > 0 && there > here, `${here} ve ${there}`);
    await act(page.getByRole("button", { name: "Öğrenciye ata" }));
    await opened();
    const ask = await text(dialog());
    ok("A1 pencere ekrandaki haftanın sayısını yazar", ask.includes(`${there} görevi ata`), ask);
    ok("A2 pencere haftayı yazar", ask.includes("14 Aralık – 20 Aralık haftası."), ask);
    ok("A3 pencere yerinde kalan taslakları söyler", ask.includes(`Başka haftalardaki ${here} taslak yerinde kalır.`), ask);
    await dialog().getByRole("button", { name: "Ata", exact: true }).dblclick();
    await closed();
    const said = await toastText("Plan atandı");
    ok("A4 bildirim haftayı ve sayıyı yazar", said.includes(`14 Aralık – 20 Aralık haftasına ${there} görev eklendi.`), said);
    const toasts = await page.getByRole("listitem").filter({ hasText: "Plan atandı" }).allInnerTexts();
    ok("A4b çift tıklama tek bildirim çıkarır", toasts.length === 1, toasts.join(" · ").replace(/\s+/g, " "));
    ok("A5 atanan haftada taslak kalmadı", (await drafts()) === 0, String(await drafts()));
    await coachWeek(/^Bu hafta$/);
    ok("A6 öteki haftanın taslakları taslak olarak duruyor", (await drafts()) === here, `${await drafts()} (beklenen ${here})`);
    await visit("/ogrenci/plan");
    const now = cut(await main(), /\d+\/\d+ görev/);
    await act(page.getByRole("button", { name: "Sonraki hafta" }));
    await page.waitForTimeout(250);
    const later = cut(await main(), /\d+\/\d+ görev/);
    ok("A7 öğrenci yalnızca atanan haftanın görevlerini görür", now === "6/30 görev" && later === `0/${there} görev`, `${now}; ${later}`);
  });

  // ---------------------------------------------------------------- H) Öğrencinin haftası
  await step("H öğrencinin haftası", async () => {
    /** Görünen bütün ekleme düğmeleri: üstteki, telefondaki, boş durumdaki ve gün başına olanlar. */
    const adders = () => page.getByRole("button", { name: /görev ekle$/i }).count();
    const button = (name) => page.getByRole("button", { name, exact: true });
    const shift = async (name) => {
      await act(button(name));
      await page.waitForTimeout(250);
    };
    /** Ekranın sunduğu bütün plan görünümlerinde ekleme düğmesi sayısı. */
    const perView = async () => {
      const seen = {};
      for (const v of vp.mobile ? ["Gün", "Liste"] : ["Hafta", "Gün", "Liste"]) {
        await act(page.getByRole("radio", { name: v, exact: true }));
        await page.waitForTimeout(150);
        seen[v] = await adders();
      }
      await act(page.getByRole("radio", { name: vp.mobile ? "Gün" : "Hafta", exact: true }));
      return seen;
    };
    const WHY = "Görev eklemek ve düzenlemek yalnızca içinde bulunduğun haftada açık.";

    await go("/koc/ogrenciler/elif?sekme=plan");
    await coachWeek(/^Gelecek hafta/);
    await act(button("Görev ekle"));
    await opened();
    await dialog().getByRole("textbox", { name: "Konu", exact: true }).fill("Gelecek haftanın konusu");
    await act(dialog().getByRole("button", { name: "Ekle", exact: true }));
    await closed();
    await act(button("Öğrenciye ata"));
    await opened();
    await act(dialog().getByRole("button", { name: "Ata", exact: true }));
    await closed();
    ok("H0 koç gelecek haftaya görev ekleyip atayabilir", /14 Aralık – 20 Aralık haftasına 1 görev eklendi/.test(await toastText("Plan atandı")));

    await visit("/ogrenci/plan");
    const now = await perView();
    ok("H1 bu haftanın bütün görünümlerinde görev eklenir", Object.values(now).every((n) => n > 0) && !(await main()).includes(WHY), JSON.stringify(now));
    const top = async () => Math.round((await button("Sonraki hafta").boundingBox()).y + (await page.evaluate(() => window.scrollY)));
    const topNow = await top();
    await shift("Sonraki hafta");
    const topNext = await top();
    ok("H1b hafta değişince hafta düğmeleri yerinden oynamaz", topNow === topNext, `${topNow} → ${topNext}`);
    const next = await perView();
    ok("H2 gelecek haftanın hiçbir görünümünde ekleme düğmesi yok", Object.values(next).every((n) => n === 0), JSON.stringify(next));
    const seen = await main();
    ok("H3 neden eklenemediği ve “Bu hafta” düğmesi görünür", seen.includes(WHY) && (await button("Bu hafta").count()) === 1, seen.slice(0, 220));
    ok("H4 simge açıklaması başka haftada düzenleme sözü vermez", /Kendi görevin: durum, sonuç ve not girebilirsin/.test(seen) && !/düzenleyebilir, silebilirsin/.test(seen), cut(seen, /Kendi görevin:.{0,60}/));
    await act(page.getByRole("radio", { name: "Gün", exact: true }));
    await act(page.getByRole("group", { name: "Gün seç" }).getByRole("button").nth(3));
    ok("H5 boş günde ekleme çağrısı yok", /Bu gün boş/.test(await main()) && !/kendi görevini ekleyebilirsin/.test(await main()) && (await adders()) === 0);

    await act(page.getByRole("group", { name: "Gün seç" }).getByRole("button").first());
    await act(page.locator("main").getByRole("button", { name: /: tamamlandı olarak işaretle$/ }).first());
    // Günün tek görevi: bildirim "Günün tüm görevleri tamam" der.
    await toastText(/Görev tamamlandı|Günün tüm görevleri tamam/);
    const marked = cut(await main(), /\d+\/\d+ görev/);
    await act(page.getByRole("button", { name: "Geri al" }).first());
    await page.waitForTimeout(500);
    const undone = cut(await main(), /\d+\/\d+ görev/);
    ok("H6 başka haftadaki görev işaretlenir ve geri alınır", marked === "1/1 görev" && undone === "0/1 görev", `${marked} → ${undone}`);
    ok("H7 gelecek haftada yüzde yazmaz", !/Bugüne kadar|Tamamlama|%/.test(cut(await main(), /\d+\/\d+ görev.{0,80}/)), cut(await main(), /\d+\/\d+ görev.{0,80}/));

    await shift("Sonraki hafta");
    const empty = await main();
    ok("H8 boş gelecek hafta ne yapılacağını söyler", empty.includes("Bu haftaya henüz görev atanmadı. Kendi görevlerini hafta başlayınca ekleyebilirsin.") && (await adders()) === 0, empty.slice(0, 260));
    await shift("Bu haftaya dön");
    ok("H9 “Bu haftaya dön” bu haftayı açar", /7 Aralık – 13 Aralık 2026/.test(await main()) && (await adders()) > 0);
    await shift("Önceki hafta");
    ok("H10 geçen haftada ekleme düğmesi yok", (await adders()) === 0 && (await button("Bu hafta").count()) === 1, String(await adders()));
    await shift("Bu hafta");

    // Kendi görevi: bu haftada eklenir, düzenlenir, silinir ve geri alınır.
    await act(button("Görev ekle").first());
    await opened();
    await dialog().getByRole("textbox", { name: "Konu", exact: true }).fill("Kendi eklediğim konu");
    await act(dialog().getByRole("button", { name: "Ekle", exact: true }));
    await closed();
    await toastText("Görev eklendi");
    const mine = () => page.locator("main").getByRole("button", { name: /^(?!.*işaretle).*Kendi eklediğim konu/ });
    await act(mine().first());
    await opened();
    ok("H11 kendi görevinde “Düzenle” ve “Görevi sil” var", (await dialog().getByRole("button", { name: "Düzenle" }).count()) === 1 && (await dialog().getByRole("button", { name: "Görevi sil" }).count()) === 1);
    await act(dialog().getByRole("button", { name: "Görevi sil" }));
    await closed();
    await toastText("Görev silindi");
    const gone = await mine().count();
    await act(page.getByRole("button", { name: "Geri al" }).first());
    await page.waitForTimeout(500);
    ok("H12 silinen kendi görevi geri alınır", gone === 0 && (await mine().count()) === 1, `${gone} → ${await mine().count()}`);

    // Eklenen görev, başka haftaya geçildikten sonra bildirimden açılıp düzenlenir.
    await act(button("Görev ekle").first());
    await opened();
    await dialog().getByRole("textbox", { name: "Konu", exact: true }).fill("Günü değişecek konu");
    await act(dialog().getByRole("button", { name: "Ekle", exact: true }));
    await closed();
    await shift("Sonraki hafta");
    await act(page.getByRole("listitem").filter({ hasText: "Günü değişecek konu" }).getByRole("button", { name: "Görevi aç" }));
    await opened();
    await act(dialog().getByRole("button", { name: "Düzenle" }));
    await dialog().getByRole("textbox", { name: "Konu", exact: true }).waitFor({ state: "visible", timeout: 6000 });
    await page.waitForTimeout(250);
    await act(dialog().getByRole("combobox", { name: /^Gün/ }));
    const offered = (await page.getByRole("option").allInnerTexts()).map((t) => t.trim());
    await act(page.getByRole("option", { name: "Cuma, 11 Aralık" }));
    await act(dialog().getByRole("button", { name: "Kaydet", exact: true }));
    await closed();
    const moved = await toastText("Görev güncellendi");
    ok("H13 başka haftadayken bildirimden açılan görevin formu bu haftanın günlerini sunar ve kaydeder", offered.length === 7 && offered[0] === "Pazartesi, 7 Aralık" && offered[6] === "Pazar, 13 Aralık" && /Cuma/.test(moved), `${offered.join(", ")} · ${moved}`);
  });

  // ---------------------------------------------------------------- D) Branş denemesi
  await step("D branş denemesi", async () => {
    const pick = (name) => act(dialog().getByRole("radio", { name, exact: true }));
    const picked = async (name) => (await dialog().getByRole("radio", { name, exact: true }).getAttribute("aria-checked")) === "true";
    const choice = (label) => dialog().getByLabel(label, { exact: true }).count();
    const box = (name) => dialog().getByRole("textbox", { name, exact: true });
    const lines = () => dialog().getByRole("textbox", { name: /doğru sayısı$/ }).count();
    const save = () => act(dialog().getByRole("button", { name: "Kaydet", exact: true }).last());
    const form = async () => {
      await act(page.getByRole("button", { name: "Deneme ekle", exact: true }).first());
      await opened();
    };
    /** Açık bildirimleri kapatır; telefonda listenin son satırlarını örterler. */
    const quiet = async () => {
      const close = page.getByRole("button", { name: "Bildirimi kapat" });
      while (await close.count()) {
        await act(close.last());
        await page.waitForTimeout(350);
      }
    };
    const section = () => page.getByRole("region", { name: "Branş denemeleri" });
    /** Düğmenin dokunulabilen yüksekliği (sayfada çalışır). Üst ya da alt kenarı örtülü veya ekran dışındaysa 0. */
    const reach = (el) => {
      const r = el.getBoundingClientRect();
      return [r.top + 1, r.bottom - 1].every((y) => el.contains(document.elementFromPoint(r.left + r.width / 2, y))) ? r.height : 0;
    };
    /** Pencere yerine oturduktan sonra içindeki düğmelerin yüksekliği. */
    const heights = async (...names) => {
      await dialog().last().evaluate((el) => Promise.all(el.getAnimations().map((x) => x.finished)).then(() => {}));
      return Promise.all(names.map((name) => dialog().getByRole("button", { name, exact: true }).last().evaluate(reach)));
    };
    /** Telefonda en az 44 px; masaüstünde değişmedi (pencerede 36, bildirimde 32 px). */
    const sized = (list, desktop = 36) => list.every((h) => (vp.mobile ? h >= 44 : h === desktop));
    /** Aynı ölçü telefon yan tutulunca (844 × 390); masaüstünde boş liste. */
    const rotated = async (measure) => {
      if (!vp.mobile) return [];
      const turn = async (width, height) => {
        await page.setViewportSize({ width, height });
        await page.waitForFunction((w) => innerWidth === w, width);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); // bildirim yeni yerine geçsin
      };
      await turn(844, 390);
      const list = await measure();
      await turn(vp.width, vp.height);
      return list;
    };
    const sideways = (...names) => rotated(() => heights(...names));
    const D = "Temel Matematik doğru sayısı";
    const Y = "Temel Matematik yanlış sayısı";

    /** Genel netleri gösteren ekranların tam metni ve grafiklerinin okunan açıklaması; branş bölümü hariç. */
    const overall = async () => {
      const seen = {};
      const note = async (name) => {
        const charts = await page.locator("main [role=img]").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") || ""));
        seen[name] = `${(await main()).split("Branş denemeleri")[0].trim()} | ${charts.filter((c) => !/branş/i.test(c)).join(" | ")}`;
      };
      await visit("/ogrenci/denemeler");
      await note("öğrenci, Denemeler");
      await visit("/ogrenci");
      await note("öğrenci, Bugün");
      await visit("/koc");
      await note("koç, liste");
      await visit("/koc/ogrenciler/elif");
      await note("koç, Özet");
      await act(page.getByRole("tab", { name: "Denemeler" }));
      await page.waitForTimeout(200);
      await note("koç, Denemeler");
      await visit("/veli");
      await act(page.getByRole("radio", { name: "Desteklenmiş (önizleme)" }));
      await page.waitForTimeout(300);
      await note("veli, özet");
      return seen;
    };
    const changed = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]);

    await go("/ogrenci/denemeler");
    const before = await overall();
    ok("D0 başlangıçta genel netler: son 83,75, son 3 ortalama 80,00, 7 deneme", /Son net 83,75 .*Son 3 ortalama 80,00 Deneme sayısı 7/.test(before["öğrenci, Denemeler"]) && /83,75/.test(before["koç, Özet"]) && /TYT toplam net eğilimi/.test(before["veli, özet"]), cut(before["öğrenci, Denemeler"], /Son net .*?Deneme sayısı \d+/));

    // Form
    await visit("/ogrenci/denemeler");
    await form();
    ok("D1 form “Tam deneme” ile açılır ve dört dersi gösterir", (await picked("Tam deneme")) && !(await picked("Branş denemesi")) && (await lines()) === 4 && (await choice("Deneme kapsamı")) === 1 && (await choice("Ders")) === 0, `${await lines()} ders`);
    const formButtons = [...(await heights("Kaydet", "Vazgeç")), ...(await sideways("Kaydet", "Vazgeç"))];
    ok(`D1a “Kaydet” ve “Vazgeç” ${vp.mobile ? "telefon dik ve yan tutulunca en az 44 px yüksekliğinde" : "36 px yüksekliğinde (değişmedi)"}`, sized(formButtons), formButtons.join(" / "));
    await pick("Branş denemesi");
    ok("D2 branşta ders seçilene kadar sonuç satırı yok", (await choice("Ders")) === 1 && (await lines()) === 0 && /Önce dersi seç\./.test(await text(dialog())));
    await save();
    ok("D3 ders seçilmeden kaydedilmez", /Dersi seç\./.test((await dialog().getByRole("alert").allInnerTexts()).join(" ")) && (await dialog().isVisible()));
    const needed = await dialog().getByRole("group", { name: "Ders (zorunlu)", exact: true }).evaluateAll((els) => els.map((el) => `${document.getElementById(el.getAttribute("aria-describedby"))?.textContent} | odak ${el.contains(document.activeElement) ? "içeride" : "dışarıda"}`));
    ok("D3a ders alanı ekran okuyucuya zorunlu ve hatalı olduğunu söyler, odak oraya gider", needed.join() === "Dersi seç. | odak içeride", needed.join() || "alan yok");
    await pick("Fen");
    await pick("AYT");
    await save();
    ok("D3b sınav türü değişince ders yeniden seçilir", (await lines()) === 0 && /Dersi seç\./.test((await dialog().getByRole("alert").allInnerTexts()).join(" ")));
    await pick("TYT");
    await pick("Mat");
    ok("D4 yalnızca seçilen dersin satırı görünür", (await lines()) === 1 && (await box(D).count()) === 1 && !/Dersi seç\./.test((await dialog().getByRole("alert").allInnerTexts()).join(" ")));
    await box("Deneme adı").fill("Sentetik Matematik Denemesi 1");
    await box(D).fill("32");
    await box(Y).fill("9");
    await save();
    ok("D5 doğru + yanlış soru sayısını geçerse kaydedilmez (41)", /Doğru \+ yanlış 40 soruyu geçemez\./.test(await text(dialog())));
    await box(Y).fill("3");
    await save();
    await closed();
    const said = await toastText("Branş denemesi eklendi");
    ok("D6 kaydedince bildirim dersi, neti ve yerini yazar", /Temel Matematik 31,25 net\. “Branş denemeleri” bölümünde görünür\./.test(said), said);

    await form();
    ok("D6b form yeniden açılınca boş ve “Tam deneme” ile başlar", (await picked("Tam deneme")) && (await lines()) === 4 && !(await box(D).inputValue()) && !(await box("Deneme adı").inputValue()));
    if (vp.mobile) {
      await pick("Branş denemesi");
      await pick("Mat");
      await box("Deneme adı").fill("Sentetik Matematik Denemesi 2");
      await box(D).fill("32");
      await box(Y).fill("8");
      await save();
    } else {
      // Yalnızca klavye: ok tuşu gezer, boşluk seçer, Enter kaydeder.
      const key = async (...keys) => {
        for (const k of keys) {
          const from = await page.evaluateHandle(() => document.activeElement);
          await page.keyboard.press(k);
          // Ok ve Tab odağı taşır (ok tuşunda bir sonraki görevde), boşluk seçer; sıradaki tuş bunu bekler.
          await page.waitForFunction(([el, space]) => (space ? el.getAttribute("aria-checked") === "true" : document.activeElement !== el), [from, k === "Space"], { timeout: 5000 });
        }
      };
      await dialog().getByRole("radio", { name: "Tam deneme", exact: true }).focus();
      await key("ArrowRight", "Space", "Tab", "ArrowRight", "ArrowRight", "Space", "Tab");
      await page.keyboard.type("Sentetik Matematik Denemesi 2");
      await box(D).focus();
      await page.keyboard.type("32");
      await key("Tab");
      await page.keyboard.type("8");
      await page.keyboard.press("Enter");
    }
    await closed();
    await toastText("Branş denemesi eklendi");
    const group = await text(section());
    ok(`D7 doğru + yanlış = 40 kabul edilir; ders kendi içinde özetlenir${vp.mobile ? "" : " (klavyeyle girildi)"}`, group.includes("Temel Matematik Son net 30,00 / 40 En yüksek 31,25 Son 3 ortalama 30,63 Deneme sayısı 2"), group);
    const names = await section().getByRole("listitem").allInnerTexts();
    ok("D8 bölümde yalnızca bu dersin iki kaydı var, yeniden eskiye", (await section().getByRole("heading", { level: 3 }).count()) === 1 && names.length === 2 && /Denemesi 2/.test(names[0]) && /Denemesi 1/.test(names[1]), names.join(" · ").replace(/\s+/g, " "));

    const after = await overall();
    ok("D9 öğrencinin, koçun ve velinin genel netleri, grafikleri ve işaretleri aynı kalır", !changed(before, after).length, changed(before, after).map((k) => `${k}: ${after[k].slice(0, 120)}`).join(" · "));
    await visit("/koc/ogrenciler/elif");
    await act(page.getByRole("tab", { name: "Denemeler" }));
    ok("D10 koç da branş bölümünü görür", /Temel Matematik Son net 30,00/.test(await text(section())));
    await act(section().getByRole("listitem").first().getByRole("button"));
    await opened();
    ok("D11 koç, öğrencinin branş kaydını silemez ve çeviremez", !(await dialog().getByRole("button", { name: /^Kaydı sil$|çevir$/ }).count()) && /Öğrenci girdi/.test(await text(dialog())));
    await page.keyboard.press("Escape");
    await closed();

    // Ayrıntı, silme, geri alma
    await visit("/ogrenci/denemeler");
    await act(section().getByRole("listitem").first().getByRole("button"));
    await opened();
    const sheet = await text(dialog());
    ok("D12 ayrıntıda yalnızca girilen ders ve kendi üst sınırı var", /TYT branş denemesi/.test(sheet) && /Net 30,00 en çok 40/.test(sheet) && /genel netlere ve ortalamalara girmez\./.test(sheet) && (await dialog().locator("tbody tr").count()) === 1 && !/Türkçe/.test(sheet), sheet);
    await act(dialog().getByRole("button", { name: "Kaydı sil" }));
    const ask = await text(dialog().last());
    await act(page.getByRole("button", { name: "Sil", exact: true }));
    await closed();
    await toastText("Deneme silindi");
    const one = await section().getByRole("listitem").count();
    await act(page.getByRole("button", { name: "Geri al" }).first());
    await page.waitForTimeout(300);
    ok("D13 branş kaydı onayla silinir ve geri alınır", /branş denemelerinden kaldırılır/.test(ask) && one === 1 && (await section().getByRole("listitem").count()) === 2, `${ask.slice(0, 120)} · ${one} → ${await section().getByRole("listitem").count()}`);

    // Tam deneme seçiliyken tek ders dolu: kayıt branş denemesi olur. Tam deneme olduğunu kullanıcı kutuyla söyler.
    const FULL = "Bu bir tam deneme, öteki dersler boş";
    const AS_BRANCH = (subject) => `Branş denemesi olarak kaydedilir Yalnızca ${subject} dolu; genel netlere ve ortalamalara girmez. ${FULL}`;
    const AS_FULL = `Tam deneme olarak kaydedilir Öteki dersler boş sayılır; genel netlere ve ortalamalara girer. ${FULL}`;
    /** Formun bu durumda yazdığı not; yoksa "". */
    const note = () => dialog().locator("fieldset > div").filter({ hasText: "olarak kaydedilir" });
    const hint = async () => ((await note().count()) ? text(note()) : "");
    const keepFull = () => dialog().getByRole("checkbox", { name: FULL, exact: true });
    /** Seçimin altındaki açıklama ve yüksekliği. Ekran okuyucu bu satırı değiştikçe kendiliğinden okur. */
    const about = async () => {
      const el = dialog().getByRole("status");
      return { says: await text(el), high: await el.evaluate((e) => e.offsetHeight) };
    };
    await form();
    const emptyIs = await about();
    await box(D).fill("20");
    const single = await hint();
    const singleIs = await about();
    await box("Türkçe doğru sayısı").fill("30");
    const two = await hint();
    const twoIs = await about();
    await box("Türkçe doğru sayısı").fill("");
    ok("D14 tam denemede tek ders doluysa form bunun branş denemesi olarak kaydedileceğini yazar; iki ders doluysa yazmaz", single === AS_BRANCH("Temel Matematik") && two === "" && (await hint()) === single, `${single} / ${two}`);
    for (const n of ["Türkçe doğru sayısı", "Türkçe yanlış sayısı", "Fen Bilimleri doğru sayısı"]) await box(n).fill("0");
    const zeros = await hint();
    await box(D).fill("0");
    const nothing = await hint();
    for (const n of ["Türkçe doğru sayısı", "Türkçe yanlış sayısı", "Fen Bilimleri doğru sayısı"]) await box(n).fill("");
    const onlyZero = await hint();
    await box(D).fill("20");
    ok("D14a öteki derslere 0 yazmak denemeyi tam deneme yapmaz; yalnızca bir derse 0 yazılırsa da branştır", zeros === single && nothing === "" && onlyZero === single, `${zeros} / ${nothing} / ${onlyZero}`);
    await act(keepFull());
    const asked = await hint();
    const askedIs = await about();
    const stays = await keepFull().evaluate((el) => el === document.activeElement);
    await act(keepFull());
    ok("D15 kutu işaretlenince tam deneme, kaldırılınca branş denemesi yazar; odak kutuda kalır", asked === AS_FULL && stays && (await hint()) === single, `${asked} · odak kutuda: ${stays} · ${await hint()}`);
    ok("D15c ekran okuyucunun kendiliğinden okuduğu satırlarda işaret kutusu yok", (await keepFull().count()) === 1 && !(await dialog().locator("[role=status] [role=checkbox], [role=alert] [role=checkbox], [aria-live] [role=checkbox]").count()));
    await box(Y).fill("4");
    await pick("Branş denemesi");
    const branchIs = await about();
    ok("D15a “Branş denemesi” seçilince dolu ders kendiliğinden seçilir, sayılar korunur, not kalkar", (await picked("Mat")) && (await box(D).inputValue()) === "20" && (await box(Y).inputValue()) === "4" && (await hint()) === "", await hint());
    const inFull = [emptyIs, twoIs, askedIs];
    ok(
      "D15b seçimin altındaki satır kaydın nereye gireceğini yazar: boş formda, iki derste ve kutu işaretliyken genel netler; tek derste branş",
      inFull.every((x) => x.says === "Bütün derslerin denemesi. Genel netlere ve ortalamalara girer.") && singleIs.says === "Şu an yalnızca bir ders dolu; branş denemesi olarak kaydedilir." && branchIs.says === "Tek dersin denemesi. Genel netlere girmez, kendi dersinde ayrı gösterilir.",
      [...inFull, singleIs, branchIs].map((x) => x.says).join(" / "),
    );
    ok("D15d bu satır yazarken değişse de yüksekliği aynı kalır; yazılan alan yerinden oynamaz", singleIs.high > 0 && inFull.every((x) => x.high === singleIs.high), [...inFull, singleIs].map((x) => x.high).join(" / "));
    await pick("Tam deneme");
    ok("D16 tam denemeye dönünce de sayılar durur", (await lines()) === 4 && (await box(D).inputValue()) === "20");
    await act(keepFull()); // işaret, tür değişince kalmamalı
    await pick("YDT");
    await box("Yabancı Dil doğru sayısı").fill("60");
    ok("D17 YDT’de branş seçimi ve not yok", (await choice("Deneme kapsamı")) === 0 && (await hint()) === "");
    await pick("AYT");
    await box("Fizik doğru sayısı").fill("10");
    const physics = await hint();
    await box("Kimya doğru sayısı").fill("5");
    ok("D17b AYT’de de tek dersin notu çıkar, önceki türün işareti kalmaz; ikinci derste not kalkar", physics === AS_BRANCH("Fizik") && (await hint()) === "", physics);
    await pick("TYT");
    await quiet();
    /** Not, pencerenin kaydırılan alanında baştan sona görünüyor mu. */
    const inView = () =>
      note().evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.top + 2, r.bottom - 2].every((y) => el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
      });
    /** Ekranda görünen son bildirim: metni, uyarı simgesi ve kutusunun baştan sona görünür olup olmadığı. */
    const notice = async () => {
      const box = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Bildirimi kapat" }) }).last();
      if (!(await box.waitFor({ state: "visible", timeout: 3000 }).then(() => true, () => false))) return { said: "bildirim yok", clear: false, alert: false };
      await page.waitForTimeout(300);
      const clear = await box.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && [r.top + 2, r.top + r.height / 2, r.bottom - 2].every((y) => el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
      });
      return { said: await text(box), clear, alert: (await box.locator("svg.text-warning").count()) === 1 };
    };
    /** Tek basışın sonucu: form kapandı mı. Kapanmadıysa sonraki adımlar için kapatır. */
    const once = async (press) => {
      await press();
      const shut = await closed().then(() => true, () => false);
      if (!shut) {
        await page.keyboard.press("Escape");
        await closed();
      }
      return shut;
    };
    /** Ekrandaki genel netler ve branş bölümünde bir dersin "son net · deneme sayısı" özeti. */
    const overallNow = async () => cut(await main(), /Son net .*?Deneme sayısı \d+/);
    const subjectNow = async (name) => {
      const m = (await text(section())).match(new RegExp(`${name} Son net (\\S+) / \\d+ .*?Deneme sayısı (\\d+)`));
      return m ? `${m[1]} · ${m[2]}` : "yok";
    };
    /** Kaydın ayrıntısı; kayıt genel listede de branş bölümünde de olabilir. */
    const details = async (name) => {
      await act(page.locator("main").getByRole("button", { name: new RegExp(`^${name} `) }).first());
      await opened();
    };
    const back = () => page.getByRole("button", { name: "Geri al", exact: true }).last();
    /** Bildirimdeki düğmenin yüksekliği: dik ve yan. */
    const noticeButton = async (name) => {
      const measure = async () => [await page.getByRole("button", { name, exact: true }).last().evaluate(reach)];
      return [...(await measure()), ...(await rotated(measure))];
    };
    /** "Geri al"a, bildirimi okuyan biri gibi basar: çevirmeden sonraki yarım saniyede gelen basış çift dokunuş sayılır. */
    const undo = async () => {
      await page.waitForTimeout(600);
      await act(back());
      await page.waitForTimeout(300);
    };
    const ADDED = (subject) => `Branş denemesi eklendi Yalnızca ${subject} dolu; genel netlere girmez. Tam denemeyse çevir. Çevir`;
    const start = cut(before["öğrenci, Denemeler"], /Son net .*?Deneme sayısı \d+/);

    await box("Deneme adı").fill("Sentetik tek ders 1");
    await box("Türkçe doğru sayısı").fill("0");
    await box(D).fill("20");
    await box("Deneme adı").scrollIntoViewIfNeeded();
    const hidden = !(await inView());
    const shut = await once(save);
    ok("D17c not ekranın dışındayken de tek “Kaydet” yeter: kayıt branş denemesi olur, genel netler değişmez", hidden && shut && (await overallNow()) === start && (await subjectNow("Temel Matematik")) === "20,00 · 3", `önce gizli: ${hidden} · kapandı: ${shut} · ${await overallNow()} · ${await subjectNow("Temel Matematik")}`);
    const told = await notice();
    ok("D18 kayıttan sonra bildirim türü, nedeni ve “Çevir” düğmesini gösterir; ekranda görünür", told.clear && told.alert && told.said === ADDED("Temel Matematik"), `görünür: ${told.clear} · uyarı simgesi: ${told.alert} · ${told.said}`);
    if (!vp.mobile) {
      // Süre yalnızca burada ölçülebilir: telefonda, önceki bildirim elle kapatıldıysa sonraki kendiliğinden kapanmıyor.
      await page.waitForTimeout(5000);
      const later = await notice();
      ok("D18a bildirim okunacak kadar kalır (5 saniye sonra da ekranda)", later.clear && later.said === told.said, later.said);
    }

    await quiet();
    await form();
    await box("Deneme adı").fill("Sentetik tek ders 2");
    await box("Fen Bilimleri doğru sayısı").fill("12");
    await keepFull().scrollIntoViewIfNeeded();
    const shown = await inView();
    const direct = await once(save);
    const science = await notice();
    ok("D18b not görünürken de tek “Kaydet” yeter, bildirim o dersi yazar", shown && direct && (await overallNow()) === start && (await subjectNow("Fen Bilimleri")) === "12,00 · 1" && science.said === ADDED("Fen Bilimleri"), `görünür: ${shown} · kapandı: ${direct} · ${await overallNow()} · ${science.said}`);
    const noticeButtons = await noticeButton("Çevir");
    await page.evaluate(() => addEventListener("click", (e) => (window.pressedAt = e.timeStamp), { capture: true, once: true }));
    await act(page.getByRole("button", { name: "Çevir", exact: true }));
    const turned = await notice();
    ok("D23 bildirimdeki “Çevir” kaydı silmeden tam denemeye çevirir: genel netlere girer, branştan çıkar", /^Son net 12,00 .*Deneme sayısı 8$/.test(await overallNow()) && (await subjectNow("Fen Bilimleri")) === "yok" && turned.clear && turned.said === "Tam denemeye çevrildi Öteki dersler boş sayıldı; genel netlere ve ortalamalara girer. Geri al", `${await overallNow()} · ${await subjectNow("Fen Bilimleri")} · ${turned.said}`);
    noticeButtons.push(...(await noticeButton("Geri al")));
    ok(`D23c bildirimdeki “Çevir” ve “Geri al” ${vp.mobile ? "telefon dik ve yan tutulunca en az 44 px yüksekliğinde" : "32 px yüksekliğinde (değişmedi)"}`, sized(noticeButtons, 32), noticeButtons.join(" / "));
    // "Çevir"e çift dokunulunca ikinci basış, telefonda aynı yerde açılan yeni bildirimin "Geri al" düğmesine düşer. Basışın saati
    // olaya yazılır: sonuç makinenin hızına bağlı kalmaz.
    const pressAfter = async (ms) => {
      await back().evaluate((b, gap) => {
        const e = new MouseEvent("click", { bubbles: true, cancelable: true });
        Object.defineProperty(e, "timeStamp", { value: window.pressedAt + gap });
        b.dispatchEvent(e);
      }, ms);
      await page.waitForTimeout(400);
    };
    await pressAfter(490);
    ok("D23b çift dokunuşun ikinci basışı çevirmeyi geri almaz; bildirim ve “Geri al” durur", /Deneme sayısı 8$/.test(await overallNow()) && (await back().count()) === 1 && (await notice()).said === turned.said, `${await overallNow()} · “Geri al”: ${await back().count()}`);
    await pressAfter(510);
    ok("D23a “Geri al” kaydı branşa, genel netleri eski hâline döndürür", (await overallNow()) === start && (await subjectNow("Fen Bilimleri")) === "12,00 · 1", `${await overallNow()} · ${await subjectNow("Fen Bilimleri")}`);

    await quiet();
    await form();
    await box("Deneme adı").fill("Sentetik tek ders 3");
    await box(D).fill("18");
    await box("Deneme adı").scrollIntoViewIfNeeded();
    const entered = await once(() => box("Deneme adı").press("Enter"));
    ok("D18c Enter tuşu da tek basışta kaydeder", entered && (await overallNow()) === start && (await subjectNow("Temel Matematik")) === "18,00 · 4", `kapandı: ${entered} · ${await overallNow()} · ${await subjectNow("Temel Matematik")}`);

    // Gerçekten tam deneme: öteki dersler boş bırakılmış.
    await quiet();
    await form();
    await box("Deneme adı").fill("Sentetik boş bırakılan deneme");
    await box(D).fill("24");
    await act(keepFull());
    const chosen = await once(save);
    const plain = await notice();
    ok("D24 kutu işaretliyse tam deneme olarak kaydedilir, genel netlere girer; uyarı çıkmaz", chosen && /^Son net 24,00 .*Deneme sayısı 8$/.test(await overallNow()) && (await subjectNow("Temel Matematik")) === "18,00 · 4" && !plain.alert && plain.said === "Deneme eklendi Sentetik boş bırakılan deneme · 24,00 net. Öteki dersler boş sayıldı.", `${await overallNow()} · ${plain.said}`);
    await quiet();
    await form();
    await box(D).fill("5");
    ok("D24a form yeniden açılınca kutunun işareti kalmaz", (await hint()) === AS_BRANCH("Temel Matematik"), await hint());
    await page.keyboard.press("Escape");
    await closed();
    await details("Sentetik boş bırakılan deneme");
    const fullSheet = await text(dialog());
    const fullButtons = [...(await heights("Branş denemesine çevir", "Kaydı sil")), ...(await sideways("Branş denemesine çevir", "Kaydı sil"))];
    await act(dialog().getByRole("button", { name: "Branş denemesine çevir", exact: true }));
    await closed();
    const moved = await notice();
    ok("D25 tek dersi dolu tam denemenin ayrıntısı bunu söyler; silinmeden branşa çevrilir ve genel ortalamadan çıkar", /TYT tam deneme/.test(fullSheet) && fullSheet.includes("Yalnızca Temel Matematik dolu; tam deneme olduğu için genel netlere ve ortalamalara girer.") && (await overallNow()) === start && (await subjectNow("Temel Matematik")) === "24,00 · 5" && moved.clear && moved.said === "Branş denemesine çevrildi Genel netlere girmez; “Branş denemeleri” bölümünde görünür. Geri al", `${await overallNow()} · ${await subjectNow("Temel Matematik")} · ${moved.said}`);
    await quiet();
    await details("Sentetik boş bırakılan deneme");
    const branchButtons = await heights("Tam denemeye çevir", "Kaydı sil");
    await act(dialog().getByRole("button", { name: "Tam denemeye çevir", exact: true }));
    await closed();
    const backToFull = await overallNow();
    await undo();
    ok("D26 branş denemesi de ayrıntıdan tam denemeye çevrilir ve geri alınır", /^Son net 24,00 .*Deneme sayısı 8$/.test(backToFull) && (await overallNow()) === start && (await subjectNow("Temel Matematik")) === "24,00 · 5", `${backToFull} · ${await overallNow()}`);
    ok(`D26a ayrıntının düğmeleri ${vp.mobile ? "telefon dik ve yan tutulunca en az 44 px yüksekliğinde" : "36 px yüksekliğinde (değişmedi)"}`, sized([...fullButtons, ...branchButtons]), [...fullButtons, ...branchButtons].join(" / "));
    const stillSame = changed(before, await overall());
    ok("D27 dört tek dersli girişten ve çevirmelerden sonra öğrencinin, koçun ve velinin genel netleri hâlâ aynı", !stillSame.length, stillSame.join(" · "));
    await visit("/ogrenci/denemeler");

    // Çift dokunuş: ikinci basış, form kapanırken hâlâ ekranda olan düğmeye gelir.
    await quiet();
    await form();
    await box("Deneme adı").fill("Sentetik iki dersli tam deneme");
    await box("Türkçe doğru sayısı").fill("30");
    await box(D).fill("20");
    const reached = await dialog().getByRole("button", { name: "Kaydet", exact: true }).last().evaluate(async (b) => {
      b.click();
      await new Promise((r) => setTimeout(r, 0));
      const there = b.isConnected;
      b.click();
      return there;
    });
    await closed();
    ok("D18d hızlı çift dokunuş tek kayıt oluşturur", reached && /^Son net 50,00 .*Deneme sayısı 8$/.test(await overallNow()), `ikinci basış düğmeye ulaştı: ${reached} · ${await overallNow()}`);
    const usual = await notice();
    ok("D18e iki dersi dolu tam denemede uyarı bildirimi çıkmaz", !usual.alert && usual.said === "Deneme eklendi Sentetik iki dersli tam deneme · 50,00 net. Grafikler güncellendi.", usual.said);
    await quiet();
    await details("Sentetik iki dersli tam deneme");
    ok("D28 iki dersi dolu denemede çevirme düğmesi yok (öteki dersin sonucu kaybolurdu)", !(await dialog().getByRole("button", { name: /çevir$/ }).count()) && !/ dolu;/.test(await text(dialog())) && (await dialog().getByRole("button", { name: "Kaydı sil" }).count()) === 1);
    await act(dialog().getByRole("button", { name: "Kaydı sil" }));
    await act(page.getByRole("button", { name: "Sil", exact: true }));
    await closed();

    // Bildirim ekrandayken kayıt silinirse "Çevir" yanlış bilgi vermez.
    await quiet();
    await form();
    await box("Deneme adı").fill("Sentetik silinen deneme");
    await box("Fen Bilimleri doğru sayısı").fill("5");
    await once(save);
    await details("Sentetik silinen deneme");
    await act(dialog().getByRole("button", { name: "Kaydı sil" }));
    await act(page.getByRole("button", { name: "Sil", exact: true }));
    await closed();
    await act(page.getByRole("button", { name: "Çevir", exact: true }));
    const late = await notice();
    ok("D29 silinen kaydın bildirimindeki “Çevir” hiçbir şey eklemez ve nedenini yazar", late.said === "Deneme çevrilmedi Bu kayıt silinmiş." && (await overallNow()) === start && (await subjectNow("Fen Bilimleri")) === "12,00 · 1", `${late.said} · ${await overallNow()}`);
    if (vp.mobile) {
      // Aynı şey, denemeyi ekleyen ekrandan çıkılmışsa da geçerlidir. Masaüstünde bildirim o arada kapanır (7 saniye).
      await quiet();
      await form();
      await box("Deneme adı").fill("Sentetik sonradan silinen deneme");
      await box("Fen Bilimleri doğru sayısı").fill("6");
      await once(save);
      await visit("/ogrenci");
      await visit("/ogrenci/denemeler");
      await details("Sentetik sonradan silinen deneme");
      await act(dialog().getByRole("button", { name: "Kaydı sil" }));
      await act(page.getByRole("button", { name: "Sil", exact: true }));
      await closed();
      await act(page.getByRole("button", { name: "Çevir", exact: true }));
      const later = await notice();
      ok("D29a ekrandan çıkıp dönünce de bildirim silinen kaydı bilir", later.said === "Deneme çevrilmedi Bu kayıt silinmiş." && (await overallNow()) === start, `${later.said} · ${await overallNow()}`);
    }
    await quiet(); // telefonda bildirim, birazdan açılacak onay penceresinin kutusunu örter

    // Koç, izin verilince branş denemesi girebilir; tarih kuralı aynıdır.
    await visit("/veli/onaylar");
    await act(page.getByRole("region", { name: /^Bekleyen/ }).getByRole("button", { name: /^Onayla/ }).first());
    await opened();
    await act(dialog().getByRole("checkbox"));
    await act(dialog().getByRole("button", { name: "Onaylıyorum" }));
    await closed();
    await visit("/koc/ogrenciler/elif");
    await act(page.getByRole("tab", { name: "Denemeler" }));
    const coachStart = await overallNow();
    await act(page.getByRole("button", { name: "Deneme gir" }));
    await opened();
    await box("Deneme adı").fill("Sentetik koç girişli tek ders");
    await box(D).fill("22");
    const coachHint = await hint();
    const byCoach = await once(save);
    const advice = await notice();
    ok("D18f koçun tek dersli girişi de tek basışta branş denemesi olur; bildirim aynı “Çevir” düğmesini gösterir", byCoach && coachHint === AS_BRANCH("Temel Matematik") && advice.clear && advice.alert && advice.said === ADDED("Temel Matematik") && (await overallNow()) === coachStart && (await subjectNow("Temel Matematik")) === "22,00 · 6", `kapandı: ${byCoach} · görünür: ${advice.clear} · ${advice.said} · ${await overallNow()} · ${await subjectNow("Temel Matematik")}`);
    await quiet();
    await details("Sentetik koç girişli tek ders");
    const own = await text(dialog());
    const coachDeletes = await dialog().getByRole("button", { name: "Kaydı sil" }).count();
    await act(dialog().getByRole("button", { name: "Tam denemeye çevir", exact: true }));
    await closed();
    const coachFull = await overallNow();
    await undo();
    ok("D30 koç kendi girdiği kaydı ayrıntıdan çevirir ve geri alır; silemez", /Koç girdi/.test(own) && coachDeletes === 0 && /^Son net 22,00 /.test(coachFull) && (await overallNow()) === coachStart && (await subjectNow("Temel Matematik")) === "22,00 · 6", `${coachFull} · ${await overallNow()} · silme düğmesi: ${coachDeletes}`);
    await quiet();
    await details("Sentetik Matematik Denemesi 2");
    ok("D31 koç, deneme girme izni varken de öğrencinin girdiği kaydı çeviremez", !(await dialog().getByRole("button", { name: /çevir$/ }).count()) && /Öğrenci girdi/.test(await text(dialog())));
    await page.keyboard.press("Escape");
    await closed();
    await quiet();
    await act(page.getByRole("button", { name: "Deneme gir" }));
    await opened();
    await pick("Branş denemesi");
    await pick("Türkçe");
    await box("Deneme adı").fill("Sentetik Türkçe Denemesi 1");
    await box("Türkçe doğru sayısı").fill("36");
    await dialog().getByLabel(/^Tarih/).fill("2026-01-05");
    await save();
    ok("D19 koç, koçluktan önceki güne branş denemesi giremez", /daha önceki denemeleri öğrenci girer/.test(await text(dialog())));
    await dialog().getByLabel(/^Tarih/).fill("2026-12-07");
    await save();
    await closed();
    await visit("/ogrenci/denemeler");
    const both = await text(section());
    ok("D20 koçun girdiği branş öğrencide kendi dersinde ve kaynağıyla görünür", /Türkçe Son net 36,00 \/ 40 .*koç girdi.*Temel Matematik Son net 22,00/.test(both), both);

    // Yalnızca branşı olan sınav türü
    await quiet();
    await act(page.getByRole("tab", { name: /^AYT/ }));
    const rows = () => page.locator("main").getByRole(vp.mobile ? "listitem" : "row").filter({ hasText: /AYT Deneme \d/ }).filter({ visible: true });
    for (let n = await rows().count(); n > 0; n--) {
      await act(rows().first().getByRole("button").first());
      await opened();
      await act(dialog().getByRole("button", { name: "Kaydı sil" }));
      await act(page.getByRole("button", { name: "Sil", exact: true }));
      await closed();
      await quiet();
    }
    await form();
    await pick("Branş denemesi");
    await pick("Fizik");
    await box("Deneme adı").fill("Sentetik Fizik Denemesi 1");
    await box("Fizik doğru sayısı").fill("10");
    await box("Fizik yanlış sayısı").fill("4");
    await save();
    await closed();
    const empty = await main();
    ok("D21 tam denemesi olmayan sınavda boş durum “tam” der, branş yine görünür", /Henüz tam AYT denemen yok/.test(empty) && /Fizik Son net 9,00 \/ 14/.test(await text(section())), empty.slice(0, 300));
    await visit("/ogrenci");
    ok("D22 hedef kartı da tam deneme bekler", /henüz tam AYT denemen yok/.test(await main()), cut(await main(), /AYT · hedef.{0,60}/));

    if (vp.mobile) {
      // Bildirim ekrandayken koçun izni kapanırsa "Çevir" çevirmez, çevirdiğini de söylemez.
      await quiet();
      await visit("/koc/ogrenciler/elif");
      await act(page.getByRole("tab", { name: "Denemeler" }));
      await act(page.getByRole("button", { name: "Deneme gir" }));
      await opened();
      await box("Deneme adı").fill("Sentetik izni kapanan deneme");
      await box(D).fill("23");
      await once(save);
      await visit("/ogrenci/gizlilik");
      await act(page.getByRole("switch", { name: "Koçun deneme girmesi" }));
      await opened();
      await act(dialog().getByRole("button", { name: "Kapat", exact: true }).last());
      await closed();
      await act(page.getByRole("button", { name: "Çevir", exact: true }));
      const denied = await notice();
      await visit("/ogrenci/denemeler");
      ok("D32 izin kapandıktan sonra basılan “Çevir” kaydı değiştirmez ve nedenini yazar", denied.said === "Deneme çevrilmedi Bu kaydı değiştirme iznin yok." && (await overallNow()) === start && /^23,00 /.test(await subjectNow("Temel Matematik")), `${denied.said} · ${await overallNow()} · ${await subjectNow("Temel Matematik")}`);
    }
  });

  // ---------------------------------------------------------------- G) Başka bir gün
  // Örnek veride bugün 8 Aralık'tır. Bu bölüm sabit günü yalnızca kendi tarayıcısına inen dosyada değiştirir;
  // uygulamanın geri kalanı olduğu gibi çalışır.
  const SCRIPTS = /\/_next\/static\/chunks\/.*\.js/;
  /** Uygulamayı verilen günde açar. Giriş ekranı tarih yazmaz: sunucunun hazırladığı sayfayla çelişki doğmaz. */
  const startOn = async (date) => {
    let found = 0;
    await page.unroute(SCRIPTS);
    await page.route(SCRIPTS, async (route) => {
      // Sunucu boşta duran bağlantıyı tam o anda kapatabilir (ECONNRESET); istek yalnızca bu durumda yinelenir.
      const res = await route.fetch({ maxRetries: 3 });
      const body = (await res.text()).replace(/new Date\("2026-12-08T14:30:00\+03:00"\),([\w$]+)="2026-12-08"/, (_, name) => {
        found++;
        return `new Date("${date}T14:30:00+03:00"),${name}="${date}",testDay=globalThis.__testDay=(d)=>{${name}=d}`;
      });
      await route.fulfill({ status: res.status(), contentType: "application/javascript; charset=utf-8", body });
    });
    await go("/giris");
    if (found !== 1) throw new Error(`sabit gün ${found} dosyada bulundu`);
  };
  await step("G yeni haftanın pazartesisi", async () => {
    await startOn("2026-12-14");
    // Koç yeni haftanın görevlerini atar; hiçbirinin günü henüz geçmemiştir.
    await visit("/koc/ogrenciler/elif?sekme=plan");
    await coachWeek(/^Bu hafta$/);
    await act(page.getByRole("button", { name: "Şablondan uygula" }));
    await opened();
    await act(dialog().getByRole("button", { name: "Uygula", exact: true }).first());
    await closed();
    await act(page.getByRole("button", { name: "Öğrenciye ata" }));
    await opened();
    await act(dialog().getByRole("button", { name: "Ata", exact: true }));
    await closed();
    const seen = await everywhere();
    ok("G1 günü gelen görev yokken bütün ekranlar “—” yazar", !same(seen, "—").length, same(seen, "—").join(" · "));
    await visit("/koc");
    const rates = (await page.getByRole("list", { name: "Öğrenci listesi" }).getByRole("listitem").allInnerTexts()).map((t) => cut(t.replace(/\s+/g, " "), /Bu hafta (%\d+|—|Kapalı)/));
    const known = rates.map((r) => r.match(/%(\d+)/)).filter(Boolean).map((m) => Number(m[1]));
    const sum = known.reduce((a, b) => a + b, 0);
    const none = rates.filter((r) => r.endsWith("—")).length;
    const shown = Number((cut(await main(), /ort\. tamamlama (%\d+|—)/).match(/%(\d+)/) || [])[1]);
    ok("G2 koçun ortalamasına günü gelen görevi olmayan öğrenci girmez", none > 0 && Math.abs(shown - sum / known.length) <= 1 && Math.abs(shown - sum / (known.length + none)) > 1, `ekranda %${shown}; ${known.length} öğrencinin ortalaması ${(sum / known.length).toFixed(1)}, ${none} boş`);

    await visit("/ogrenci/plan");
    await act(page.getByRole("button", { name: "Önceki hafta", exact: true }));
    await page.waitForTimeout(250);
    const past = await main();
    ok("G3 geçen hafta tamamlama yüzdesini yazar, görev eklenmez", /6\/30 görev/.test(past) && /Tamamlama %22/.test(past) && !/Bugüne kadar/.test(past) && (await page.getByRole("button", { name: /görev ekle$/i }).count()) === 0, cut(past, /\d+\/\d+ görev.{0,80}/));
    const mine = () => page.locator("main").getByRole("button", { name: /^(?!.*işaretle).*Hücre bölünmeleri/ }).first();
    await act(mine());
    await opened();
    const buttons = (await dialog().getByRole("button", { name: "Düzenle" }).count()) + (await dialog().getByRole("button", { name: "Görevi sil" }).count());
    ok("G4 geçen haftadaki kendi görevinde “Düzenle” ve “Görevi sil” yok, nedeni yazar", buttons === 0 && /Kendi görevlerini yalnızca içinde bulunduğun haftada ekleyebilir, düzenleyebilir ve silebilirsin\./.test(await text(dialog())), `${buttons} düğme`);
    await dialog().getByRole("textbox", { name: /not/i }).fill("Sonradan yazılan not");
    await act(dialog().getByRole("button", { name: "Kaydet", exact: true }));
    await closed();
    await act(mine());
    await opened();
    ok("G5 geçen haftadaki görevin notu yine yazılır", (await dialog().getByRole("textbox", { name: /not/i }).inputValue()) === "Sonradan yazılan not");
  });
  await step("G günü geçmiş taslak", async () => {
    await startOn("2026-12-08");
    const plan = "/koc/ogrenciler/elif?sekme=plan";
    const drafts = async () => Number(((await main()).match(/(\d+) taslak görev/) || [])[1] || 0);
    await visit(plan);
    await coachWeek(/^Bu hafta$/);
    await act(page.getByRole("button", { name: "Şablondan uygula" }));
    await opened();
    await act(dialog().getByRole("button", { name: "Uygula", exact: true }).first());
    await closed();
    const all = await drafts();
    // İki gün geçer; taslaklar beklemektedir.
    await page.evaluate(() => window.__testDay("2026-12-10"));
    await visit("/koc");
    await visit(plan);
    await coachWeek(/^Bu hafta$/);
    const late = Number(((await main()).match(/(\d+) taslağın günü geçmiş; gününü değiştirene kadar atanmaz\./) || [])[1] || 0);
    ok("G6 plan, günü geçen taslakları ve nedenini yazar", late > 0 && late < all && (await drafts()) === all, `${all} taslak, ${late} günü geçmiş`);
    await act(page.getByRole("button", { name: "Öğrenciye ata" }));
    await opened();
    const ask = await text(dialog());
    await act(dialog().getByRole("button", { name: "Ata", exact: true }));
    await closed();
    const said = await toastText("Plan atandı");
    ok("G7 pencere günü geçen taslakları ayrı sayar, yalnızca ötekiler atanır", ask.includes(`${all - late} görevi ata`) && ask.includes(`Günü geçmiş ${late} taslak atanmaz.`) && said.includes(`haftasına ${all - late} görev eklendi.`) && (await drafts()) === late && (await page.getByRole("button", { name: "Öğrenciye ata" }).isDisabled()), `${ask} · ${said} · kalan ${await drafts()}`);
  });
  await page.unroute(SCRIPTS);

  ok("Z tarayıcı hatası yok", !errors.length, errors.slice(0, 4).join(" · "));
  await browser.close();
}

(async () => {
  for (const vp of VIEWPORTS) await scenario(vp);
  const failed = results.filter((r) => !r.pass);
  console.log(`motor: ${engineName} · ${results.length - failed.length}/${results.length} geçti`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ engine: engineName, base: B, results }, null, 1));
  console.log(failed.length ? "SONUÇ: BAŞARISIZ" : "SONUÇ: GEÇTİ");
  process.exit(failed.length ? 1 : 0);
})();
