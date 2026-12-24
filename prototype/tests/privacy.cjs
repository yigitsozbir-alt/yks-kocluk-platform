// Denetim düzeltmeleri (5.3, 5.6, 6.10) — gizlilik ve veri akışlarının davranış testi.
//   A) Giriş ekranı: aydınlatma metni bağlantısı formun altında, koşulsuz; pencere açılır, yazılan e-posta kaybolmaz.
//   B) Altbilgi: herkese açık her sayfada "Aydınlatma metni" bağlantısı; /aydinlatma tek h1 ile açılır.
//   C) Hesap ayarları (öğrenci, koç, kurum yöneticisi, veli): "Gizlilik ve veri" kartı ve role uygun özet.
//   D) Veri indirme: dört rolde pencere açılır; dosya indirilmez.
//   E) Hesap silme (öğrenci, koç, veli): silinecekler / saklanacaklar listesi, süre sözü yok, hatalı onayda odak,
//      talep → "bekliyor" → iptal; açık karar rozeti öğrenci ve velide görünmez.
//   F) Kurumun tek sahibi hesabını silemez: önce sahiplik devri (FR-ORG-02).
//   G) Kişisel silme talebi kurumun denetim kaydına yazılmaz.
//   H) Kurum → Saklama ve silme: liste, süre ayarı, tekil / erken / toplu silme, denetim kaydı, odak.
//   I) Davet ekranları: davet eden parola belirlemez (6.10).
// Kullanım: BASE_URL=http://localhost:3100 node tests/privacy.cjs [çıktı.json]   (STATIK=1: statik çıktı, adresler sonda / ile)
const fs = require("fs");
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];

const VIEWPORTS = [
  { name: "390 mobil", width: 390, height: 844, mobile: true },
  { name: "1440 masaüstü", width: 1440, height: 900, mobile: false },
];
const NOTICE_TITLE = "Aydınlatma metni (özet, örnek)";
const PUBLIC_ROUTES = ["/", "/fiyatlandirma", "/aydinlatma", "/kullanim-kosullari", "/giris", "/kayit", "/kayit/ogrenci", "/kayit/koc", "/kayit/kurum", "/kayit/veli", "/dogrulama?sonraki=/baslangic", "/iki-asamali?rol=koc", "/davet", "/baslangic", "/tasarim", "/olmayan-sayfa"];
// [hesap sayfası, bağlam, işlemlerin durduğu sayfa, role özgü özet cümlesi, bu rolde görünmemesi gereken cümle]
const ACCOUNTS = [
  ["/ogrenci/hesap", "student", "/ogrenci/gizlilik", "doğum ayı/yılını", "kurum hesabında kurum adını"],
  ["/koc/hesap", "coach", "/koc/hesap", "kurum hesabında kurum adını", "18 yaşından küçüksen"],
  ["/kurum/hesap", "org", "/kurum/hesap", "kurum hesabında kurum adını", "18 yaşından küçüksen"],
  ["/veli/hesap", "guardian", "/veli/hesap", "kurum hesabında kurum adını", "18 yaşından küçüksen"],
];
const LABEL = { student: "öğrenci", coach: "koç", org: "kurum yöneticisi", guardian: "veli" };

const canon = (r) => {
  if (!STATIK) return r;
  const [rest, hash] = r.split("#");
  const [p, q] = rest.split("?");
  return (p.endsWith("/") ? p : p + "/") + (q ? "?" + q : "") + (hash ? "#" + hash : "");
};
const results = [];

async function scenario(vp) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: "light", acceptDownloads: true }));
  const page = await ctx.newPage();
  const errors = [];
  const downloads = [];
  const nonGet = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && errors.push(m.text().slice(0, 160)));
  page.on("download", (d) => downloads.push(d.suggestedFilename()));
  ctx.on("request", (r) => r.method() !== "GET" && nonGet.push(`${r.method()} ${r.url()}`));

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
    }
  };
  const act = (loc) => (vp.mobile ? loc.tap() : loc.click());
  const go = (r) => page.goto(B + canon(r), { waitUntil: "networkidle" });
  const dialog = () => page.getByRole("dialog");
  const openDialog = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    await act(loc);
    await dialog().waitFor({ state: "visible", timeout: 6000 });
    await page.waitForTimeout(250); // açılış animasyonu
    return dialog();
  };
  const closed = () => dialog().waitFor({ state: "hidden", timeout: 6000 });
  const active = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      return { text: (a?.getAttribute("aria-label") || a?.textContent || "").trim().slice(0, 60), invalid: a?.getAttribute("aria-invalid") === "true", tag: a?.tagName || "" };
    });
  const visibleRows = () => page.locator("[data-retention-row]:visible");
  const rowStatuses = () => visibleRows().evaluateAll((els) => els.map((e) => e.getAttribute("data-retention-status")));
  const count = (list, v) => list.filter((x) => x === v).length;

  // ---------------------------------------------------------------- A) Giriş ekranı
  await step("A giriş ekranı", async () => {
    await go("/giris");
    const btn = page.locator("[data-notice-open]").first();
    ok("A1 giriş: aydınlatma bağlantısı ilk açılışta görünür (koşulsuz)", await btn.isVisible());
    const box = await btn.boundingBox();
    const submit = await page.getByRole("button", { name: "Giriş yap" }).last().boundingBox();
    ok("A2 giriş: bağlantı gönder düğmesinin altında", !!box && !!submit && box.y > submit.y, JSON.stringify({ baglanti: box?.y, dugme: submit?.y }));
    ok("A3 giriş: dokunma hedefi en az 44 px", !!box && box.height >= 44, `yükseklik ${box?.height}`);
    await page.getByRole("textbox", { name: "E-posta" }).fill("ornek.kisi@example.com");
    const urlBefore = page.url();
    const dlg = await openDialog(btn);
    const text = await dlg.innerText();
    ok("A4 giriş: pencere başlığı ve iki bölüm", text.includes(NOTICE_TITLE) && text.includes("Öğrenciler için") && text.includes("Koçlar, kurumlar ve veliler için"), text.slice(0, 120));
    ok("A5 giriş: pencere sayfadan ayrılmadan açılır", page.url() === urlBefore, page.url());
    await page.keyboard.press("Escape");
    await closed();
    ok("A6 giriş: yazılan e-posta kaybolmaz", (await page.getByRole("textbox", { name: "E-posta" }).inputValue()) === "ornek.kisi@example.com");
    ok("A7 giriş: pencere kapanınca odak bağlantıya döner", (await page.evaluate(() => document.activeElement?.hasAttribute("data-notice-open"))) === true, JSON.stringify(await active()));
    // Hata durumunda da bağlantı yerinde kalmalı. Bağlantı hiçbir koşula bağlı olmamalı: koşula bağlı bir bağlantı bazı durumlarda (ör. hatalı girişten sonra) görünmez olur ve kişi aydınlatma metnine ulaşamaz.
    await page.locator('input[autocomplete$="password"]').first().fill("yanlisparola");
    await act(page.getByRole("button", { name: "Giriş yap" }).last());
    await page.waitForTimeout(900);
    ok("A8 giriş: hatalı parola durumunda bağlantı hâlâ görünür", await page.locator("[data-notice-open]").first().isVisible());
  });

  // ---------------------------------------------------------------- B) Altbilgi ve /aydinlatma
  await step("B altbilgi", async () => {
    const missing = [];
    for (const r of PUBLIC_ROUTES) {
      await go(r);
      const links = page.locator("footer a[data-notice-link]");
      const n = await links.count();
      const href = n ? await links.first().getAttribute("href") : "";
      if (n !== 1 || !/\/aydinlatma\/?$/.test(href || "")) missing.push(`${r} (${n}, ${href})`);
    }
    ok(`B1 altbilgi: ${PUBLIC_ROUTES.length} herkese açık sayfanın hepsinde aydınlatma bağlantısı`, missing.length === 0, missing.join(" | "));
    await go("/giris");
    const link = page.locator("footer a[data-notice-link]");
    await link.scrollIntoViewIfNeeded();
    await act(link);
    await page.waitForURL(/\/aydinlatma\/?$/, { timeout: 8000 });
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    const h1 = await page.locator("h1").allInnerTexts();
    ok("B2 /aydinlatma: tek h1 ve doğru başlık", h1.length === 1 && h1[0].trim() === NOTICE_TITLE, JSON.stringify(h1));
    const main = await page.locator("main").innerText();
    ok("B3 /aydinlatma: iki bölüm ve önizleme uyarısı", main.includes("Öğrenciler için") && main.includes("Koçlar, kurumlar ve veliler için") && main.includes("hukuk incelemesinden sonra"), main.slice(0, 160));
    const res = await go("/aydinlatma");
    ok("B4 /aydinlatma: doğrudan açılır (200)", !!res && res.status() === 200, String(res && res.status()));
  });

  // ---------------------------------------------------------------- C) Hesap ayarları: dört rol
  for (const [route, ctxName, actionsRoute, must, mustNot] of ACCOUNTS) {
    const who = LABEL[ctxName];
    await step(`C ${who}`, async () => {
      await go(route);
      const list = page.locator(`[data-rights-list="${ctxName}"]`);
      ok(`C1 ${who}: hesap sayfasında "Gizlilik ve veri" satırları var`, (await list.count()) === 1);
      const dlg = await openDialog(list.locator("[data-notice-open]"));
      const text = await dlg.innerText();
      ok(`C2 ${who}: aydınlatma özeti role uygun`, text.includes(NOTICE_TITLE) && text.includes(must) && !text.includes(mustNot), text.slice(0, 200));
      await page.keyboard.press("Escape");
      await closed();
      if (ctxName === "student") {
        const link = list.locator("a[data-rights-link]");
        const href = await link.getAttribute("href");
        ok("C3 öğrenci: hesap sayfası gizlilik sayfasına bağlanır", /\/ogrenci\/gizlilik\/?#veri$/.test(href || ""), href);
        ok("C4 öğrenci: silme düğmesi tek yerde (hesap sayfasında yok)", (await list.locator("[data-rights-delete]").count()) === 0);
        await link.scrollIntoViewIfNeeded();
        await act(link);
        await page.waitForURL(/\/ogrenci\/gizlilik/, { timeout: 8000 });
        await page.locator('[data-rights-list="student"] [data-rights-delete]').waitFor({ timeout: 8000 });
        ok("C5 öğrenci: gizlilik sayfasında veri indirme ve hesap silme var", (await page.locator('[data-rights-list="student"] [data-rights-export]').count()) === 1);
      } else {
        ok(`C3 ${who}: veri indirme ve hesap silme aynı kartta`, (await list.locator("[data-rights-export]").count()) === 1 && (await list.locator("[data-rights-delete=open]").count()) === 1);
      }
    });

    // -------------------------------------------------------------- D) Veri indirme
    await step(`D ${who}`, async () => {
      await go(actionsRoute);
      const dlg = await openDialog(page.locator("[data-rights-export]"));
      const text = await dlg.innerText();
      ok(`D1 ${who}: veri indirme penceresi dosyada ne olduğunu söyler`, text.includes("Dosyada olanlar:") && text.includes("Prototipte bu adım atlanır"), text.slice(0, 160));
      await act(dlg.getByRole("button", { name: "Hazırla" }));
      await closed();
      ok(`D2 ${who}: istek alındı bildirimi`, await page.getByText("Dışa aktarma isteği alındı (prototip)").first().isVisible());
    });

    // -------------------------------------------------------------- E / F) Hesap silme
    if (ctxName === "org") {
      await step("F kurum sahibi", async () => {
        await go(actionsRoute);
        const dlg = await openDialog(page.locator("[data-rights-delete=open]"));
        const text = await dlg.innerText();
        ok("F1 kurum sahibi: silme engellenir, sahiplik devri istenir", text.includes("Önce sahipliği devredin") && (await dlg.locator("[data-rights-blocked]").count()) === 1, text.slice(0, 120));
        const hrefs = await dlg.locator("a").evaluateAll((els) => els.map((a) => a.getAttribute("href")));
        ok("F2 kurum sahibi: üyeler ve kurum ayarları bağlantıları", hrefs.some((h) => /\/kurum\/uyeler\/?$/.test(h)) && hrefs.some((h) => /\/kurum\/ayarlar\/?$/.test(h)), hrefs.join(", "));
        ok("F3 kurum sahibi: onay düğmesi ve yazı alanı yok", (await dlg.locator("[data-rights-confirm]").count()) === 0 && (await dlg.getByRole("textbox").count()) === 0);
        ok("F4 kurum sahibi: devirden sonrası için listeler gösterilir", (await dlg.locator("[data-rights-deleted] li").count()) >= 2 && (await dlg.locator("[data-rights-retained] li").count()) >= 2);
        await page.keyboard.press("Escape");
        await closed();
        ok("F5 kurum sahibi: talep oluşmaz", (await page.locator("[data-rights-pending]").count()) === 0);
      });
      continue;
    }
    await step(`E ${who}`, async () => {
      await go(actionsRoute);
      const trigger = page.locator("[data-rights-delete]");
      const dlg = await openDialog(trigger);
      const text = await dlg.innerText();
      const deleted = await dlg.locator("[data-rights-deleted] li").count();
      const retained = await dlg.locator("[data-rights-retained] li").count();
      ok(`E1 ${who}: silinecekler ve saklanacaklar listesi`, deleted >= 2 && retained >= 4, `silinecek ${deleted}, saklanacak ${retained}`);
      // Tasarım belgelerindeki sonuçların listede karşılığı olmalı.
      const delText = (await dlg.locator("[data-rights-deleted]").innerText()).toLowerCase();
      const retText = (await dlg.locator("[data-rights-retained]").innerText()).toLowerCase();
      ok(`E1b ${who}: silineceklerde abonelik iptali yazılı`, delText.includes("abonelik") || delText.includes("aboneliğin"), delText.slice(0, 160));
      ok(`E1c ${who}: saklananlarda onay kayıtları, faturalar, işlem kayıtları ve yedekler`, retText.includes("onay kayıt") && retText.includes("fatura") && retText.includes("takma") && retText.includes("yedek"), retText.slice(0, 200));
      if (ctxName === "coach") ok("E1d koç: kendi şablonları silinir, kurum notları kurumda kalır", delText.includes("şablon") && retText.includes("kurumda kalır"), delText.slice(0, 200));
      ok(`E2 ${who}: süre söz olarak yazılmaz ("henüz belirlenmedi", gün sayısı yok)`, text.includes("henüz belirlenmedi") && !/\d+\s*(gün|hafta|ay|yıl)/.test(text), (text.match(/\d+\s*(gün|hafta|ay|yıl)/) || [""])[0]);
      ok(`E2b ${who}: liste taslak olarak sunulur (hukuk incelemesi notu)`, /taslak/i.test(text) && text.includes("hukuk incelemesinden sonra"), text.slice(0, 200));
      const badges = await dlg.locator("[data-open-decision]").count();
      if (ctxName === "coach") ok("E3 koç: açık karar rozeti görünür", badges >= 1, String(badges));
      else ok(`E3 ${who}: açık karar rozeti görünmez`, badges === 0, String(badges));
      // Onaysız deneme: hata + ilk hatalı alana odak, talep başlamaz.
      await act(dlg.locator("[data-rights-confirm]"));
      await page.waitForTimeout(350);
      const a1 = await active();
      ok(`E4 ${who}: onaysız denemede hata gösterilir ve odak hatalı alana gider`, (await dlg.isVisible()) && a1.invalid && (await dlg.getByText(/Onaylamak için SİL yaz/).count()) >= 1, JSON.stringify(a1));
      await dlg.getByRole("textbox").fill("sil");
      await act(dlg.getByRole("checkbox"));
      await act(dlg.locator("[data-rights-confirm]"));
      await closed();
      const pending = page.locator("[data-rights-pending]");
      await pending.waitFor({ state: "visible", timeout: 6000 });
      const ptext = await pending.innerText();
      ok(`E5 ${who}: talep "bekliyor" durumuna geçer, tarih ve iptal hakkı yazılır`, ptext.includes("Talep tarihi") && ptext.includes("iptal") && ptext.includes("henüz belirlenmedi"), ptext);
      ok(`E6 ${who}: düğme "Talebi iptal et" olur ve odak ondadır`, (await trigger.innerText()).trim() === "Talebi iptal et" && (await active()).text === "Talebi iptal et", JSON.stringify(await active()));
      await act(trigger);
      await pending.waitFor({ state: "hidden", timeout: 6000 });
      ok(`E7 ${who}: iptal edilince talep kalkar, düğme eski hâline döner`, (await trigger.innerText()).trim() === "Hesabımı sil" && (await page.getByText("Silme talebi iptal edildi").first().isVisible()));
    });
  }

  // ---------------------------------------------------------------- G) Kişisel talep kurumun denetim kaydına yazılmaz
  if (!vp.mobile) {
    await step("G denetim kaydı", async () => {
      await go("/koc/hesap");
      const dlg = await openDialog(page.locator("[data-rights-delete]"));
      await dlg.getByRole("textbox").fill("SİL");
      await act(dlg.getByRole("checkbox"));
      await act(dlg.locator("[data-rights-confirm]"));
      await closed();
      await page.locator("[data-rights-pending]").waitFor({ timeout: 6000 });
      // İstemci içi geçiş (durum bellekte kalsın): bağlam seçici → Kurum yöneticisi → Denetim kaydı.
      await act(page.getByRole("button", { name: /Bağlamı değiştir/ }).first());
      await act(page.getByRole("menuitemradio", { name: /Kurum yöneticisi/ }).first());
      await page.waitForURL(/\/kurum\/?$/, { timeout: 8000 });
      await act(page.getByRole("link", { name: "Denetim kaydı" }).first());
      await page.waitForURL(/\/kurum\/denetim/, { timeout: 8000 });
      await page.getByRole("heading", { level: 1, name: "Denetim kaydı" }).waitFor();
      const main = await page.locator("main").innerText();
      ok("G1 koçun silme talebi kurumun denetim kaydında görünmez", !/Hesap silme|silme talebi/i.test(main), (main.match(/.{0,40}(Hesap silme|silme talebi).{0,40}/i) || [""])[0]);
      // Karşı denetim: geçiş gerçekten istemci içinde miydi? Koç hesabına dönünce talep hâlâ bekliyor olmalı;
      // yoksa G1 yalnızca sayfa yenilendiği için geçmiş olurdu.
      await act(page.getByRole("button", { name: /Bağlamı değiştir/ }).first());
      await act(page.getByRole("menuitemradio", { name: /^Koç/ }).first());
      await page.waitForURL(/\/koc\/?$/, { timeout: 8000 });
      await act(page.getByRole("link", { name: "Hesap ve güvenlik" }).first());
      await page.waitForURL(/\/koc\/hesap/, { timeout: 8000 });
      const still = await page.locator("[data-rights-pending]").isVisible().catch(() => false);
      ok("G2 karşı denetim: koç hesabına dönünce talep hâlâ bekliyor (durum korunmuş)", still);
    });
  }

  // ---------------------------------------------------------------- H) Saklama ve silme
  await step("H saklama", async () => {
    await go("/kurum/saklama");
    const h1 = await page.locator("h1").allInnerTexts();
    ok("H1 saklama: sayfa açılır, tek h1", h1.length === 1 && h1[0].trim() === "Saklama ve silme", JSON.stringify(h1));
    let st = await rowStatuses();
    ok("H2 saklama: 5 kayıt; 2 süresi dolmuş, 1 yakında, 2 sonra", st.length === 5 && count(st, "expired") === 2 && count(st, "soon") === 1 && count(st, "later") === 2, st.join(","));
    const main = await page.locator("main").innerText();
    ok("H3 saklama: süreler öneri olarak sunulur, açık karar rozetleri görünür", main.includes("öneridir") && (await page.locator("main [data-open-decision]").count()) >= 4);
    ok("H4 saklama: not içeriği gösterilmez (yalnızca sayı)", main.includes("Notların içeriği burada gösterilmez"));

    // Süre ayarı: 180 gün → süresi dolan kalmaz; 90 güne dönünce yine 2.
    const select = page.getByLabel("İlişki bittikten sonra");
    await act(select);
    await act(page.getByRole("option", { name: "180 gün" }));
    await page.waitForTimeout(300);
    st = await rowStatuses();
    ok("H5 saklama: süre 180 güne çıkınca süresi dolan kayıt kalmaz, toplu silme düğmesi gizlenir", count(st, "expired") === 0 && (await page.locator("[data-retention-bulk]").count()) === 0, st.join(","));
    await act(select);
    await act(page.getByRole("option", { name: "90 gün" }));
    await page.waitForTimeout(300);
    st = await rowStatuses();
    ok("H6 saklama: 90 güne dönünce yine 2 kayıt süresi dolmuş", count(st, "expired") === 2, st.join(","));

    // Tekil silme: vazgeç → değişiklik yok.
    let dlg = await openDialog(page.locator('[data-retention-delete="ret-1"]:visible'));
    let text = await dlg.innerText();
    ok("H7 saklama: tekil silme penceresi kimi ve kaç notu sileceğini söyler", text.includes("Arda Yıldırım") && text.includes("14 koç notu") && !text.includes("henüz dolmadı"), text.slice(0, 160));
    await act(dlg.getByRole("button", { name: "Vazgeç" }));
    await closed();
    ok("H8 saklama: vazgeçince hiçbir kayıt silinmez", (await visibleRows().count()) === 5);

    // Erken silme: süresi dolmamış kayıt için uyarı.
    dlg = await openDialog(page.locator('[data-retention-delete="ret-4"]:visible'));
    text = await dlg.innerText();
    ok("H9 saklama: süresi dolmamış kayıtta erken silme uyarısı", text.includes("Saklama süresi henüz dolmadı") && text.includes("Defne Şahin"), text.slice(0, 200));
    await act(dlg.locator("[data-retention-confirm]"));
    await closed();
    await page.waitForTimeout(300);
    ok("H10 saklama: onaylanınca kayıt listeden kalkar ve bildirim çıkar", (await visibleRows().count()) === 4 && (await page.locator('[data-retention-row="ret-4"]').count()) === 0 && (await page.getByText("11 koç notu silindi (prototip)").first().isVisible()));
    const a = await active();
    ok("H11 saklama: satır gidince odak liste başlığına geçer (sayfa başına düşmez)", a.text === "Biten ilişkilerden kalan koç notları", JSON.stringify(a));

    // Toplu silme: süresi dolan iki kayıt.
    dlg = await openDialog(page.locator("[data-retention-bulk]"));
    text = await dlg.innerText();
    ok("H12 saklama: toplu silme penceresi iki kaydı ve toplamı listeler", text.includes("Arda Yıldırım") && text.includes("Beste Korkmaz") && text.includes("23 koç notu"), text.slice(0, 200));
    await act(dlg.locator("[data-retention-confirm]"));
    await closed();
    await page.waitForTimeout(300);
    st = await rowStatuses();
    ok("H13 saklama: toplu silmeden sonra 2 kayıt kalır, süresi dolan yok", st.length === 2 && count(st, "expired") === 0 && (await page.locator("[data-retention-bulk]").count()) === 0, st.join(","));

    // Denetim kaydı: istemci içi geçişle (durum bellekte).
    if (vp.mobile) {
      await act(page.getByRole("link", { name: /Daha fazla/ }).last());
      await page.waitForURL(/\/kurum\/daha-fazla/, { timeout: 8000 });
      const hrefs = await page.locator("main a").evaluateAll((els) => els.map((x) => x.getAttribute("href")));
      ok("H14 kurum menüsü: Saklama ve silme ile Hesabım bağlantıları var", hrefs.some((h) => /\/kurum\/saklama\/?$/.test(h)) && hrefs.some((h) => /\/kurum\/hesap\/?$/.test(h)), hrefs.join(", "));
      await act(page.locator('main a[href*="/kurum/denetim"]').first());
    } else {
      const hrefs = await page.locator("nav a, aside a").evaluateAll((els) => els.map((x) => x.getAttribute("href")));
      ok("H14 kurum menüsü: Saklama ve silme ile Hesabım bağlantıları var", hrefs.some((h) => /\/kurum\/saklama\/?$/.test(h)) && hrefs.some((h) => /\/kurum\/hesap\/?$/.test(h)), hrefs.join(", "));
      await act(page.getByRole("link", { name: "Denetim kaydı" }).first());
    }
    await page.waitForURL(/\/kurum\/denetim/, { timeout: 8000 });
    await page.getByRole("heading", { level: 1, name: "Denetim kaydı" }).waitFor();
    const audit = await page.locator("main").innerText();
    const purges = (audit.match(/Koç notları silindi \(saklama süresi\)/g) || []).length;
    const changes = (audit.match(/Koç notu saklama süresi değiştirildi/g) || []).length;
    ok("H15 denetim kaydı: iki silme ve iki süre değişikliği yazılmış", purges === 2 && changes === 2 && audit.includes("Defne Şahin · 11 not") && audit.includes("2 sona ermiş ilişki · 23 not") && audit.includes("90 gün → 180 gün"), `silme ${purges}, değişiklik ${changes}`);
  });

  // ---------------------------------------------------------------- I) Davet ekranları (6.10)
  await step("I davet", async () => {
    await go("/koc/davetler");
    const coach = await page.locator("main").innerText();
    ok("I1 koç davetleri: öğrenci parolasını kendisi oluşturur", coach.includes("parolasını kendisi oluşturur") && coach.includes("parola belirlemez"), coach.slice(0, 200));
    ok("I2 koç davetleri: parola alanı yok", (await page.locator("input[type=password]").count()) === 0);
    await go("/kurum/davetler");
    const org = await page.locator("main").innerText();
    ok("I3 kurum davetleri: kurum parola belirlemez", org.includes("kurum parola belirlemez"), org.slice(0, 200));
    ok("I4 kurum davetleri: parola alanı yok", (await page.locator("input[type=password]").count()) === 0);
    await go("/kurum/uyeler");
    ok("I5 kurum üyeleri: parola alanı yok", (await page.locator("input[type=password]").count()) === 0);
  });

  ok("Z1 konsol hatası yok", errors.length === 0, errors.slice(0, 4).join(" | "));
  ok("Z2 dosya indirilmedi", downloads.length === 0, downloads.join(", "));
  ok("Z3 GET dışında istek yok", nonGet.length === 0, nonGet.slice(0, 4).join(" | "));
  await browser.close();
}

(async () => {
  console.log(`privacy · ${engineName} · ${B}${STATIK ? " · statik" : ""}`);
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
