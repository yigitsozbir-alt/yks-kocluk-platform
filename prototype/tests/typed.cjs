// Önizleme — "yazdıkların kaydedilmez" sözünün denetimi.
// Formlara işaretli değerler yazar (ad, e-posta, parola, davet kodu, serbest metin), akışları sonuna kadar yürütür ve
// tarayıcıdan çıkan HER isteği (adres, gövde, başlıklar), adres çubuğunu, çerezleri ve tarayıcı depolamasını işaret için tarar.
// Beklenen: yazılan hiçbir değer tarayıcıdan çıkmaz; site dışına istek yok; GET dışında istek yok; çerez yok.
// Kullanım: node tests/typed.cjs [çıktı.json]      (STATIK=1: statik çıktı, adresler sonda / ile)
const { engine, contextOptions } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");
const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const out = process.argv[2];
const ROUTES = eval(fs.readFileSync(path.join(__dirname, "crawl.cjs"), "utf8").match(/const ROUTES = (\[[\s\S]*?\]);/)[1]).filter((r) => r !== "/olmayan-sayfa");

const MARK = "isaretci"; // ad, e-posta, parola ve serbest metin
const EMAIL = "isaretci.kisi@example.com";
const CODE = "QZ9X-QZ9X-QZ"; // geçerli biçimde, örnek kod olmayan davet kodu
const CODE_MARK = "qz9x";
const DEMO_CODE = "K7QM-4XPT-29";
const dec = (s) => {
  try {
    return decodeURIComponent(String(s).replace(/\+/g, " "));
  } catch {
    return String(s);
  }
};
const has = (s) => {
  if (!s) return false;
  const a = String(s).toLowerCase();
  const b = dec(s).toLowerCase();
  return a.includes(MARK) || b.includes(MARK) || a.includes(CODE_MARK) || b.includes(CODE_MARK);
};
const canon = (r) => {
  if (!STATIK) return r;
  const [p, q] = r.split("?");
  return (p.endsWith("/") ? p : p + "/") + (q ? "?" + q : "");
};
const rel = (u) => u.replace(B, "") || "/";

(async () => {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: 390, height: 844 }, colorScheme: "light" }));
  const reqs = [];
  const bar = new Set();
  ctx.on("request", (r) => {
    const rec = { m: r.method(), u: r.url(), body: r.postData() || "", nav: r.isNavigationRequest(), headers: "" };
    reqs.push(rec);
    r.allHeaders().then((h) => (rec.headers = JSON.stringify(h)), () => {});
  });
  const page = await ctx.newPage();
  page.on("framenavigated", (f) => f === page.mainFrame() && bar.add(f.url()));
  const results = [];
  const ok = (name, pass, detail) => {
    results.push({ name, pass: !!pass, detail: detail || "" });
    console.log(`${pass ? "  ✓" : "  ✗"} ${name}${pass ? "" : " — " + (detail || "")}`);
  };
  /** İstemci içi geçişte adres, yeni ekranın çiziminden önce değişebilir; görünmesini bekler. */
  const seen = (loc) => loc.first().waitFor({ state: "visible", timeout: 6000 }).then(() => true, () => false);
  const step = async (name, fn) => {
    try {
      await fn();
      return true;
    } catch (e) {
      ok(name, false, e.message.split("\n")[0].slice(0, 160));
      return false;
    }
  };

  // --- A) Öğrenci kaydı → doğrulama → yenile → devam -------------------------------------------
  console.log("A) Öğrenci kaydı (işaretli ad, e-posta, parola)");
  const registered = await step("öğrenci kaydı tamamlanır", async () => {
    await page.goto(B + canon("/kayit/ogrenci"), { waitUntil: "networkidle" });
    await page.getByLabel("Doğum ayı").click();
    await page.getByRole("option", { name: "Mart" }).click();
    await page.getByLabel("Doğum yılı").click();
    await page.getByRole("option", { name: "2005" }).click();
    await page.getByRole("button", { name: "Devam et" }).click();
    await page.getByLabel("Görünen ad").fill("IsaretciAd");
    await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
    await page.locator('input[autocomplete$="password"]').first().fill("isaretci parola cumlesi dokuz");
    await page.getByRole("checkbox", { name: /Aydınlatma metnini/ }).click();
    await page.getByRole("checkbox", { name: /Kullanım koşullarını/ }).click();
    await page.getByRole("button", { name: "Hesabı oluştur" }).click();
    await page.waitForURL(/dogrulama/, { timeout: 8000 });
    await page.waitForLoadState("networkidle");
  });
  if (registered) {
    ok("kayıt → doğrulama: adreste yazılan e-posta yok", !has(page.url()), rel(page.url()));
    ok("doğrulama ekranı adresi maskeli gösterir (bellekten)", await seen(page.getByText("i***@example.com")), "maskeli adres görünmüyor");
    await page.reload({ waitUntil: "networkidle" });
    ok("yenileme sonrası adres bellekte kalmaz", (await seen(page.getByText("E-posta adresine 6 haneli bir kod gönderdik"))) && (await page.getByText("i***@example.com").count()) === 0, "yenilemeden sonra adres hâlâ görünüyor ya da genel metin yok");
    await step("doğrulama kodu ve devam", async () => {
      await page.getByLabel(/kod/i).first().fill("123456");
      await page.getByRole("button", { name: /Doğrula/ }).first().click();
      await page.getByText("E-postan doğrulandı").waitFor({ timeout: 8000 });
      await page.getByRole("button", { name: "Devam et" }).click();
      await page.waitForURL(/baslangic/, { timeout: 15000 });
      await page.waitForLoadState("networkidle");
    });
  }

  // --- B) Koç, kurum, veli kaydı: doğrulama adresinde e-posta olmamalı --------------------------
  console.log("B) Koç, kurum ve veli kaydı");
  const account = async (extra) => {
    if (extra) await extra();
    await page.getByLabel("Ad soyad").fill("IsaretciAd Soyad");
    await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
    await page.locator('input[autocomplete$="password"]').first().fill("isaretci parola cumlesi dokuz");
    await page.getByRole("checkbox", { name: /18 yaşından büyüğüm/ }).click();
    await page.getByRole("checkbox", { name: /Aydınlatma metnini/ }).click();
    await page.getByRole("checkbox", { name: /Kullanım koşullarını/ }).click();
    await page.getByRole("button", { name: "Hesabı oluştur" }).click();
    await page.waitForURL(/dogrulama/, { timeout: 8000 });
  };
  const FLOWS = [
    ["/kayit/koc", "koç", null],
    ["/kayit/kurum", "kurum", () => page.getByLabel("Kurum adı").fill("Isaretci Kurum")],
    ["/kayit/veli", "veli", async () => {
      await page.getByLabel("Davet veya bağlantı kodu").fill(CODE);
      await page.getByLabel("Öğrenciye yakınlığınız").click();
      await page.getByRole("option", { name: "Anne" }).click();
      await page.getByRole("button", { name: "Devam et" }).click();
    }],
  ];
  for (const [route, label, extra] of FLOWS) {
    const done = await step(`${label} kaydı tamamlanır`, async () => {
      await page.goto(B + canon(route), { waitUntil: "networkidle" });
      await account(extra);
    });
    if (!done) continue;
    ok(`${label} kaydı → doğrulama: adreste yazılan değer yok`, !has(page.url()), rel(page.url()));
    ok(`${label} kaydı: doğrulama ekranı adresi maskeli gösterir`, await seen(page.getByText("i***@example.com")), "maskeli adres görünmüyor");
  }

  // --- C) Giriş --------------------------------------------------------------------------------
  console.log("C) Giriş (işaretli e-posta ve parola)");
  await step("giriş formu gönderilir", async () => {
    await page.goto(B + canon("/giris"), { waitUntil: "networkidle" });
    await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
    await page.locator('input[autocomplete$="password"]').first().fill("isaretci-parola-123");
    await page.getByRole("button", { name: "Giriş yap" }).last().click();
    await page.waitForTimeout(1500);
  });
  ok("giriş: adreste yazılan değer yok", !has(page.url()), rel(page.url()));

  // --- D) Davet kodu: yazılan kod adrese eklenmez, bellekte taşınır ------------------------------
  console.log("D) Davet kodu (Koçlarım → Koç kodu ile bağlan)");
  for (const [code, label] of [[CODE, "geçersiz kod"], [DEMO_CODE, "örnek kod"]]) {
    const sent = await step(`${label}: form gönderilir`, async () => {
      await page.goto(B + canon("/ogrenci/koclarim"), { waitUntil: "networkidle" });
      const field = page.getByLabel("Bağlantı kodu");
      await field.fill(code);
      await field.press("Enter");
      await page.waitForURL(/\/davet\/?$/, { timeout: 8000 });
    });
    if (!sent) continue;
    ok(`${label}: adreste kod yok`, !/kod=/.test(page.url()) && !has(page.url()), rel(page.url()));
    if (code === CODE) ok("geçersiz kod: davet ekranı kodu bellekten aldı (hata gösterildi)", await seen(page.getByText("Bu kod kullanılamıyor")), "hata başlığı yok");
    else ok("örnek kod: davet özeti açıldı", await seen(page.getByText("seninle çalışmak istiyor")), "davet özeti yok");
  }
  await step("davet ekranı açılır", async () => {
    await page.goto(B + canon("/davet"), { waitUntil: "networkidle" });
    const v = await page.getByLabel(/kod/i).first().inputValue();
    ok("davet ekranı yeniden açılınca kod bellekte kalmamış", v === "", "alan dolu: " + v);
  });

  // --- F) Hesap ayarları: parola değiştirme ve hesap silme pencereleri (dört rol) ------------------
  // Denetim 6.10: parola hiçbir yere yazılmaz, gönderilmez; parola alanları varsayılan olarak gizli yazılır.
  console.log("F) Hesap ayarları: parola değiştirme ve hesap silme pencereleri (işaretli değerler)");
  const ACCOUNTS = [
    ["/ogrenci/hesap", "öğrenci", "/ogrenci/gizlilik"],
    ["/koc/hesap", "koç", "/koc/hesap"],
    ["/kurum/hesap", "kurum yöneticisi", null], // tek sahip: silme penceresinde yazı alanı yok (engel)
    ["/veli/hesap", "veli", "/veli/hesap"],
  ];
  for (const [route, label, deleteRoute] of ACCOUNTS) {
    await step(`${label}: parola değiştirme penceresi`, async () => {
      await page.goto(B + canon(route), { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Parolayı değiştir" }).click();
      const dlg = page.getByRole("dialog");
      await dlg.waitFor({ timeout: 5000 });
      const pw = dlg.locator("input");
      const types = await pw.evaluateAll((els) => els.map((e) => e.type));
      ok(`${label}: parola alanları gizli yazılır (type=password)`, types.length === 2 && types.every((t) => t === "password"), types.join(","));
      await pw.nth(0).fill("isaretci-eski-parola");
      await pw.nth(1).fill("isaretci yeni parola cumlesi");
      await dlg.getByRole("button", { name: "Değiştir", exact: true }).click();
      await dlg.waitFor({ state: "hidden", timeout: 5000 }).catch(() => page.keyboard.press("Escape"));
      const after = await page.evaluate(() => document.body.innerText.toLowerCase().includes("isaretci"));
      ok(`${label}: pencere kapanınca yazılan parola sayfada kalmaz`, !after, "sayfada işaret bulundu");
    });
    if (!deleteRoute) continue;
    await step(`${label}: hesap silme penceresi`, async () => {
      await page.goto(B + canon(deleteRoute), { waitUntil: "networkidle" });
      await page.locator("[data-rights-delete=open]").click();
      const dlg = page.getByRole("dialog");
      await dlg.waitFor({ timeout: 5000 });
      await dlg.getByRole("textbox").fill("Isaretci onay");
      await dlg.locator("[data-rights-confirm]").click(); // "SİL" yazılmadığı için talep başlamaz
      await page.waitForTimeout(300);
      ok(`${label}: yanlış onay metniyle silme talebi başlamaz`, (await page.locator("[data-rights-pending]").count()) === 0 && (await dlg.isVisible()), "talep başladı ya da pencere kapandı");
      await page.keyboard.press("Escape");
    });
  }

  // --- E) Bütün sayfalar: görünür alanları işaretle doldur, Enter'a bas ---------------------------
  console.log(`E) ${ROUTES.length} adres: görünür metin alanlarını işaretle doldur, Enter'a bas`);
  let filled = 0;
  let pagesWithInputs = 0;
  for (const r of ROUTES) {
    await step(`${r} açılır`, async () => {
      const res = await page.goto(B + canon(r), { waitUntil: "networkidle" });
      if (!res || res.status() >= 400) throw new Error("durum " + (res && res.status()));
      const inputs = page.locator("input:visible:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file]):not([disabled]):not([readonly]), textarea:visible:not([disabled]):not([readonly])");
      const n = Math.min(await inputs.count(), 8);
      for (let i = 0; i < n; i++) {
        const el = inputs.nth(i);
        const type = (await el.getAttribute("type").catch(() => null)) || "text";
        const done = await el.fill(type === "email" ? EMAIL : type === "number" ? "7" : type === "date" ? "2026-12-10" : type === "time" ? "10:30" : "Isaretci metin 42", { timeout: 2000 }).then(() => true, () => false);
        if (done) filled++;
      }
      if (n) {
        pagesWithInputs++;
        await inputs.nth(n - 1).press("Enter", { timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(400);
      }
    });
  }
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(500);

  // --- Sonuç ------------------------------------------------------------------------------------
  const store = await page.evaluate(() => ({ ls: Object.fromEntries(Object.entries(localStorage)), ss: Object.fromEntries(Object.entries(sessionStorage)) }));
  const cookies = await ctx.cookies();
  const ext = reqs.filter((r) => !r.u.startsWith(B + "/") && r.u !== B && !r.u.startsWith("data:") && !r.u.startsWith("blob:"));
  const nonGet = reqs.filter((r) => r.m !== "GET");
  const withBody = reqs.filter((r) => r.body);
  const marked = reqs.filter((r) => has(r.u) || has(r.body) || has(r.headers));
  const barMarked = [...bar].filter(has);

  console.log("\nÖZET");
  console.log(`doldurulan alan: ${filled} (${pagesWithInputs} sayfada) · toplam istek: ${reqs.length}`);
  ok("yazılan değeri taşıyan istek yok (adres, gövde, başlıklar)", marked.length === 0, marked.slice(0, 6).map((r) => `${r.m} ${r.nav ? "[gezinme]" : "[alt istek]"} ${rel(r.u).slice(0, 140)}`).join(" | "));
  ok("adres çubuğunda yazılan değer hiç görünmedi", barMarked.length === 0, barMarked.slice(0, 4).map(rel).join(" | "));
  ok("site dışına istek yok", ext.length === 0, [...new Set(ext.map((r) => new URL(r.u).host))].join(", "));
  ok("GET dışında istek yok", nonGet.length === 0, nonGet.slice(0, 4).map((r) => `${r.m} ${rel(r.u)}`).join(" | "));
  ok("gövdeli istek yok", withBody.length === 0, String(withBody.length));
  ok("çerez yok", cookies.length === 0, cookies.map((c) => c.name).join(", "));
  ok("tarayıcı depolamasında yazılan değer yok", !has(JSON.stringify(store)), JSON.stringify(store).slice(0, 200));
  console.log(`localStorage anahtarları: ${JSON.stringify(Object.keys(store.ls))} · sessionStorage anahtarları: ${JSON.stringify(Object.keys(store.ss))}`);

  await browser.close();
  const failed = results.filter((x) => !x.pass);
  if (out) fs.writeFileSync(out, JSON.stringify({ base: B, statik: STATIK, requests: reqs.length, filled, pagesWithInputs, external: ext.length, nonGet: nonGet.length, withBody: withBody.length, marked: marked.map((r) => ({ m: r.m, nav: r.nav, u: rel(r.u) })), cookies: cookies.length, storageKeys: { ls: Object.keys(store.ls), ss: Object.keys(store.ss) }, results }, null, 2));
  console.log(`\n${results.length - failed.length}/${results.length} denetim geçti`);
  console.log(`SONUÇ: ${failed.length ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
