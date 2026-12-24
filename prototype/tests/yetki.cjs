// Yetki, gizlilik ve kayıt akışları: uçtan uca. Kuralların kendisi birim testlerindedir (tests/birim/); burada
// ekranın o kurallara uyduğu denetlenir. Her senaryo telefonda (390) ve masaüstünde (1440) koşar.
//   A) Mesaj izni: veli onayı bekleyen öğrencinin ve mesajlaşmayı kapatan öğrencinin yazışması koça kapalıdır;
//      menüdeki sayı yalnızca koçun okuyabildiği sohbetleri sayar. Yanıtlanan sohbet okunmuş kalır.
//   B) Görev ilerlemesi: öğrenci kapatınca koçun listesinde, öğrenci ayrıntısında, planda ve indirdiği dosyada yoktur.
//   C) Kurum denetim kaydı: öğrencinin kurum dışındaki (bireysel) koçluğunun olayları görünmez; kimlikler ham yazılmaz.
//   D) Rol değişikliği ve üyelikten çıkarma: öğrencisi olan koçta yeni koç seçilmeden tamamlanamaz.
//   E) Grup raporu: küçük gruplar ve onları ele verecek gruplar sayısızdır.
//   F) Kullanım koşulları: kayıt formundan sayfadan çıkmadan okunur; kabul edilen sürüm ve zaman ayarlarda görünür.
//   G) 14 yaşından küçük: kayıt durur, veli kaydına yönlendirilmez, geri dönülüp düzeltilebilir.
//   H) İç kodlar (belge ve karar kodları) öğrenci, veli ve herkese açık ekranlarda yazmaz.
//   I) Koç notu: seçim yapılmadıkça özeldir, düzeltilebilir; öğrenci yalnızca paylaşılanı görür.
//   J) Koç ve kurum hesabında iki aşamalı doğrulama açık ve zorunludur.
//   K) Hata ekranı: "Yeniden dene" ve "Ana sayfaya dön" oturumdaki değişiklikleri silmez.
//   L) Biten koçluk: eski koç öğrencinin sayfasını açamaz, sohbetten de oraya gidemez.
//   M) Veli onayı bekleyen öğrenci: koç yalnızca adını ve neden beklediğini görür (liste, tablo, önizleme, arama, sıralama, sayfa, mesaj).
//   N) Deneme silme: öğrenci, koçun girdiği denemeyi sildikten sonra geri alabilir.
//   O) İzin isteğini geri çekme: kapatma gibi anlatılmaz; veli geçmişinde "Reddettiniz" görünmez.
//   P) Yeni koçluk, veli onaylayana kadar başlamamış görünür; veli reddederken sonucunu okur.
//   R) Deneme ayrıntısı, kimin girdiğini bakan kişiye göre yazar.
// Oturum bellekte tutulduğu için kişi değiştirirken sayfa yenilenmez (bağlam seçici, uygulama içi bağlantılar).
// Kullanım: BASE_URL=http://localhost:3100 node tests/yetki.cjs [çıktı.json]
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const { misses, findCode } = require("./_ic-kod.cjs");
const fs = require("fs");

const B = process.env.BASE_URL || "http://localhost:3000";
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];
const VIEWPORTS = [
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "1440", width: 1440, height: 900, mobile: false },
];
const STATUS = /Tamamlandı|Kısmen|Atlandı/;
/** Koçluk başlamadan koçun görmemesi gereken temel profil. "Veli onayı bekleniyor" yazısı 18 yaşından küçük olduğunu zaten söyler. */
const PROFILE = /\d+\. ?sınıf|Mezun|Sayısal|Sözel|\bSAY\b|\bSÖZ\b|Hukuk|Biyoloji/;
/** YALNIZ=C,F: yalnızca bu bölümler (geliştirirken). */
const ONLY = (process.env.YALNIZ || "").split(",").filter(Boolean);
const PLAIN_ROUTES = ["/", "/fiyatlandirma", "/aydinlatma", "/kullanim-kosullari", "/giris", "/kayit", "/kayit/ogrenci", "/kayit/koc", "/kayit/kurum", "/kayit/veli", "/davet", "/baslangic", "/ogrenci", "/ogrenci/plan", "/ogrenci/denemeler", "/ogrenci/mesajlar", "/ogrenci/koc-notlari", "/ogrenci/koclarim", "/ogrenci/veliler", "/ogrenci/gizlilik", "/ogrenci/hesap", "/ogrenci/akademik-profil", "/ogrenci/asistan", "/ogrenci/daha-fazla", "/veli", "/veli/hesap", "/veli/onaylar", "/veli/faturalama", "/dogrulama", "/iki-asamali", "/ogrenci/mesajlar/th-elif"];

const canon = (r) => (STATIK && !r.endsWith("/") ? `${r}/` : r);
const results = [];

async function scenario(vp) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: "light", acceptDownloads: true }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  let expectErrors = false;
  page.on("pageerror", (e) => expectErrors || errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && !expectErrors && errors.push(m.text().slice(0, 160)));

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
  const visible = (sel) => page.locator(`${sel}:visible`);
  const text = async (loc) => (await loc.innerText()).replace(/\s+/g, " ").trim();
  const main = () => text(page.locator("main"));
  const dialog = () => page.getByRole("dialog");
  const opened = async () => {
    await dialog().waitFor({ state: "visible", timeout: 6000 });
    await page.waitForTimeout(250); // açılış animasyonu
    return dialog();
  };
  const closed = () => dialog().waitFor({ state: "hidden", timeout: 6000 });
  /** Uygulama içi geçiş: oturumdaki değişiklikler korunur. */
  const visit = async (path) => {
    await page.evaluate((p) => window.next.router.push(p), canon(path));
    await page.waitForURL((u) => u.pathname.replace(/\/$/, "") === path.replace(/\/$/, ""), { timeout: 8000 });
    await page.waitForTimeout(150);
  };
  const choose = async (label, option) => {
    await act(dialog().getByRole("combobox", { name: label }));
    await act(page.getByRole("option", { name: option }));
  };

  // ---------------------------------------------------------------- A) Mesaj izni
  const thread = (name) => page.getByRole("list", { name: "Sohbetler" }).getByRole("listitem").filter({ hasText: name });
  const compose = () => page.getByPlaceholder("Mesaj yaz…");
  await step("A veli onayı bekleyen", async () => {
    await go("/koc/mesajlar");
    const row = await text(thread("Asya Aksu"));
    ok("A1 veli onayı bekleyen öğrencinin satırında yalnızca neden yazar", /Koçluk henüz başlamadı/.test(row) && !/\d\d[:.]\d\d|Dün|okunmamış/.test(row), row);
    await act(thread("Asya Aksu").getByRole("link"));
    await page.getByRole("heading", { name: "Asya Aksu" }).waitFor();
    ok("A2 sohbet açılınca yazma alanı ve mesaj yok", !(await compose().count()) && !(await page.getByRole("log").count()), "yazma alanı ya da mesaj listesi var");
    ok("A3 yazışmanın ne zaman açılacağı yazar", /Koçluk başlayınca yazışabilirsiniz/.test(await main()));
  });
  await step("A mesajlaşma kapalı", async () => {
    await go("/koc/mesajlar");
    const before = await text(thread("Elif Aksoy"));
    await visit("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Mesajlaşma" }));
    await act((await opened()).getByRole("button", { name: "Kapat", exact: true }).last());
    await closed();
    await visit("/koc/mesajlar");
    const row = await text(thread("Elif Aksoy"));
    ok("A4 öğrenci mesajlaşmayı kapatınca satırda önizleme ve saat kalmaz", /Günaydın Elif/.test(before) && /Mesajlaşma kapalı/.test(row) && !/Günaydın|\d\d[:.]\d\d|Dün/.test(row), `önce: ${before} · sonra: ${row}`);
    await act(thread("Elif Aksoy").getByRole("link"));
    await page.getByRole("heading", { name: "Elif Aksoy" }).waitFor();
    ok("A5 kapalı sohbette yazma alanı ve mesaj yok", !(await compose().count()) && !(await page.getByRole("log").count()));
  });

  /** Menüdeki "Mesajlar" öğesinin yanındaki sayı (telefonda alt sekme çubuğu). */
  const menuCount = async () => Number((await text(visible("nav").getByRole("link", { name: /^Mesajlar/ }).first())).match(/(\d+) sohbette okunmamış mesaj/)?.[1] ?? 0);
  const unreadRows = () => page.getByRole("list", { name: "Sohbetler" }).getByRole("listitem").filter({ hasText: /\d+ okunmamış mesaj/ });
  const send = async (words) => {
    await compose().fill(words);
    await act(page.getByRole("button", { name: "Gönder", exact: true }));
    await page.getByRole("log").getByText(words).waitFor({ timeout: 6000 });
  };
  await step("A menüdeki sayı", async () => {
    await go("/koc/mesajlar");
    const start = [await menuCount(), await unreadRows().count()];
    ok("A6 menüdeki sayı, okunmamış sohbetlerin sayısıdır", start[0] > 0 && start[0] === start[1], start.join(" / "));
    await visit("/ogrenci/mesajlar/th-elif");
    await send("Deneme mesajı");
    await visit("/koc/mesajlar");
    const more = await menuCount();
    await visit("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Mesajlaşma" }));
    await act((await opened()).getByRole("button", { name: "Kapat", exact: true }).last());
    await closed();
    await visit("/koc/mesajlar");
    const less = await menuCount();
    ok("A7 öğrenci yazınca sayı artar; mesajlaşmayı kapatınca o sohbet sayılmaz", more === start[0] + 1 && less === start[0], `${start[0]} → ${more} → ${less}`);
  });
  await step("A yanıtlanan sohbet", async () => {
    await go("/koc/mesajlar/th-zeynep"); // son mesaj öğrencinin
    await send("Koçun yanıtı");
    const last = await text(page.getByRole("log"));
    await visit("/koc/mesajlar");
    const row = await text(thread("Zeynep"));
    ok("A8 koçun yanıtı en sonda durur, sohbet okunmuş kalır", /Koçun yanıtı \d\d[:.]\d\d · (?:Gönderildi|Görüldü)$/.test(last) && /Sen: Koçun yanıtı/.test(row) && !/okunmamış/.test(row), `${last.slice(-120)} | ${row}`);
  });

  // ---------------------------------------------------------------- B) Görev ilerlemesi
  /** Plan sekmesi gelecek haftayla açılır; öğrencinin kayıtları bu haftadadır. */
  const openWeek = async () => {
    await act(page.getByRole("tab", { name: "Plan" }));
    await act(page.getByRole("radio", { name: "Bu hafta" }));
    await page.waitForTimeout(150);
  };
  const download = async () => {
    const [d] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), act(page.getByRole("button", { name: "Excel’e aktar" }))]);
    return fs.readFileSync(await d.path(), "utf8"); // .xlsx sıkıştırılmadan yazılır (src/lib/tablo/zip.ts)
  };
  await step("B görev ilerlemesi", async () => {
    await go("/koc/ogrenciler/elif");
    await openWeek();
    const open = [STATUS.test(await main()), STATUS.test(await download())];
    ok("B0 karşı denetim: paylaşım açıkken planda ve dosyada durum var", open[0] && open[1], `plan ${open[0]}, dosya ${open[1]}`);
    await visit("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Görev ilerlemesi" }));
    const dlg = await opened();
    ok("B1 kapatma penceresi sonucu anlatır", /kilitli/.test(await text(dlg)), await text(dlg));
    await act(dlg.getByRole("button", { name: "Kapat", exact: true }).last());
    await closed();
    await visit("/koc");
    const card = page.getByRole("list", { name: "Öğrenci listesi" }).getByRole("listitem").filter({ hasText: "Elif Aksoy" });
    const cardText = await text(card.first());
    ok("B2 koçun listesinde oran ve son etkinlik yok", /Kapalı/.test(cardText) && !/%\d|Son etkinlik: \d/.test(cardText), cardText);
    if (!vp.mobile) {
      await act(page.getByRole("radio", { name: "Tablo" }));
      const head = (await page.getByRole("columnheader").allInnerTexts()).map((t) => t.trim());
      const cells = await page.getByRole("row").filter({ hasText: "Elif Aksoy" }).first().getByRole("cell").allInnerTexts();
      const cell = (name) => (cells[head.indexOf(name)] || "").replace(/\s+/g, " ").trim();
      const seen = ["Bu hafta", "Son etkinlik", "Dikkat"].map((n) => `${n}: ${cell(n)}`);
      ok("B3 tabloda oran, son etkinlik ve dikkat sütunu kapalı yazar", seen.every((t) => /: Kapalı/.test(t)), seen.join(" · "));
    }
    await visit("/koc/ogrenciler/elif");
    const head = await main();
    ok("B4 öğrenci ayrıntısında son etkinlik kapalı", /Son etkinlik: kapalı/.test(head), head.slice(0, 300));
    await openWeek();
    const plan = await main();
    ok("B5 planda görev durumu yazmaz, nedeni yazar", !STATUS.test(plan) && /İlerleme paylaşımı kapalı/.test(plan), (plan.match(STATUS) || [plan.slice(0, 200)])[0]);
    await act(page.getByRole("radio", { name: "Tablo" }));
    const grid = await main();
    ok("B7 planın tablo görünümünde de durum yazmaz", !STATUS.test(grid) && /Durum kapalı/.test(grid), (grid.match(STATUS) || [grid.slice(0, 200)])[0]);
    const file = await download();
    ok("B6 indirilen dosyada durum yok", file.includes("Durum") && !STATUS.test(file), (file.match(STATUS) || ["Durum sütunu yok"])[0]);
    await visit("/koc/asistan");
    const sample = await main();
    ok("B8 asistan önizlemesindeki örnek metin gerçek bir öğrenci adı taşımaz", /Öğrenci özeti/.test(sample) && !/Elif/.test(sample), (sample.match(/.{0,40}Elif.{0,40}/) || [sample.slice(0, 120)])[0]);
  });

  // ---------------------------------------------------------------- C) Kurum denetim kaydı
  /** Veli, bekleyen ilk isteği onaylar. */
  const approve = async () => {
    await visit("/veli/onaylar");
    await act(page.getByRole("button", { name: /^Onayla/ }).first());
    const dlg = await opened();
    await act(dlg.getByRole("checkbox"));
    await act(dlg.getByRole("button", { name: "Onaylıyorum" }));
    await closed();
  };
  /** Öğrenci, etkin koçuyla ilerleme paylaşımını kapatır. */
  const closeProgress = async () => {
    await visit("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Görev ilerlemesi" }));
    await act((await opened()).getByRole("button", { name: "Kapat", exact: true }).last());
    await closed();
  };
  await step("C kurum denetim kaydı", async () => {
    await go("/veli");
    await closeProgress(); // kurumdaki koçlukta
    // Öğrenci kurumdaki koçluğu bitirir; sistem ona bireysel çalıştığı bir koç atar ve velisi onaylar.
    await visit("/ogrenci/koclarim");
    await act(page.getByRole("button", { name: "İlişkiyi bitir" }).first());
    const end = await opened();
    await act(end.getByRole("checkbox"));
    await act(end.getByRole("button", { name: "İlişkiyi bitir" }));
    await closed();
    await act(page.getByRole("button", { name: "Bana koç atansın" }));
    await page.getByText("Veli onayı bekliyor").first().waitFor({ timeout: 6000 });
    await approve();
    await closeProgress(); // bireysel koçlukta
    await visit("/kurum/denetim");
    const log = await main();
    const RAW = /\brel-|\bth-|-solo\b|\bburak\b|\belif\b|\b(?:progress|plans|exams|reflections|history|profile)\.\w+/;
    ok("C1 paylaşım değişikliği kayda okunur adıyla yazılır, ham kimlik yazmaz", /Görev ilerlemesi/.test(log) && !RAW.test(log), (log.match(new RegExp(`.{0,40}(?:${RAW.source}).{0,30}`)) || [log.slice(0, 300)])[0]);
    ok("C2 bireysel koçluğun olayları kurum kaydında yok", (log.match(/Görev ilerlemesi|progress\.read/g) || []).length === 1 && !/Veli onayı/.test(log), log.slice(0, 400));
  });

  // ---------------------------------------------------------------- D) Rol değişikliği ve üyelikten çıkarma
  const memberRow = (name) => (vp.mobile ? visible("li") : page.getByRole("row")).filter({ hasText: name }).first();
  const memberAction = async (name, action) => {
    await act(memberRow(name).getByRole("button", { name: `${name} için işlemler` }));
    await act(page.getByRole("menuitem", { name: action }));
    return opened();
  };
  await step("D rol değişikliği", async () => {
    await go("/kurum/uyeler");
    const dlg = await memberAction("Pınar Ekinci", "Rolü değiştir");
    ok("D1 rol değişmeden kaydedilemez", await dlg.getByRole("button", { name: "Rolü kaydet" }).isDisabled());
    await choose("Yeni rol", "Personel");
    const save = dlg.getByRole("button", { name: "Devret ve rolü kaydet" });
    ok("D2 öğrencileri devralacak koç seçilmeden kaydedilemez", (await save.isDisabled()) && /20 öğrencinin/.test(await text(dlg)), await text(dlg));
    await choose(/devralacak koç/, /^Tolga Arı/);
    await act(save);
    await closed();
    const rows = [await text(memberRow("Pınar Ekinci")), await text(memberRow("Tolga Arı"))];
    ok("D3 rol değişti, 20 öğrenci yeni koça geçti", /Personel/.test(rows[0]) && !/\b20\b/.test(rows[0]) && /\b37\b/.test(rows[1]), rows.join(" · "));
    const dlg2 = await memberAction("Hande Yalçın", "Kurumdan çıkar");
    const remove = dlg2.getByRole("button", { name: "Devret ve çıkar" });
    ok("D4 çıkarma da yeni koç seçilmeden yapılamaz", await remove.isDisabled());
    await choose(/devralacak koç/, /^Tolga Arı/);
    await act(remove);
    await closed();
    ok("D5 üye listeden çıktı, öğrencileri yeni koçta", !/Hande Yalçın/.test(await main()) && /\b51\b/.test(await text(memberRow("Tolga Arı"))), await text(memberRow("Tolga Arı")));
    await visit("/kurum/denetim");
    const log = await main();
    ok("D6 iki devir de denetim kaydında", /20 öğrenci/.test(log) && /14 öğrenci/.test(log), log.slice(0, 500));
    // Devredilen davet artık devralan koçundur: eski koçun davet listesinde, adı ve e-postasıyla, kalmaz.
    await visit("/koc/davetler");
    const before = await main();
    await visit("/kurum/uyeler");
    const dlg3 = await memberAction("Burak Aydın", "Kurumdan çıkar");
    await choose(/devralacak koç/, /^Tolga Arı/);
    await act(dlg3.getByRole("button", { name: "Devret ve çıkar" }));
    await closed();
    await visit("/koc/davetler");
    const after = await main();
    ok("D7 devredilen bekleyen davet eski koçun listesinde kalmaz, sonuçlanmış davet kalır", /Deniz T\./.test(before) && !/Deniz T\./.test(after) && /Asya Aksu/.test(after), after.slice(-300));
  });

  // ---------------------------------------------------------------- E) Grup raporu
  await step("E grup raporu", async () => {
    await go("/kurum/raporlar");
    await act(page.getByRole("radio", { name: "Sınıf × alan" }));
    const rows = vp.mobile ? await visible("main li").filter({ hasText: /TYT değişimi|Gizlendi/ }).allInnerTexts() : await visible("main tbody tr").allInnerTexts();
    const hidden = rows.filter((r) => /Gizlendi/.test(r));
    ok("E1 sınıf × alan: 4 grup görünür, 8 grup gizli", rows.length === 12 && hidden.length === 8, `${rows.length} satır, ${hidden.length} gizli`);
    const leaks = hidden.filter((r) => /\d/.test(r.replace(/^\s*\d+\. sınıf/, "")));
    ok("E2 gizli satırda sayı yok", hidden.length && !leaks.length, leaks.join(" · "));
  });

  // ---------------------------------------------------------------- F) Kullanım koşulları
  const pickAge = async (year) => {
    if (!(await page.getByLabel("Doğum ayı").count())) await act(page.getByRole("button", { name: /Devam|Başla/ }).first());
    await act(page.getByLabel("Doğum ayı"));
    await act(page.getByRole("option", { name: "Mart" }));
    await act(page.getByLabel("Doğum yılı"));
    await act(page.getByRole("option", { name: year }));
    await act(page.getByRole("button", { name: "Devam et" }));
  };
  await step("F kullanım koşulları", async () => {
    await go("/kayit/ogrenci");
    await pickAge("2006");
    await page.getByLabel("Görünen ad").fill("Deniz");
    const link = page.getByRole("button", { name: "Kullanım koşullarını" });
    const box = page.getByRole("checkbox", { name: /Kullanım koşullarını/ });
    await act(link);
    const dlg = await opened();
    ok("F1 koşullar pencerede açılır, örnek olduğu ve sürümü yazar", /örnek/.test(await text(dlg)) && /Sürüm: örnek 1/.test(await text(dlg)), await text(dlg));
    await act(dlg.getByRole("button", { name: "Kapat" }).last());
    await closed();
    ok("F2 pencere kapanınca yazılan ad durur, kutu işaretlenmemiştir", (await page.getByLabel("Görünen ad").inputValue()) === "Deniz" && !(await box.isChecked()));
    ok("F3 odak bağlantıya döner", await link.evaluate((el) => document.activeElement === el));
    await page.getByRole("textbox", { name: "E-posta" }).fill("deniz@example.com");
    await page.locator('input[autocomplete$="password"]').first().fill("deniz kitap okumayı sever");
    await page.getByRole("checkbox", { name: /Aydınlatma metnini/ }).click();
    await act(page.getByRole("button", { name: "Hesabı oluştur" }));
    ok("F4 koşullar kabul edilmeden hesap açılmaz", /\/kayit\/ogrenci\/?$/.test(new URL(page.url()).pathname), page.url());
    await box.click();
    await act(page.getByRole("button", { name: "Hesabı oluştur" }));
    await page.waitForURL(/dogrulama/, { timeout: 8000 });
    await visit("/ogrenci/gizlilik");
    const note = page.locator('[data-consent="terms_acceptance"]');
    ok("F5 kabul edilen sürüm ve zaman gizlilik ekranında", /^Kabul edildi: 8 Aralık 2026 \d\d[.:]\d\d\. Sürüm: örnek 1\.$/.test(await text(note)), await text(note));
    await visit("/koc/hesap");
    ok("F6 bir hesabın onayı ötekinde görünmez", !(await page.locator("[data-consent]").count()));
    await go("/");
    await act(page.locator("footer a[data-terms-link]"));
    await page.waitForURL(/kullanim-kosullari/, { timeout: 8000 });
    await page.getByRole("heading", { level: 1, name: "Kullanım koşulları (örnek)" }).waitFor();
    ok("F7 altbilgiden koşullar sayfasına gidilir", true);
  });

  // ---------------------------------------------------------------- G) 14 yaşından küçük
  await step("G 14 yaşından küçük", async () => {
    await go("/kayit/ogrenci");
    await pickAge("2016");
    await page.getByRole("heading", { name: "Şimdilik hesap açamazsın" }).waitFor();
    const links = await page.locator("main a[href], form a[href]").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    ok("G1 veli kaydına yönlendirme yok", !links.some((h) => /veli/.test(h)) && !(await page.locator("body").innerText()).match(/veli hesabı/i), links.join(", "));
    await act(page.getByRole("button", { name: "Geri dön" }));
    ok("G2 geri dönüp düzeltebilir", await page.getByLabel("Doğum yılı").count());
  });

  // ---------------------------------------------------------------- H) İç kodlar
  await step("H iç kodlar", async () => {
    ok("H0 karşı denetim: desen kodları yakalar, düz metni geçirir", !misses().length, misses().join(" · "));
    const found = [];
    for (const r of PLAIN_ROUTES) {
      await page.goto(B + canon(r), { waitUntil: "load" });
      await page.locator("h1:visible, h2:visible").first().waitFor({ timeout: 8000 });
      const hit = findCode(await page.locator("body").innerText());
      if (hit) found.push(`${r}: ${hit}`);
    }
    ok(`H1 ${PLAIN_ROUTES.length} ekranda belge ya da karar kodu yok`, !found.length, found.join(" · "));
    await go("/giris");
    await act(page.getByRole("button", { name: /Google ile/ }));
    // Görünen bildirim: aynı metin, ekran okuyucu duyurusunda da bir saniye kadar durur.
    const toast = page.locator(".anim-toast[data-state='open']").filter({ hasText: "Google ile giriş yok" });
    await toast.waitFor({ timeout: 6000 });
    const said = findCode(await page.locator("body").innerText());
    ok("H2 Google düğmesinin bildiriminde de kod yok", !said, said);
  });

  // ---------------------------------------------------------------- I) Koç notu
  await step("I koç notu", async () => {
    await go("/koc/ogrenciler/elif");
    await act(page.getByRole("tab", { name: "Notlar" }));
    const field = page.locator("#yeni-not");
    ok("I1 yeni not özel olarak gelir", await page.getByRole("radio", { name: /Özel/ }).isChecked());
    await field.fill("Deneme not A");
    await act(page.getByRole("button", { name: "Kaydet", exact: true }));
    const item = page.locator("[data-note]").filter({ hasText: "Deneme not A" });
    ok("I2 seçim yapılmadan kaydedilen not özel", /^Özel/.test(await text(item)), await text(item));
    await visit("/ogrenci/koc-notlari");
    ok("I3 öğrenci özel notu görmez", !/Deneme not A/.test(await main()));
    await visit("/koc/ogrenciler/elif");
    await act(page.getByRole("tab", { name: "Notlar" }));
    await act(item.getByRole("button", { name: /^Düzelt/ }));
    const dlg = await opened();
    ok("I4 değişiklik yoksa kaydedilemez", await dlg.getByRole("button", { name: "Değişikliği kaydet" }).isDisabled());
    await dlg.locator("#not-metni").fill("Deneme not B");
    await act(dlg.getByRole("radio", { name: /Öğrenciyle paylaş/ }));
    await act(dlg.getByRole("button", { name: "Değişikliği kaydet" }));
    await closed();
    await visit("/ogrenci/koc-notlari");
    const seen = await main();
    ok("I5 öğrenci düzeltilen notu, düzeltildiği bilgisiyle görür", /Deneme not B/.test(seen) && !/Deneme not A/.test(seen) && /düzeltildi: 8 Aralık/.test(seen), seen.slice(0, 400));
  });

  // ---------------------------------------------------------------- J) İki aşamalı doğrulama
  await step("J iki aşamalı doğrulama", async () => {
    for (const [r, want] of [["/koc/hesap", true], ["/kurum/hesap", true], ["/ogrenci/hesap", false]]) {
      await go(r);
      const sw = page.getByRole("switch", { name: "İki aşamalı doğrulama" });
      const state = [await sw.isChecked(), await sw.isDisabled()];
      ok(`J ${r}: iki aşamalı doğrulama ${want ? "açık ve kapatılamaz" : "isteğe bağlı"}`, state[0] === want && state[1] === want, state.join(", "));
    }
  });

  // ---------------------------------------------------------------- K) Hata ekranı
  await step("K hata ekranı", async () => {
    await go("/koc/ogrenciler/elif");
    await act(page.getByRole("tab", { name: "Notlar" }));
    await page.locator("#yeni-not").fill("Hatadan önceki not");
    await act(page.getByRole("button", { name: "Kaydet", exact: true }));
    await page.locator("[data-note]").filter({ hasText: "Hatadan önceki not" }).waitFor();
    expectErrors = true;
    /** Mesajlar ekranı çizilirken hata versin: sohbetleri zamana göre sıralarken kullanılan yerleşik işlev geçici olarak bozulur. */
    const crash = async () => {
      await page.evaluate(() => {
        window.__parse = Date.parse;
        Date.parse = () => {
          throw new Error("deneme hatası");
        };
      });
      await page.evaluate((p) => window.next.router.push(p), canon("/koc/mesajlar"));
      await page.getByRole("heading", { name: "Bir şeyler ters gitti" }).waitFor({ timeout: 8000 }).catch(() => {});
      const said = await page.locator("body").innerText();
      await page.evaluate(() => {
        Date.parse = window.__parse;
      });
      return said;
    };
    /** Hatadan önce kaydedilen koç notu hâlâ duruyor mu? */
    const noteKept = async () => {
      await visit("/koc/ogrenciler/elif");
      await act(page.getByRole("tab", { name: "Notlar" }));
      return page.locator("[data-note]").filter({ hasText: "Hatadan önceki not" }).count();
    };
    ok("K1 hata ekranı ne yapılacağını söyler", /Sayfayı yenileme/.test(await crash()));
    await act(page.getByRole("button", { name: "Yeniden dene" }));
    await page.getByRole("list", { name: "Sohbetler" }).waitFor({ timeout: 8000 });
    ok("K2 yeniden deneyince ekran açılır, önceki değişiklik durur", await noteKept());
    await crash();
    await act(page.getByRole("link", { name: "Ana sayfaya dön" }));
    await page.waitForURL((u) => u.pathname === "/", { timeout: 8000 });
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    ok("K3 ana sayfaya dönünce de önceki değişiklik durur", await noteKept());
    expectErrors = false;
  });

  // ---------------------------------------------------------------- L) Biten koçluk
  await step("L biten koçluk", async () => {
    await go("/ogrenci/koclarim");
    await act(page.getByRole("button", { name: "İlişkiyi bitir" }).first());
    const end = await opened();
    await act(end.getByRole("checkbox"));
    await act(end.getByRole("button", { name: "İlişkiyi bitir" }));
    await closed();
    await visit("/koc/ogrenciler/elif");
    const seen = await main();
    ok("L1 eski koç öğrencinin sayfasını açamaz", /Bu öğrenciyi göremiyorsun/.test(seen) && !/Veli onayı|Elif/.test(seen), seen.slice(0, 200));
    await visit("/koc");
    ok("L2 öğrenci koçun listesinde yok", !/Elif Aksoy/.test(await main()));
    await visit("/koc/mesajlar/th-elif");
    await page.getByRole("heading", { name: "Elif Aksoy" }).waitFor();
    await act(page.getByRole("button", { name: "Sohbet seçenekleri" }));
    await page.getByRole("menuitem", { name: "Sohbeti bildir" }).waitFor();
    const ways = await visible('main a[href*="/koc/ogrenciler/elif"], [role="menu"] a[href*="/koc/ogrenciler/elif"]').count();
    ok("L3 sohbette öğrenci sayfasına götüren düğme yok", !ways && !(await page.getByRole("log").count()), `${ways} bağlantı`);
    await page.keyboard.press("Escape");
  });

  // ---------------------------------------------------------------- M) Veli onayı bekleyen öğrenci
  await step("M veli onayı bekleyen öğrenci", async () => {
    const PENDING = ["Asya Aksu", "Sude Ersoy"];
    await go("/koc");
    const search = page.getByRole("searchbox", { name: "Öğrenci ara" });
    const card = (name) => page.getByRole("list", { name: "Öğrenci listesi" }).getByRole("listitem").filter({ hasText: name });
    ok("M0 karşı denetim: koçluğu süren öğrencinin sınıfı ve hedefi görünür", PROFILE.test(await text(card("Elif Aksoy"))) && /12\. sınıf/.test(await text(card("Elif Aksoy"))));
    const leaks = [];
    const check = async (where, loc) => {
      const hit = (await text(loc)).match(new RegExp(`.{0,30}(?:${PROFILE.source}).{0,20}`));
      if (hit) leaks.push(`${where}: ${hit[0]}`);
      if (await loc.getByText("18 yaş altı", { exact: true }).count()) leaks.push(`${where}: yaş rozeti`);
    };
    for (const name of PENDING) {
      await check(`kart ${name}`, card(name));
      if (!vp.mobile) {
        await act(card(name).getByRole("link").first());
        const panel = page.getByRole("complementary", { name: `${name} önizlemesi` });
        await panel.waitFor();
        await check(`önizleme ${name}`, panel);
      }
    }
    await check("yeni öğrenci duyurusu", page.locator("[data-auto-assigned]"));
    for (const words of ["Hukuk", "Moleküler"]) {
      await search.fill(words);
      await page.waitForTimeout(150);
      for (const name of PENDING) if (await card(name).count()) leaks.push(`"${words}" araması ${name} adını getirdi`);
    }
    await search.fill("");
    if (!vp.mobile) {
      await act(page.getByRole("radio", { name: "Tablo" }));
      for (const by of ["Sınıf", "Alan"])
        for (let i = 0; i < 2; i++) {
          await act(page.getByRole("columnheader", { name: by }).getByRole("button"));
          await page.waitForTimeout(100);
          const names = await visible("main tbody tr").allInnerTexts();
          if (!names.slice(-2).every((t) => PENDING.some((n) => t.includes(n)))) leaks.push(`${by} sırası (${i + 1}) onay bekleyeni araya koydu`);
        }
      for (const name of PENDING) await check(`tablo ${name}`, page.getByRole("row").filter({ hasText: name }));
    }
    for (const id of ["asya", "sude"]) {
      await visit(`/koc/ogrenciler/${id}`);
      await check(`sayfa ${id}`, page.locator("main"));
      if (!/Veli onayı/.test(await main())) leaks.push(`sayfa ${id}: neden yazmıyor`);
      if (!/Koçluk başlayınca geçerli olur/.test(await main())) leaks.push(`sayfa ${id}: paylaşımların ne zaman geçerli olacağı yazmıyor`);
    }
    await visit("/koc/mesajlar");
    await check("mesaj satırı", thread("Asya Aksu"));
    ok("M1 koç, koçluk başlamadan öğrencinin yalnızca adını ve neden beklediğini görür", !leaks.length, leaks.join(" · "));
  });

  // ---------------------------------------------------------------- N) Deneme silme
  await step("N deneme silme", async () => {
    await go("/ogrenci/denemeler");
    const rows = () => (vp.mobile ? visible("main li") : visible("main tbody tr")).filter({ hasText: "koç girdi" });
    const before = await rows().allInnerTexts();
    await act(rows().first().getByRole("button").first());
    await act((await opened()).getByRole("button", { name: "Kaydı sil" }));
    await act(page.getByRole("button", { name: "Sil", exact: true }));
    await closed();
    const gone = await rows().count();
    await act(page.getByRole("button", { name: "Geri al" }));
    await page.waitForTimeout(200);
    const after = await rows().allInnerTexts();
    ok("N1 öğrenci, koçun girdiği denemeyi siler ve geri alır", before.length > 0 && gone === before.length - 1 && after.join("|") === before.join("|"), `önce ${before.length}, silinince ${gone}, geri alınca ${after.length}`);
  });

  // ---------------------------------------------------------------- O) İzin isteğini geri çekme
  await step("O izin isteği", async () => {
    await go("/ogrenci/gizlilik");
    await act(page.getByRole("switch", { name: "Koçun deneme girmesi" }));
    await act((await opened()).getByRole("button", { name: "İsteği geri çek" }));
    await closed();
    const toast = page.locator(".anim-toast[data-state='open']").filter({ hasText: "Koçun deneme girmesi" });
    await toast.waitFor({ timeout: 6000 });
    const said = await text(toast);
    ok("O1 geri çekilen istek için “kapatıldı” ya da “artık giremez” denmez", /İstek geri çekildi/.test(said) && !/kapatıldı|artık/.test(said), said);
    await visit("/kurum"); // "Son olaylar" kartında artık bu uzun olay metni var
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok("O2 kurum ana ekranı uzun olay metniyle yana taşmaz", /geri çekildi/.test(await main()) && wide === 0, `${wide} px`);
    await visit("/veli/onaylar");
    const row = await text(visible("main li").filter({ hasText: "Koçun deneme sonucu girebilmesi" }).first());
    ok("O3 geri çekilen istek velinin geçmişinde “Reddettiniz” görünmez", /Öğrenci geri çekti/.test(row) && !/Reddettiniz/.test(row), row);
  });

  // ---------------------------------------------------------------- P) Veli onayı bekleyen yeni koçluk
  await step("P yeni koçluk ve ret", async () => {
    await go("/davet?kod=K7QM-4XPT-29");
    const invite = await main();
    ok("P1 davet, onaya kadar koçun adı göreceğini söyler", /yalnızca adını ve onay beklediğini görür/.test(invite) && !/hiçbir (şey|verini) göremez/.test(invite), invite.slice(-300));

    const request = (kind) => page.locator("main section.rounded-card").filter({ hasText: kind }).filter({ has: page.getByRole("button", { name: "Reddet" }) }).last();
    const decline = async (kind) => {
      await visit("/veli/onaylar");
      await act(request(kind).getByRole("button", { name: "Reddet" }));
      return opened();
    };
    await go("/veli");
    const one = await decline("Koçun deneme sonucu girebilmesi");
    ok("P2 veli tek bir izni reddederken koçluğun süreceğini okur", /koçluk ilişkisi değişmez/.test(await text(one)), await text(one));
    await act(one.getByRole("button", { name: "Vazgeç" }));
    await closed();

    const card = () => page.getByRole("article").first();
    await visit("/ogrenci/koclarim");
    const running = await text(card());
    await act(page.getByRole("button", { name: "İlişkiyi bitir" }).first());
    const end = await opened();
    await act(end.getByRole("checkbox"));
    await act(end.getByRole("button", { name: "İlişkiyi bitir" }));
    await closed();
    await act(page.getByRole("button", { name: "Bana koç atansın" }));
    await page.getByText("Veli onayı bekliyor").first().waitFor({ timeout: 6000 });
    const waiting = await text(card());
    ok("P3 başlamamış koçluğun kartı “görebildikleri” demez", /Koçun görebildikleri/.test(running) && /Koçluk başlayınca görebilecekleri/.test(waiting) && !/Koçun görebildikleri|tarihinden beri/.test(waiting), waiting.slice(0, 300));
    await visit("/ogrenci/gizlilik");
    const sharing = await text(visible("main section").filter({ hasText: "ile paylaştıkların" }).first());
    ok("P4 gizlilik ekranı, paylaşımların koçluk başlayınca geçerli olacağını yazar", /Koçluk başlayınca geçerli olur; o zamana kadar koçun yalnızca adını görür/.test(sharing), sharing.slice(0, 200));

    const all = await decline("Koçluk ilişkisi");
    const said = await text(all);
    ok("P5 veli koçluğu reddederken sonucunu okur", /bu koçluk başlamaz/.test(said) && !/koçluk ilişkisi değişmez/.test(said), said);
    await act(all.getByRole("button", { name: "Reddet" }));
    await closed();
    await visit("/ogrenci/koclarim");
    ok("P6 reddedilen koçluk öğrencinin listesinden kalkar", !/Veli onayı bekliyor|görebilecekleri/.test(await main()), (await main()).slice(0, 300));
  });

  // ---------------------------------------------------------------- R) Denemeyi kimin girdiği
  await step("R denemenin kaynağı", async () => {
    const rows = () => (vp.mobile ? visible("main li") : visible("main tbody tr"));
    const source = async (row) => {
      await act(row.getByRole("button").first());
      const line = await text((await opened()).getByText(/^Kaynak:/));
      await page.keyboard.press("Escape");
      await closed();
      return line;
    };
    const byCoach = () => rows().filter({ hasText: "koç girdi" }).first();
    const byStudent = () => rows().filter({ hasNotText: "koç girdi" }).filter({ has: page.getByRole("button") }).first();
    await go("/ogrenci/denemeler");
    const own = [await source(byStudent()), await source(byCoach())];
    await visit("/koc/ogrenciler/elif");
    await act(page.getByRole("tab", { name: "Denemeler" }));
    await page.getByRole("button", { name: "Deneme gir" }).waitFor();
    const coach = [await source(byStudent()), await source(byCoach())];
    ok("R1 öğrenci kendi ekranında “Sen girdin / Koçun girdi” okur", /Sen girdin/.test(own[0]) && /Koçun girdi/.test(own[1]), own.join(" · "));
    ok("R2 koç aynı kayıtta “Öğrenci girdi / Koç girdi” okur", /Öğrenci girdi/.test(coach[0]) && /Koç girdi/.test(coach[1]), coach.join(" · "));
  });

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
