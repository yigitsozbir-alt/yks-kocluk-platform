// Faz 1.1 akışları: görev ayrıntısı ve görev ekleme, koç listesi (100 öğrenci, tablo, sıralama, sayfalama, seçim,
// toplu mesaj), öğrenci ayrıntısı, kurum (davet, koç sınırı, koç atama, isimsiz rapor), veli (erişim uyarısı).
// Kullanım: BASE_URL=http://localhost:3100 node tests/flows-1.1.cjs
const { engine } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const B = process.env.BASE_URL || "http://localhost:3000";
const results = [];
const ok = (name, cond, extra = "") => results.push({ name, pass: !!cond, extra });

(async () => {
  const browser = await engine.launch();
  const errors = [];
  const newPage = async (w = 1440, h = 900) => {
    const p = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
    return p;
  };
  const focusInvalid = (p) => p.evaluate(() => document.activeElement?.getAttribute("aria-invalid") === "true");

  try {
    /* ---------- Palet karşılaştırması (Faz 1.2'den beri karar kaydı: A seçildi) ---------- */
    let p = await newPage();
    await p.goto(B + "/tasarim/renkler", { waitUntil: "domcontentloaded" });
    await p.getByRole("heading", { name: "Renk kimliği karşılaştırması" }).waitFor();
    ok("palet: karar kaydı uyarısı (A — Premium Indigo)", await p.getByText("Karar verildi: A — Premium Indigo").count());
    await p.waitForFunction(() => document.querySelectorAll("main iframe").length >= 6, null, { timeout: 10000 }).catch(() => {});
    ok("palet: 3 aday × 2 tema çerçeve", (await p.locator("main iframe").count()) === 6);
    await p.goto(B + "/ogrenci?palet=b", { waitUntil: "networkidle" });
    ok("palet: ?palet= yalnızca o sekmeye uygulanır", (await p.evaluate(() => document.documentElement.dataset.palette)) === "b");
    await p.goto(B + "/ogrenci", { waitUntil: "networkidle" });
    ok("palet: varsayılan görünümde palet özniteliği yok", (await p.evaluate(() => document.documentElement.dataset.palette)) === undefined);
    ok("palet: varsayılan marka A — Premium Indigo (#4c51d6)", (await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--action-primary").trim().toLowerCase())) === "#4c51d6");
    ok("palet: tercih kalıcı kaydedilmez", (await p.evaluate(() => JSON.stringify(localStorage))).includes("palet") === false);

    /* ---------- Plan: görev ayrıntısı ve ekleme ---------- */
    await p.goto(B + "/ogrenci/plan", { waitUntil: "networkidle" });
    await p.locator("main li button").filter({ hasText: /soru|dk/ }).first().click();
    let dlg = p.getByRole("dialog");
    ok("plan: görev ayrıntısı açılır", await dlg.count());
    ok("plan: kaynak (koç/kendi) yazılı", (await dlg.getByText(/Koçun atadı|Kendi görevin/).count()) > 0);
    await p.keyboard.press("Escape");
    await p.getByRole("button", { name: "Görev ekle" }).first().click();
    dlg = p.getByRole("dialog");
    // Faz 1.3: panel bir React geçişiyle açılır (tıklamayla aynı görevde değil, birkaç ms sonra). Başlık beklenir.
    ok("ekleme: form açılır", await dlg.getByRole("heading", { name: "Görev ekle" }).waitFor({ timeout: 5000 }).then(() => 1, () => 0));
    await dlg.getByRole("textbox", { name: "Süre (dk)", exact: true }).fill("");
    await dlg.getByRole("button", { name: "Ekle", exact: true }).click();
    await p.waitForTimeout(150);
    ok("ekleme: hata özeti", await dlg.getByText(/alanı düzeltmen gerekiyor/).count());
    ok("ekleme: ilk hatalı alana odak", await focusInvalid(p));
    await dlg.getByRole("textbox", { name: "Konu", exact: true }).fill("Faz 1.1 test konusu");
    await dlg.getByRole("textbox", { name: "Süre (dk)", exact: true }).fill("30");
    const q = dlg.getByRole("textbox", { name: "Soru sayısı", exact: true });
    if (await q.count()) await q.fill("20");
    await dlg.getByRole("button", { name: "Ekle", exact: true }).click();
    await p.waitForTimeout(300);
    ok("ekleme: kaydedilir ve plana düşer", (await p.getByRole("main").getByText("Faz 1.1 test konusu").count()) > 0);

    /* ---------- Koç: 100 öğrenci ---------- */
    p = await newPage();
    await p.goto(B + "/koc", { waitUntil: "networkidle" });
    await p.getByRole("radio", { name: "100 öğrenci" }).click();
    ok("koç: 100 öğrencilik örnek", await p.getByText("100 öğrenci (99 Kavşak Eğitim, 1 bireysel)").count());
    await p.getByRole("radio", { name: "Tablo" }).click();
    const table = p.getByRole("region", { name: "Öğrenci tablosu" });
    ok("koç: sayfada 25 satır", (await table.locator("tbody tr").count()) === 25);
    await p.getByRole("button", { name: "Sayfa 4" }).click();
    ok("koç: son sayfa 76–100", await p.getByText("76–100 / 100").count());
    await table.getByRole("button", { name: /^Öğrenci/ }).click();
    const names = await table.locator("tbody tr td:nth-child(2) a > span:last-child").allInnerTexts();
    ok("koç: ada göre sıralı", JSON.stringify(names) === JSON.stringify([...names].sort((a, b) => a.localeCompare(b, "tr"))));
    ok("koç: aria-sort", (await table.locator('th[aria-sort="ascending"]').count()) === 1);
    // WCAG 2.5.8: sıralama düğmeleri en az 24 px; onay kutularının görünmez tıklama payıyla etkin alanı en az 24 px
    const tgt = await table.evaluate((reg) => {
      const sortMin = Math.min(...[...reg.querySelectorAll("th button:not([role=checkbox])")].map((b) => b.getBoundingClientRect().height));
      const cb = reg.querySelector("tbody [role=checkbox]");
      const r = cb.getBoundingClientRect();
      const a = getComputedStyle(cb, "::after");
      const hit = Math.min(r.width - parseFloat(a.left) - parseFloat(a.right), r.height - parseFloat(a.top) - parseFloat(a.bottom));
      return { sortMin, hit: a.content === "none" ? r.width : hit };
    });
    ok("koç: tablo hedefleri ≥ 24 px", tgt.sortMin >= 24 && tgt.hit >= 24, `sıralama ${tgt.sortMin}px, onay kutusu ${tgt.hit}px`);
    await p.getByRole("checkbox", { name: "Bu sayfadaki tüm öğrencileri seç" }).click();
    await p.getByRole("button", { name: /Filtreye uyan 100/ }).click();
    ok("koç: tümü seçilir", await p.getByText("100 öğrenci seçildi").count());
    await p.getByRole("button", { name: "Toplu mesaj" }).click();
    dlg = p.getByRole("dialog");
    ok("toplu mesaj: atlananlar belirtilir", await dlg.getByText(/atlanacak/).count());
    await dlg.getByRole("button", { name: /öğrenciye gönder/ }).click();
    ok("toplu mesaj: boş mesaj hatası", await dlg.getByText("Mesaj boş olamaz.").count());
    await dlg.getByRole("textbox").fill("Cumartesi denemesini girmeyi unutmayın.");
    await dlg.getByRole("button", { name: /öğrenciye gönder/ }).click();
    await p.waitForTimeout(300);
    ok("toplu mesaj: gönderildi bildirimi", await p.getByText(/öğrenciye mesaj gönderildi/).count());
    await p.getByRole("searchbox", { name: "Öğrenci ara" }).fill("zzzz");
    ok("koç: boş durum", await p.getByText("Bu ölçütlere uyan öğrenci yok").count());

    /* ---------- Koç: öğrenci ayrıntısı ---------- */
    p = await newPage();
    await p.goto(B + "/koc/ogrenciler/elif", { waitUntil: "networkidle" });
    ok("ayrıntı: akademik özet", await p.getByRole("definition").filter({ hasText: "83,75" }).count());
    ok("ayrıntı: net gelişimi", await p.getByRole("heading", { name: "Net gelişimi" }).count());
    ok("ayrıntı: görmediğin bilgiler", await p.getByRole("heading", { name: "Görmediğin bilgiler" }).count());
    await p.goto(B + "/koc/ogrenciler/ornek-005", { waitUntil: "networkidle" });
    ok("ayrıntı: ölçek dışı öğrenci ipucu", await p.getByRole("button", { name: "100 öğrencilik örneği aç" }).count());

    /* ---------- Kurum ---------- */
    p = await newPage();
    await p.goto(B + "/kurum/davetler", { waitUntil: "networkidle" });
    await p.getByRole("button", { name: "Öğrenci davet et" }).click();
    dlg = p.getByRole("dialog");
    await dlg.getByRole("button", { name: "Davet gönder" }).click();
    ok("kurum davet: hata özeti", await dlg.getByText("2 alanı düzeltin").count());
    ok("kurum davet: ilk hatalı alana odak", await focusInvalid(p));
    await dlg.getByLabel("Öğrencinin adı").fill("Test Öğrenci");
    await dlg.getByLabel("E-posta").fill("test@example.com");
    await dlg.getByRole("button", { name: "Davet gönder" }).click();
    await p.waitForTimeout(300);
    ok("kurum davet: listede", (await p.getByRole("tabpanel").getByText("Test Öğrenci", { exact: true }).count()) === 1);
    ok("kurum davet: fiyat gösterilmez", !/₺|TL\b/.test(await p.getByRole("main").innerText()));
    await p.goto(B + "/kurum/koclar", { waitUntil: "networkidle" });
    await p.getByRole("button", { name: /Sınır.*Tolga Arı/ }).first().click();
    dlg = p.getByRole("dialog");
    await dlg.getByRole("button", { name: "Kaydet" }).click();
    ok("koç sınırı: doğrulama", await dlg.getByText("1 ile 200 arasında bir tam sayı yazın.").count());
    await dlg.getByLabel("En çok öğrenci").fill("10");
    await dlg.getByRole("button", { name: "Kaydet" }).click();
    ok("koç sınırı: aşım gösterilir", (await p.getByText("17 / 10 · sınır aşıldı").count()) > 0);
    await p.getByRole("button", { name: /Koç ata.*Alp Demirtaş/ }).click();
    await p.getByRole("dialog").getByRole("button", { name: "Ata" }).click();
    await p.waitForTimeout(300);
    ok("koç atama: bekleyen azalır", await p.getByText("Koç ataması bekleyenler (2)").count());
    await p.goto(B + "/kurum/raporlar", { waitUntil: "networkidle" });
    await p.getByRole("radio", { name: "Sınıf × alan" }).click();
    ok("rapor: küçük gruplar gizlenir", (await p.getByRole("region", { name: "Grup raporu" }).getByText(/Gizlendi/).count()) > 0);
    ok("rapor: öğrenci adı yok", !/Elif|Aksoy|Nehir|Taylan/.test(await p.getByRole("main").innerText()));
    p = await newPage(390, 844);
    await p.goto(B + "/kurum/daha-fazla", { waitUntil: "networkidle" });
    const more = p.getByRole("main");
    const missing = [];
    for (const n of ["Koçlar", "Raporlar", "Üyeler ve roller", "İlişkiler", "Faturalama", "Ayarlar"])
      if (!(await more.getByRole("link", { name: new RegExp(n) }).count())) missing.push(n);
    ok("kurum mobil: Daha fazla menüsü eksiksiz", missing.length === 0, missing.join(", "));
    ok("kurum mobil: alt gezinmede Davetler", await p.getByRole("navigation").getByRole("link", { name: /Davetler/ }).count());

    /* ---------- Veli ---------- */
    p = await newPage(390, 844);
    for (const r of ["/veli", "/veli/onaylar", "/veli/faturalama"]) {
      await p.goto(B + r, { waitUntil: "networkidle" });
      ok(`veli ${r}: erişim denetimi uyarısı`, await p.getByText("Prototip: gerçek erişim denetimi yok").count());
    }
    await p.goto(B + "/veli", { waitUntil: "networkidle" });
    const veliText = await p.getByRole("main").innerText();
    ok("veli: göremedikleri listelenir", veliText.includes("Hiçbir seviyede göremedikleriniz"));
    ok("veli: mesaj/not içeriği yok", !/Güzel ilerleme|Deneme sonrası analizleri/.test(veliText));
  } catch (e) {
    ok("akış tamamlandı", false, String(e).slice(0, 300));
  }
  ok("konsol/sayfa hatası yok", errors.length === 0, errors.slice(0, 3).join(" | "));
  await browser.close();
  for (const r of results) console.log(r.pass ? "✓" : "✗", r.name, r.extra ? `(${r.extra})` : "");
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} geçti`);
  process.exit(failed ? 1 : 0);
})();
