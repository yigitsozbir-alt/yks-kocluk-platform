// Uçtan uca prototip akışları: kayıt → doğrulama → kurulum (otomatik koç ataması) → koç değiştirme; giriş → MFA; davet; koç kaydı → MFA; koç tarafında atama.
const { engine } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const B = process.env.BASE_URL || "http://localhost:3000";
const results = [];
const ok = (name, cond, extra = "") => results.push({ name, pass: !!cond, extra });

(async () => {
  const browser = await engine.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const errors = [];
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("404") && errors.push(m.text().slice(0, 200)));

  try {
  // 1) Öğrenci kaydı: yaş kapısı
  await page.goto(B + "/kayit/ogrenci", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Devam et" }).first().click().catch(() => {});
  // İlk ekran bir tanıtım olabilir; yaş adımına kadar ilerle
  if (!(await page.getByLabel("Doğum ayı").count())) await page.getByRole("button", { name: /Devam|Başla/ }).first().click();
  await page.getByRole("button", { name: "Devam et" }).click();
  ok("yaş: boş gönderim hata verir", await page.getByRole("alert").count());
  await page.getByLabel("Doğum ayı").click();
  await page.getByRole("option", { name: "Mart" }).click();
  await page.getByLabel("Doğum yılı").click();
  await page.getByRole("option", { name: "2016" }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.waitForTimeout(300);
  ok("yaş: 14 altı engellenir", (await page.content()).includes("14"), "blocked step");
  await page.goto(B + "/kayit/ogrenci", { waitUntil: "networkidle" });
  if (!(await page.getByLabel("Doğum ayı").count())) await page.getByRole("button", { name: /Devam|Başla/ }).first().click();
  await page.getByLabel("Doğum ayı").click();
  await page.getByRole("option", { name: "Mart" }).click();
  await page.getByLabel("Doğum yılı").click();
  await page.getByRole("option", { name: "2009" }).click();
  ok("yaş: 17 → reşit değil bilgisi", await page.getByText("18 yaşından küçüksün").count());
  await page.getByRole("button", { name: "Devam et" }).click();

  // 2) Hesap formu doğrulamaları
  await page.getByRole("button", { name: "Hesabı oluştur" }).click();
  ok("form: boş gönderimde alan hataları", (await page.locator("[aria-invalid='true']").count()) >= 3);
  // Odak bir sonraki çizim karesinde taşınır; en fazla 2 sn bekle. Odak, DOM sırasındaki ilk hatalı alanda olmalı.
  ok(
    "form: ilk hatalı alana odak",
    await page
      .waitForFunction(() => document.activeElement !== null && document.activeElement === document.querySelector("form [aria-invalid='true']"), null, { timeout: 2000 })
      .then(() => true, () => false),
  );
  await page.getByLabel("Görünen ad").fill("Deniz");
  await page.getByRole("textbox", { name: "E-posta" }).fill("deniz@example.com");
  await page.locator('input[autocomplete$="password"]').first().fill("1234567890");
  await page.getByRole("button", { name: "Hesabı oluştur" }).click();
  ok("parola: sızmış parola reddedilir", await page.getByText("sızdırılmış").count());
  await page.locator('input[autocomplete$="password"]').first().fill("deniz kitap okumayı sever");
  await page.getByRole("checkbox", { name: /Aydınlatma metnini/ }).click().catch(async () => page.locator("button[role=checkbox]").nth(0).click());
  await page.getByRole("checkbox", { name: /Kullanım koşullarını/ }).click();
  await page.getByRole("button", { name: "Hesabı oluştur" }).click();
  await page.waitForURL(/dogrulama/, { timeout: 8000 }).catch(() => {});
  ok("kayıt → doğrulama ekranı", page.url().includes("/dogrulama"), page.url());

  // 3) E-posta doğrulama
  const code = page.getByLabel(/kod/i).first();
  await code.fill("111111");
  await page.getByRole("button", { name: /Doğrula/ }).first().click();
  ok("doğrulama: yanlış kod hatası", (await page.locator("[aria-invalid='true']").count()) > 0);
  await code.fill("123456");
  await page.getByRole("button", { name: /Doğrula/ }).first().click();
  await page.getByText("E-postan doğrulandı").waitFor();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.waitForURL(/\/baslangic\/?$/, { timeout: 15000 }).catch(() => {});
  ok("doğrulama → başlangıç", /\/baslangic\/?$/.test(page.url()), page.url());

  // 4) Onboarding
  await page.getByText("Seni biraz tanıyalım").waitFor();
  await page.getByRole("button", { name: "Devam et" }).click();
  ok("kurulum: 1. adım zorunlu", (await page.getByRole("alert").count()) >= 2);
  await page.getByRole("radio", { name: "12. sınıf" }).click();
  await page.getByRole("radio", { name: /Sayısal/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  ok("kurulum: 2. adım", await page.getByText("Adım 2 / 6").count());
  await page.getByRole("button", { name: "Tıp Fakültesi" }).click();
  ok("kurulum: hedef eklendi", await page.getByRole("button", { name: "Tıp Fakültesi bölümünü kaldır" }).count());
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("radio", { name: /20–30 saat/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("radio", { name: "Zayıf" }).nth(2).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  ok("kurulum: plan önizlemesi", await page.getByText("Haftalık dağılım önerisi").count());
  await page.getByRole("button", { name: "Devam et" }).click();
  ok("kurulum: 6. adım", await page.getByText("Adım 6 / 6").count());
  ok("kurulum: varsayılan seçim “Şimdilik tek başıma”", await page.getByRole("radio", { name: /Şimdilik tek başıma/ }).isChecked());
  // Otomatik koç ataması (ürün sahibi kararı, 12 Aralık 2026): öğrenci arayan koçlardan en az öğrencisi olan atanır.
  await page.getByRole("radio", { name: /Bana koç atansın/ }).click();
  await page.getByRole("button", { name: "Kurulumu bitir" }).click();
  await page.getByRole("heading", { name: "Koçun atandı" }).waitFor({ timeout: 8000 });
  ok("kurulum: koç atandı (en az öğrencisi olan: Volkan Tezcan)", await page.getByText("Volkan Tezcan").count());
  ok("kurulum: 18 yaş altı → veli onayı bekliyor", await page.getByText("Veli onayı bekliyor").count());
  const today = await page.getByRole("link", { name: "Bugün ekranına git" }).getAttribute("href");
  ok("kurulum: “Bugün ekranına git” öğrenci paneline gider", (today || "").replace(/\/$/, "") === "/ogrenci", today);
  await page.getByRole("link", { name: "Koçlarım’ı aç" }).click();
  await page.waitForURL(/\/ogrenci\/koclarim\/?$/, { timeout: 15000 }).catch(() => {});
  ok("atama → Koçlarım’da atanan koç", /\/ogrenci\/koclarim\/?$/.test(page.url()) && (await page.getByText("Koç isteğinle sistem atadı").count()) > 0, page.url());

  // 4b) Koç değiştirme (ürün sahibi kararı, 12 Aralık 2026): neden zorunlu. Bağımsız ya da sistemin atadığı koçta eski
  // ilişki biter ve öğrenci arayan koçlardan yenisi atanır (daha önce çalışılanlar hariç); kurum ilişkisinde istek kuruma gider.
  const card = (name) => page.locator("article", { has: page.getByRole("heading", { name, exact: true }) });
  const dlg = page.getByRole("dialog", { name: "Koçunu değiştir" });
  await card("Volkan Tezcan").getByRole("button", { name: "Koçumu değiştir" }).click();
  await dlg.waitFor({ timeout: 8000 });
  await dlg.getByRole("button", { name: "Koçumu değiştir" }).click();
  ok("koç değiştirme: neden seçmeden gönderilmez", await dlg.getByRole("alert").filter({ hasText: "Bir neden seç." }).count());
  await dlg.getByRole("radio", { name: "Başka bir neden" }).click();
  await dlg.getByRole("button", { name: "Koçumu değiştir" }).click();
  ok("koç değiştirme: “Başka bir neden”de açıklama zorunlu", await dlg.getByText("kısa bir açıklama yaz").count());
  await dlg.getByRole("radio", { name: "Planlar bana uymuyor" }).click();
  await dlg.getByRole("button", { name: "Koçumu değiştir" }).click();
  await dlg.waitFor({ state: "hidden", timeout: 8000 });
  ok("koç değiştirme: yeni koç Selin Demir, veli onayı bekliyor", (await card("Selin Demir").count()) === 1 && (await card("Selin Demir").getByText("Veli onayı bekliyor").count()) > 0);
  ok("koç değiştirme: Volkan Tezcan geçmişte, nedeniyle", (await card("Volkan Tezcan").count()) === 0 && (await page.getByText("Koçunu değiştirdin. Nedenin: Planlar bana uymuyor").count()) > 0);
  ok("koç değiştirme: Selin Demir’in bekleyen daveti gizlendi", await page.getByText("Bekleyen davet yok.").count());
  // Uygun koç kalmayınca pencere atama yapmaz (Selin Demir'in kartında: Volkan Tezcan daha önce çalışılan koç).
  await card("Selin Demir").getByRole("button", { name: "Koçumu değiştir" }).click();
  await dlg.waitFor({ timeout: 8000 });
  ok("koç değiştirme: uygun koç kalmayınca söyler", (await dlg.getByText("Şu an atanabilecek başka koç yok").count()) > 0 && (await dlg.getByRole("radio").count()) === 0);
  await dlg.getByRole("button", { name: "Kapat" }).last().click();
  await dlg.waitFor({ state: "hidden", timeout: 8000 });
  // Kurum ilişkisi: istek kuruma gider; ilişki sürer; istek geri çekilebilir.
  await card("Burak Aydın").getByRole("button", { name: "Koçumu değiştir" }).click();
  await dlg.waitFor({ timeout: 8000 });
  ok("koç değiştirme (kurum): yeni koçu kurum atar", await dlg.getByText("Yeni koçunu kurum atar.").count());
  await dlg.getByRole("radio", { name: "Mesajlarıma geç dönüyor" }).click();
  await dlg.getByRole("button", { name: "İsteği gönder" }).click();
  await dlg.waitFor({ state: "hidden", timeout: 8000 });
  ok("koç değiştirme (kurum): istek kartta, ilişki sürüyor", (await card("Burak Aydın").getByText("Koç değişikliği istedin").count()) > 0 && (await card("Burak Aydın").getByText("Etkin", { exact: true }).count()) > 0);
  await card("Burak Aydın").getByRole("button", { name: "İsteği geri çek" }).click();
  ok("koç değiştirme (kurum): istek geri çekildi", (await card("Burak Aydın").getByText("Koç değişikliği istedin").count()) === 0 && (await card("Burak Aydın").getByRole("button", { name: "Koçumu değiştir" }).count()) === 1);

  // 5) Giriş: hata + rol seçimi + MFA
  await page.goto(B + "/giris", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Giriş yap" }).last().click();
  ok("giriş: boş form hataları", (await page.locator("[aria-invalid='true']").count()) >= 2);
  await page.getByRole("textbox", { name: "E-posta" }).fill("burak@example.com");
  await page.locator('input[autocomplete$="password"]').first().fill("yanlisparola");
  await page.getByRole("button", { name: "Giriş yap" }).last().click();
  await page.waitForTimeout(1000);
  ok("giriş: tek tip hata", await page.getByText("E-posta veya parola hatalı.").count());
  await page.locator('input[autocomplete$="password"]').first().fill("dogruparola123");
  await page.getByRole("button", { name: "Giriş yap" }).last().click();
  await page.waitForTimeout(1000);
  ok("giriş: panel seçimi", await page.getByText("Hangi panele gireceksin?").count());
  await page.getByRole("button", { name: /^Koç/ }).click();
  ok("giriş: koç için MFA", await page.getByText("İki aşamalı doğrulama").count());
  await page.getByLabel(/kod/i).first().fill("123456");
  await page.getByRole("button", { name: "Doğrula" }).click();
  await page.waitForURL(/\/koc\/?$/, { timeout: 15000 }).catch(() => {});
  ok("MFA → koç paneli", /\/koc\/?$/.test(page.url()), page.url());

  // 6) Erişim yardımı
  await page.goto(B + "/giris", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Hesabıma erişemiyorum" }).click();
  await page.getByRole("textbox", { name: "Hesabının e-posta adresi" }).fill("x@example.com");
  await page.getByRole("button", { name: "Devam et" }).click();
  ok("erişim yardımı: hesap varlığını sızdırmayan yanıt", await page.getByText("Bu adrese ait bir hesap varsa").count());

  // 7) Davet
  await page.goto(B + "/davet", { waitUntil: "networkidle" });
  await page.getByLabel("Bağlantı kodu").fill("ZZZZ-ZZZZ-ZZ");
  await page.getByRole("button", { name: "Daveti görüntüle" }).click();
  ok("davet: geçersiz kod tek tip hata", await page.getByText("Bu kod kullanılamıyor").count());
  await page.getByLabel("Bağlantı kodu").fill("k7qm4xpt29");
  await page.getByRole("button", { name: "Daveti görüntüle" }).click();
  ok("davet: kapsam ekranı", await page.getByText("Selin Demir seninle çalışmak istiyor").count());
  const temel = page.getByRole("switch", { name: "Temel profil" });
  ok("davet: temel profil kilitli", await temel.isDisabled());
  await page.getByRole("switch", { name: "Gün sonu notları" }).click();
  ok("davet: özet güncellenir", await page.getByText(/gün sonu notları\./).count());
  await page.getByRole("button", { name: "Kabul et ve veli onayına gönder" }).click();
  await page.waitForTimeout(900);
  ok("davet: veli onayı bekleniyor", await page.getByText("velinin onayını bekliyor").count());

  // 8) Koç kaydı → doğrulama → MFA → kurtarma kodları → koç paneli
  await page.goto(B + "/kayit/koc", { waitUntil: "networkidle" });
  await page.getByLabel("Ad soyad").fill("Ece Koç");
  await page.getByRole("textbox", { name: "E-posta" }).fill("ece@example.com");
  await page.locator('input[autocomplete$="password"]').first().fill("uzun ve guvenli parola");
  await page.getByRole("checkbox", { name: "18 yaşından büyüğüm." }).click();
  await page.getByRole("checkbox", { name: /Aydınlatma metnini/ }).click();
  await page.getByRole("checkbox", { name: /Kullanım koşullarını/ }).click();
  await page.getByRole("button", { name: "Hesabı oluştur" }).click();
  await page.waitForURL(/dogrulama/, { timeout: 8000 }).catch(() => {});
  await page.getByLabel(/kod/i).first().fill("123456");
  await page.getByRole("button", { name: /Doğrula/ }).first().click();
  await page.getByText("E-postan doğrulandı").waitFor();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.waitForURL(/iki-asamali/, { timeout: 15000 }).catch(() => {});
  await page.getByText("İki aşamalı doğrulamayı kur").waitFor({ timeout: 15000 }).catch(() => {});
  ok("koç kaydı → MFA kurulumu", page.url().includes("/iki-asamali"), page.url());
  await page.getByLabel(/kod/i).first().fill("123456");
  await page.getByRole("button", { name: /Doğrula|Etkinleştir|Devam/ }).first().click();
  await page.waitForTimeout(500);
  ok("MFA: kurtarma kodları", await page.getByText("Kurtarma kodlarını sakla").count());
  ok("MFA: kodlar kaydedilmeden devam edilemez", await page.getByRole("button", { name: /Koç paneline|Panele|Devam/ }).last().isDisabled());
  await page.getByRole("checkbox", { name: "Kodları güvenli bir yere kaydettim." }).click();
  await page.getByRole("button", { name: /Koç paneline|Panele|Devam/ }).last().click();
  await page.waitForURL(/\/koc\/?$/, { timeout: 15000 }).catch(() => {});
  ok("MFA kurulumu → koç paneli", /\/koc\/?$/.test(page.url()), page.url());

  // 9) Otomatik koç ataması, koç tarafı: örnek koçta “Öğrenci arıyorum” açık başlar ve bugün bir öğrenci atanmıştır.
  await page.goto(B + "/koc", { waitUntil: "networkidle" });
  ok("koç: “Yeni öğrenci atandı” uyarısı", (await page.getByText("Yeni öğrenci atandı").count()) > 0 && (await page.getByText(/Sude Ersoy \(11\. sınıf, Sayısal\) koç istedi/).count()) > 0);
  await page.getByRole("button", { name: /^Kapat: Sude Ersoy/ }).click();
  ok("koç: atama uyarısı kapatılır", (await page.getByText("Yeni öğrenci atandı").count()) === 0);
  await page.goto(B + "/koc/davetler", { waitUntil: "networkidle" });
  const seeking = page.getByRole("switch", { name: "Öğrenci arıyorum" });
  ok("davetler: “Öğrenci arıyorum” açık başlar", (await seeking.getAttribute("aria-checked")) === "true");
  await seeking.click();
  ok("davetler: “Öğrenci arıyorum” kapatılır", (await seeking.getAttribute("aria-checked")) === "false" && (await page.getByText("Öğrenci arıyorum kapalı").count()) > 0);
  await page.goto(B + "/koc/ogrenciler/sude", { waitUntil: "networkidle" });
  ok("öğrenci ayrıntısı: “Sistem atadı” ve veli onayı", (await page.getByText("Sistem atadı").count()) > 0 && (await page.getByText(/sistem seni atadı/).count()) > 0);

  } catch (e) { results.push({ name: "DURDU: " + e.message.split("\n")[0] + " @ " + page.url(), pass: false }); await page.screenshot({ path: "akis-hatasi.png" }); }
  await browser.close();
  for (const r of results) console.log(`${r.pass ? "GEÇTİ " : "KALDI "} ${r.name}${r.extra && !r.pass ? "  (" + r.extra + ")" : ""}`);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} geçti; konsol hataları: ${errors.length}`);
  errors.slice(0, 5).forEach((e) => console.log("  ! " + e));
  // Çıkış kodu: bir denetim kaldıysa ya da konsol hatası varsa 1 (run-all.mjs durumu çıkış kodundan okur).
  const failed = results.some((r) => !r.pass) || errors.length > 0;
  console.log(`SONUÇ: ${failed ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = failed ? 1 : 0;
})();
