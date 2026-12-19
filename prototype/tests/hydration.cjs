// Hydration testi (Faz 1.2.1 · 11 Aralık 2026: barındırma eklemesi, koyu tema açılışı ve erken yazma denetimleri).
// Production derlemesine karşı çalışır: BASE_URL=http://localhost:3100 node tests/hydration.cjs [çıktı.json]
//
// Neyi sınar?
// 1) Statik denetim (her rotanın sunucu HTML'i):
//    a) RSC yükünde "use client" modülünden sunucu bileşenine bileşen olmayan bir değer (ör. BÜYÜK_HARF sabit) istemci
//       referansı olarak geçiyor mu? Erken <script> içeriği düz metin mi, yoksa yüklenmesi gereken bir modül referansı mı?
//       Faz 1.2'deki aralıklı React #418 hatasının kökü buydu (Faz 1.2.1).
//    b) Kök düzende <head> öğesi YOK ve kök düzeyde React ağacının içinde erken <script> YOK. React, <head> içindeki
//       sıralı çocukları devralırken barındırmanın araya eklediği metin düğümünü atlayamaz → #418.
//    c) Erken betikler (tema → ?palet= → ?tani=1) HTML'in <head> bölümünde, bu sırayla ve React ağacının DIŞINDA
//       (src/app/early-scripts.tsx) duruyor; tema ön betiği, tema kitaplığının <body> içindeki betiğiyle aynı anahtarı okuyor.
// 2) Dinamik deneme: aynı sayfalar dört ağ senaryosunda tekrar tekrar yüklenir; her konsol/sayfa hatası sayılır:
//    - normal: ağa dokunulmaz;
//    - gec-yerlesim: /_next/static/chunks/app/ altındaki (layout + sayfa) JS parçaları 300 ms geciktirilir, yani
//      hydration bu parçalar gelmeden başlar (yük altındaki sunucuda kendiliğinden oluşan durum);
//    - karisik: webpack çalışma zamanı dışındaki tüm JS parçalarına URL'ye bağlı, tekrarlanabilir 0–400 ms gecikme verilir
//      (parçaların sırası karışık gelir);
//    - barindirma: barındırmanın HTML'e yaptığı eklemenin taklidi. Netlify (Aralık 2026) her sayfada <head> içine, ilk
//      <meta charSet> etiketinden hemen sonra bir satır sonu + yorum ekliyor; aynı ekleme burada belgeye yapılır.
//    Her yüklemede hata sayımına ek olarak kökün istemcide yeniden çizilmesinin görünür belirtileri de ölçülür:
//    - koyu temada <html> üzerindeki "dark" sınıfı bir kez konduktan sonra kayboluyor mu (açık renk parlaması),
//    - koyu temada, ilk kare dahil herhangi bir karede gövde açık renkle boyanıyor mu,
//    - sayfa betiklerinden önce <html>'e konan işaret özniteliği duruyor mu? Kök istemcide yeniden çizilirse React
//      <html>'in TÜM özniteliklerini silip baştan yazar (tema sınıfı ve color-scheme de o an düşer); işaret de gider,
//    - sunucudan gelen KÖK DÜZEYİNDEKİ düğümler (gövdenin, Suspense sınırları dışındaki çocukları) yerinde mi? Değilse
//      kök istemcide baştan kurulmuştur: yazılan metin ve odak gider. (<main> bilerek ölçü alınmaz: hızlı yüklemelerde
//      sayfa bölümü, sunucu HTML'i açılmadan istemcide çizilebilir; bu hatasızdır ve kökü etkilemez.)
// 3) erken-yazma: sayfa hazır olmadan (uygulama JS'i 2 sn geciktirilir) yazılan metin korunuyor mu?
//    Beş akış, barındırma eklemesi yokken ve varken: giriş formu (e-posta → başka alana yazınca da duruyor → form
//    gönderilince boş sayılmıyor), arama alanı (değer + liste süzülmüş), imleç konumu, mesaj kutusu (textarea → Gönder etkin),
//    veli kaydındaki kod alanı (yazılanı büyük harfe çeviren alan; bu sayfanın içeriği iskeletsiz, doğrudan gövdede gelir).
//    Yazma hydration'dan önce bitmediyse akış geçersiz sayılır ve başarısız olur (sessizce geçemez).
// Ortam değişkenleri: N (tekrar, varsayılan 3), C (eşzamanlı sekme, 4), SCEN (virgüllü senaryo listesi), ONLY (virgüllü rota listesi),
// THEMES (light,dark), WIDTHS (390,1440), ERKEN_GECIKME (ms, varsayılan 2000).
const { engine } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const fs = require("fs");

const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const ROUTES = process.env.ONLY
  ? process.env.ONLY.split(",")
  : ["/", "/fiyatlandirma", "/tasarim", "/giris", "/kayit/ogrenci", "/ogrenci", "/ogrenci/plan", "/koc", "/koc/ogrenciler/elif", "/kurum", "/veli"];
const THEMES = (process.env.THEMES || "light,dark").split(",");
const WIDTHS = (process.env.WIDTHS || "390,1440").split(",").map(Number);
const N = +(process.env.N || 3);
const C = +(process.env.C || 4);
const SCEN = (process.env.SCEN || "normal,gec-yerlesim,karisik,barindirma,erken-yazma").split(",");
const EARLY_DELAY = +(process.env.ERKEN_GECIKME || 2000);

// Barındırma eklemesinin taklidi: Netlify'ın yaptığı gibi, ilk <meta charSet> etiketinin hemen ardına satır sonu + yorum.
const HOST_MARK = '<meta charSet="utf-8"/>';
const HOST_INSERT = "\n<!-- barındırma eklemesi taklidi: bu satır sonu ve yorum, barındırmanın <head> içine eklediği içeriğin yerini tutar -->";

// Tekrarlanabilir sözde rastgele gecikme (URL + tekrar no → 0–400 ms).
function jitter(url, salt) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < url.length; i++) h = Math.imul(h ^ url.charCodeAt(i), 16777619);
  return (h >>> 0) % 401;
}

// Belge yanıtlarına barındırma eklemesini uygular. Belge dışındaki istekler bir sonraki yakalayıcıya bırakılır
// (ör. parça geciktirme); bu yüzden bu yakalayıcı EN SON kaydedilmelidir. stats.inserted: eklemenin uygulandığı belge sayısı.
async function installHostInsert(page, stats) {
  await page.route(
    () => true,
    async (route) => {
      if (route.request().resourceType() !== "document") return route.fallback();
      const resp = await route.fetch({ maxRedirects: 0 });
      if (resp.status() >= 300 && resp.status() < 400) return route.fulfill({ response: resp });
      const html = await resp.text();
      if (!html.includes(HOST_MARK)) return route.fulfill({ response: resp });
      const headers = { ...resp.headers() };
      delete headers["content-encoding"];
      delete headers["content-length"];
      stats.inserted++;
      await route.fulfill({ status: resp.status(), headers, body: html.replace(HOST_MARK, HOST_MARK + HOST_INSERT) });
    },
  );
}

async function installNetwork(page, scen, salt, stats) {
  if (scen === "gec-yerlesim") {
    await page.route(/\/_next\/static\/chunks\/app\//, async (route) => {
      await new Promise((r) => setTimeout(r, 300));
      await route.continue();
    });
  } else if (scen === "karisik") {
    await page.route(/\/_next\/static\/chunks\/(?!webpack-)/, async (route) => {
      await new Promise((r) => setTimeout(r, jitter(route.request().url(), salt)));
      await route.continue();
    });
  } else if (scen === "barindirma") {
    await installHostInsert(page, stats);
  }
}

// Belge isteği yönlendirmesiz olmalı (tarayıcının izlediği yönlendirme yeniden yakalanmaz); son adres önce çözülür.
// Statik çıktıda /yol → /yol/ yönlendirmesi vardır; uygulama sunucusunda yoktur.
const finalUrlCache = new Map();
async function finalUrl(route) {
  if (!finalUrlCache.has(route)) finalUrlCache.set(route, (await fetch(B + route)).url);
  return finalUrlCache.get(route);
}

// RSC yükünü (self.__next_f.push(...)) HTML'den çıkarır.
function flightText(html) {
  let txt = "";
  for (const m of html.matchAll(/self\.__next_f\.push\((\[.*?\])\)<\/script>/g)) {
    try {
      const a = JSON.parse(m[1]);
      if (a.length > 1 && typeof a[1] === "string") txt += a[1];
    } catch {
      /* yalnızca dize parçaları gerekli */
    }
  }
  return txt;
}

// HTML'in <head> bölümündeki satır içi (src'siz) <script> içerikleri, belge sırasıyla; <head> yoksa null.
// Next'in kendi eklediği <script src …> öğeleri sayılmaz.
function inlineHeadScripts(html) {
  const m = /<head[^>]*>([\s\S]*?)<\/head>/.exec(html);
  if (!m) return null;
  const list = [];
  for (const s of m[1].matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) if (!/\ssrc=/.test(s[1])) list.push(s[2]);
  return list;
}

// Erken betikler, <head> içindeki sıralarıyla (src/app/early-scripts.tsx). "iz": betiği tanıtan parça.
const EARLY_SCRIPTS = [
  { ad: "tema", iz: /localStorage\.getItem\('([^']+)'\)/ },
  { ad: "palet (?palet=)", iz: /\.get\('palet'\)/ },
  { ad: "tanılama (?tani=1)", iz: /\.get\('tani'\)/ },
];

async function staticCheck() {
  const problems = [];
  for (const r of ROUTES) {
    const html = await (await fetch(B + r)).text();
    const txt = flightText(html);
    // İstemci referans satırları: "<id>:I[<modül>,[parçalar],"<dışa aktarım adı>"]"
    for (const line of txt.split("\n")) {
      const m = /^[0-9a-f]+:I\[\d+,\[[^\]]*\],"([^"]*)"/.exec(line);
      if (m && /^[A-Z0-9_]+$/.test(m[1]) && m[1].length > 1) problems.push(`${r}: "use client" modülünden sunucuya sabit geçiyor → ${m[1]}`);
    }
    // Kök düzen (src/app/layout.tsx): <html>'in ilk çocuğu <body> olmalı. Kök düzende bir <head> öğesi varsa içindeki
    // öğeler (ör. satır içi <script>) React tarafından <head>'in çocukları arasında SIRAYLA eşlenir; barındırma <head>
    // içine bir metin/yorum düğümü eklediğinde eşleme o düğümde durur → #418 (canlı önizlemede 11 Aralık 2026, §M).
    const root = /\["\$","html",null,\{[^\[]*"children":\[?\["\$","(head|body)",null,/.exec(txt);
    if (!root) problems.push(`${r}: RSC yükünde kök <html> bulunamadı (denetim yapılamadı)`);
    else if (root[1] === "head") problems.push(`${r}: kök düzende <head> öğesi var; içindeki öğeler sırayla eşlenir ve barındırmanın <head> içine eklediği metin/yorum hydration'ı bozar (erken betikler src/app/early-scripts.tsx ile eklenmeli)`);
    // Kök <body>'nin başında, React ağacının içinde erken betik olmamalı: hepsi React'in dışında eklenir (tek yöntem).
    const bodyStart = /\["\$","body",null,\{(?:"className":"[^"]*",)?"children":\[(.{0,2500}?)\["\$","\$L/.exec(txt);
    if (bodyStart && /"__html"|\["\$","script"/.test(bodyStart[1])) problems.push(`${r}: kök düzende React ağacının içinde erken <script> var; erken betikler React'in dışında, src/app/early-scripts.tsx ile eklenmeli`);
    // HTML'in <head> bölümü: tam olarak beklenen erken betikler, beklenen sırayla. Kök düzende <head> öğesi olmadığına
    // göre bunlar React'in çizdiği öğeler değildir (sunucu HTML'ine dışarıdan eklenmiştir) ve hydration'da eşlenmez.
    const inHead = inlineHeadScripts(html);
    if (inHead === null) problems.push(`${r}: HTML'de <head> bulunamadı (denetim yapılamadı)`);
    else {
      const wrong = EARLY_SCRIPTS.findIndex((e, i) => !inHead[i] || !e.iz.test(inHead[i]));
      if (inHead.length !== EARLY_SCRIPTS.length || wrong >= 0)
        problems.push(`${r}: <head> içinde ${EARLY_SCRIPTS.length} erken betik (${EARLY_SCRIPTS.map((e) => e.ad).join(" → ")}) bekleniyordu; ${inHead.length} satır içi <script> bulundu${wrong >= 0 ? `, ${wrong + 1}. sıradaki "${EARLY_SCRIPTS[wrong].ad}" betiği değil` : ""}`);
      // Tema ön betiği, tema kitaplığının <body> içindeki betiğiyle aynı anahtarı okumalı (yoksa iki betik çelişir).
      const key = inHead[0] ? EARLY_SCRIPTS[0].iz.exec(inHead[0]) : null;
      const lib = /\)\("class","([^"]+)","(?:system|light|dark)"/.exec(html.slice(html.indexOf("</head>")));
      if (!lib) problems.push(`${r}: tema kitaplığının <body> içindeki betiği bulunamadı (denetim güncellenmeli)`);
      else if (key && key[1] !== lib[1]) problems.push(`${r}: tema ön betiği "${key[1]}" anahtarını okuyor, tema kitaplığı "${lib[1]}" anahtarını (ikisi aynı olmalı)`);
    }
  }
  return problems;
}

// Sayfada, ilk betikten önce çalışır: kökün istemcide yeniden çizilmesinin görünür belirtilerini kaydeder.
function probe() {
  const T = (window.__hyd = { darkSet: false, darkLost: 0, frames: [], roots: new Set() });
  const checkDark = () => {
    const de = document.documentElement;
    if (!de) return;
    if (de.classList.contains("dark")) T.darkSet = true;
    else if (T.darkSet) T.darkLost++;
  };
  // Gövdenin kök düzeyindeki öğeleri (Suspense sınırları dışında kalan, React'in kök düzende devraldığı düğümler).
  // React belgeye bağlanmadan önce görülenler sunucudan gelmiştir; kök istemcide yeniden çizilirse hepsi atılır.
  const collectRoots = () => {
    if (!document.body || Object.keys(document).some((k) => k.startsWith("__reactContainer"))) return;
    let depth = 0;
    for (const n of document.body.childNodes) {
      if (n.nodeType === 8) {
        if (/^\/[$&]/.test(n.data)) depth--;
        else if (/^[$&]/.test(n.data)) depth++;
      } else if (n.nodeType === 1 && depth === 0 && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(n.nodeName) && !/^S:/.test(n.id)) T.roots.add(n);
    }
  };
  const start = () => {
    const de = document.documentElement;
    if (!de) return setTimeout(start, 0);
    // İşaret: kök istemcide yeniden çizilirse React <html>'in tüm özniteliklerini silip baştan yazar; bu da gider.
    de.setAttribute("data-hyd-isaret", "1");
    // Sınıf her değiştiğinde (aynı görev içindeki ara değerler değil, görev sonundaki durum) "dark" yerinde mi?
    new MutationObserver(checkDark).observe(de, { attributes: true, attributeFilter: ["class"] });
    checkDark();
    new MutationObserver(collectRoots).observe(de, { childList: true, subtree: true });
    collectRoots();
  };
  start();
  // Gerçekten boyanan karelerdeki gövde arka planı (yalnızca değişimler yazılır).
  const frame = () => {
    if (document.body) {
      checkDark();
      const v = getComputedStyle(document.body).backgroundColor;
      if (T.frames[T.frames.length - 1] !== v) T.frames.push(v);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Yükleme sonunda belirtileri okur. Dönen dizi boşsa belirti yoktur.
async function symptoms(page, theme) {
  const d = await page.evaluate(() => {
    const T = window.__hyd;
    if (!T) return null;
    const roots = [...T.roots];
    return { darkSet: T.darkSet, darkLost: T.darkLost, frames: T.frames, roots: roots.length, rootsLost: roots.filter((el) => !el.isConnected).length, darkNow: document.documentElement.classList.contains("dark"), mark: document.documentElement.getAttribute("data-hyd-isaret") };
  });
  const s = [];
  if (!d) return ["belirti ölçümü kurulamadı"];
  if (!d.roots) s.push("kök düzeyde izlenecek sunucu düğümü bulunamadı (yeniden çizim denetimi yapılamadı)");
  else if (d.rootsLost) s.push(`sunucudan gelen kök düğümleri atıldı (${d.rootsLost}/${d.roots}): kök istemcide baştan kuruldu`);
  if (d.mark !== "1") s.push("kök <html> öznitelikleri istemcide sıfırlandı: kök yeniden çizildi (tema sınıfı ve color-scheme o an düşer)");
  if (theme === "dark") {
    const light = (v) => {
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(v);
      return !!m && (m[4] === undefined || +m[4] > 0) && (+m[1] + +m[2] + +m[3]) / 3 > 128;
    };
    if (!d.darkSet || !d.darkNow) s.push('koyu tema uygulanmadı (<html> üzerinde "dark" yok)');
    if (d.darkLost > 0) s.push(`koyu tema sınıfı ${d.darkLost} kez kayboldu (açık renk parlaması)`);
    // İlk kare dahil: tema <head> içinde, gövde oluşmadan uygulandığı için koyu temada hiçbir kare açık renkli olmamalı.
    if (d.frames.some(light)) s.push(`koyu temada açık renkli kare boyandı (${d.frames.join(" → ")})`);
  }
  return s;
}

const isHydrated = (page, sel) => page.evaluate((s) => Object.keys(document.querySelector(s) || {}).some((k) => k.startsWith("__reactFiber")), sel);
const waitHydrated = (page, sel) => page.waitForFunction((s) => Object.keys(document.querySelector(s) || {}).some((k) => k.startsWith("__reactFiber")), sel, { timeout: 20000 });

// --- erken-yazma akışları. Her biri sorun listesi döndürür (boş = geçti). ---
const EARLY = {
  // Giriş formu: e-posta hydration'dan önce yazılır.
  giris: {
    route: "/giris",
    field: 'input[type="email"]',
    async run(page, p) {
      const TEXT = "deneme.kisi@example.com";
      const sel = this.field;
      await page.locator(sel).first().click();
      await page.keyboard.type(TEXT, { delay: 5 });
      await page.evaluate((s) => (document.querySelector(s).__erken = 1), sel);
      if (await isHydrated(page, sel)) return p.push("akış geçersiz: yazma bitmeden sayfa hazır oldu");
      await waitHydrated(page, sel);
      await page.waitForTimeout(500);
      const a = await page.evaluate((s) => { const el = document.querySelector(s); return el ? { v: el.value, same: el.__erken === 1, focus: document.activeElement === el } : null; }, sel);
      if (!a || !a.same) return p.push("e-posta alanı hydration'da yeniden kuruldu (yazılan metin ve odak gitti)");
      if (a.v !== TEXT) p.push(`hydration sonrası e-posta "${a.v}" (beklenen "${TEXT}")`);
      if (!a.focus) p.push("hydration sonrası odak e-posta alanında değil");
      await page.locator('input[type="password"]').first().click();
      await page.keyboard.type("ornek-parola-1", { delay: 5 });
      await page.waitForTimeout(300);
      const v2 = await page.inputValue(sel);
      if (v2 !== TEXT) p.push(`başka alana yazınca e-posta "${v2}" oldu (form yeniden çizilince silindi)`);
      await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
      const moved = await page.waitForFunction(() => /Hangi panele/.test((document.querySelector("h1") || {}).textContent || ""), null, { timeout: 6000 }).then(() => true, () => false);
      if (!moved) {
        const errTexts = await page.evaluate(() => [...document.querySelectorAll('[id$="-err"]')].map((e) => e.textContent.trim()));
        p.push(`form gönderilemedi: ${errTexts.length ? errTexts.join(" | ") : "sonraki adıma geçilmedi"}`);
      }
    },
  },
  // Arama alanı: değer korunmalı VE liste o değere göre süzülmüş olmalı (bileşen durumu yazılan metne eşit).
  arama: {
    route: "/koc",
    field: 'input[type="search"]',
    async run(page, p) {
      const sel = this.field;
      const count = () => page.evaluate(() => document.querySelectorAll('main a[href*="/koc/ogrenciler/"]').length);
      await page.locator(sel).first().click();
      await page.keyboard.type("eli", { delay: 5 });
      await page.evaluate((s) => (document.querySelector(s).__erken = 1), sel);
      if (await isHydrated(page, sel)) return p.push("akış geçersiz: yazma bitmeden sayfa hazır oldu");
      await waitHydrated(page, sel);
      await page.waitForTimeout(600);
      const a = await page.evaluate((s) => { const el = document.querySelector(s); return el ? { v: el.value, same: el.__erken === 1 } : null; }, sel);
      if (!a || !a.same) return p.push("arama alanı hydration'da yeniden kuruldu (yazılan metin gitti)");
      if (a.v !== "eli") p.push(`hydration sonrası arama değeri "${a.v}" (beklenen "eli")`);
      const got = await count();
      // Karşılaştırma ölçüsü aynı sayfada, hydration SONRASI yazarak alınır.
      await page.locator(sel).first().fill("");
      await page.waitForTimeout(300);
      const all = await count();
      await page.locator(sel).first().fill("eli");
      await page.waitForTimeout(300);
      const ref = await count();
      if (!(ref > 0 && ref < all)) return p.push(`karşılaştırma ölçüsü kurulamadı (tümü ${all}, "eli" ile ${ref})`);
      if (got !== ref) p.push(`alan "eli" gösterirken liste süzülmemiş: ${got} öğrenci (beklenen ${ref}; durum yazılan metne eşitlenmedi)`);
    },
  },
  // İmleç: metnin ortasına alınan imleç hydration'da sona atlamamalı.
  imlec: {
    route: "/koc",
    field: 'input[type="search"]',
    async run(page, p) {
      const sel = this.field;
      await page.locator(sel).first().click();
      await page.keyboard.type("abcdef", { delay: 5 });
      for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
      await page.evaluate((s) => (document.querySelector(s).__erken = 1), sel);
      if (await isHydrated(page, sel)) return p.push("akış geçersiz: yazma bitmeden sayfa hazır oldu");
      const before = await page.evaluate((s) => document.querySelector(s).selectionStart, sel);
      await waitHydrated(page, sel);
      await page.waitForTimeout(500);
      const a = await page.evaluate((s) => { const el = document.querySelector(s); return el ? { same: el.__erken === 1, pos: el.selectionStart } : null; }, sel);
      if (!a || !a.same) return p.push("arama alanı hydration'da yeniden kuruldu (imleç ve metin gitti)");
      if (before !== 3 || a.pos !== 3) p.push(`imleç konumu hydration öncesi ${before}, sonrası ${a.pos} (beklenen 3 → 3)`);
      await page.keyboard.type("X", { delay: 5 });
      await page.waitForTimeout(200);
      const v = await page.inputValue(sel);
      if (v !== "abcXdef") p.push(`imlecin olduğu yere yazılamadı: "${v}" (beklenen "abcXdef")`);
    },
  },
  // Kod alanı (veli kaydı): alan yazılanı büyük harfe çevirir; durum yazılan metne eşitlenince alandaki metin de büyük
  // harfli olur. Başka alan değişince (form yeniden çizilince) silinmemeli, form doğrulamadan geçmeli.
  // Bu sayfanın içeriği küçük olduğu için iskeletsiz, doğrudan gövdede gelir (öteki akışların sayfaları iskeletle gelir).
  kod: {
    route: "/kayit/veli",
    field: 'input[maxlength="12"]',
    async run(page, p) {
      const TYPED = "k7qm-4xpt-29";
      const WANT = "K7QM-4XPT-29";
      const sel = this.field;
      await page.locator(sel).first().click();
      await page.keyboard.type(TYPED, { delay: 5 });
      await page.evaluate((s) => (document.querySelector(s).__erken = 1), sel);
      if (await isHydrated(page, sel)) return p.push("akış geçersiz: yazma bitmeden sayfa hazır oldu");
      await waitHydrated(page, sel);
      await page.waitForTimeout(500);
      const a = await page.evaluate((s) => { const el = document.querySelector(s); return el ? { v: el.value, same: el.__erken === 1 } : null; }, sel);
      if (!a || !a.same) return p.push("kod alanı hydration'da yeniden kuruldu (yazılan metin gitti)");
      if (a.v !== WANT) p.push(`hydration sonrası kod "${a.v}" (beklenen "${WANT}"; durum yazılan metne eşitlenmedi)`);
      await page.getByLabel("Öğrenciye yakınlığınız").click();
      await page.getByRole("option", { name: "Anne" }).click();
      await page.waitForTimeout(300);
      const v2 = await page.inputValue(sel);
      if (v2 !== WANT) p.push(`yakınlık seçilince kod "${v2}" oldu (form yeniden çizilince silindi)`);
      await page.getByRole("button", { name: "Devam et", exact: true }).click();
      const moved = await page.waitForSelector('input[type="email"]', { timeout: 6000 }).then(() => true, () => false);
      if (!moved) {
        const errTexts = await page.evaluate(() => [...document.querySelectorAll('[id$="-err"]')].map((e) => e.textContent.trim()));
        p.push(`form gönderilemedi: ${errTexts.length ? errTexts.join(" | ") : "sonraki adıma geçilmedi"}`);
      }
    },
  },
  // Mesaj kutusu (textarea): değer korunmalı, Gönder etkin olmalı, mesaj gönderilebilmeli.
  mesaj: {
    route: "/ogrenci/mesajlar/th-elif",
    field: "textarea",
    async run(page, p) {
      const TEXT = "Merhaba, bu bir deneme mesajidir.";
      const sel = this.field;
      await page.locator(sel).first().click();
      await page.keyboard.type(TEXT, { delay: 5 });
      await page.evaluate((s) => (document.querySelector(s).__erken = 1), sel);
      if (await isHydrated(page, sel)) return p.push("akış geçersiz: yazma bitmeden sayfa hazır oldu");
      await waitHydrated(page, sel);
      await page.waitForTimeout(600);
      const a = await page.evaluate((s) => { const el = document.querySelector(s); return el ? { v: el.value, same: el.__erken === 1 } : null; }, sel);
      if (!a || !a.same) return p.push("mesaj kutusu hydration'da yeniden kuruldu (yazılan metin gitti)");
      if (a.v !== TEXT) p.push(`hydration sonrası mesaj kutusu "${a.v}" (yazılan metin silindi)`);
      const send = page.getByRole("button", { name: "Gönder", exact: true });
      if (!(await send.isEnabled())) return p.push("Gönder düğmesi devre dışı (durum yazılan metne eşitlenmedi)");
      await send.click();
      await page.waitForTimeout(600);
      if (!(await page.locator("main").innerText()).includes(TEXT)) p.push("gönderilen mesaj listede görünmüyor");
      const after = await page.inputValue(sel);
      if (after !== "") p.push(`gönderimden sonra kutu boşalmadı: "${after}"`);
    },
  },
};

async function earlyTyping(browser, report) {
  const stats = { inserted: 0 };
  // Bilgi: hangi akış sayfalarının içeriği doğrudan gövdede geliyor (sunucu HTML'inde bekleyen sınır yok)?
  const inline = [];
  for (const [kind, flow] of Object.entries(EARLY)) {
    const html = await (await fetch(B + flow.route)).text();
    if (!html.includes('<template id="B:0">')) inline.push(`${kind} (${flow.route})`);
  }
  const jobs = [];
  for (let i = 0; i < N; i++) for (const insert of [false, true]) for (const kind of Object.keys(EARLY)) jobs.push({ i, insert, kind });
  const fails = [];
  let done = 0;
  let insertLoads = 0;
  async function run(j) {
    const flow = EARLY[j.kind];
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const p = [];
    page.on("pageerror", (e) => p.push("pageerror: " + e.message.slice(0, 200)));
    page.on("console", (m) => m.type() === "error" && p.push("console: " + m.text().slice(0, 200)));
    // Uygulama JS'i geciktirilir: alan görünür ama sayfa henüz etkileşimli değildir.
    await page.route(/\/_next\/static\/chunks\//, async (route) => {
      await new Promise((r) => setTimeout(r, EARLY_DELAY));
      await route.continue();
    });
    if (j.insert) {
      await installHostInsert(page, stats);
      insertLoads++;
    }
    try {
      await page.goto(await finalUrl(flow.route), { waitUntil: "domcontentloaded" });
      await flow.run(page, p);
    } catch (e) {
      p.push("akış tamamlanamadı: " + String(e.message || e).split("\n")[0].slice(0, 200));
    }
    if (p.length) fails.push({ ...j, errs: p });
    await ctx.close();
    done++;
  }
  const q = [...jobs];
  await Promise.all(Array.from({ length: C }, async () => { while (q.length) await run(q.shift()); }));
  report.scenarios["erken-yazma"] = { flows: done, failedFlows: fails.length, kinds: Object.keys(EARLY), inlinePages: inline, delayMs: EARLY_DELAY, inserted: stats.inserted, fails };
  console.log(`erken-yazma: ${done} akış (${Object.keys(EARLY).join(", ")} × eklemesiz/eklemeli × ${N}), hatalı ${fails.length}`);
  console.log(`  içeriği doğrudan gövdede gelen akış sayfaları: ${inline.length ? inline.join(", ") : "yok"}`);
  fails.slice(0, 10).forEach((f) => console.log(`  - ${f.kind} ${f.insert ? "eklemeli" : "eklemesiz"} #${f.i}: ${f.errs[0]}`));
  let failed = fails.length > 0;
  if (stats.inserted < insertLoads) {
    failed = true;
    console.log(`  - erken-yazma: ekleme ${insertLoads} yüklemenin yalnızca ${stats.inserted} tanesinde uygulanabildi (senaryo geçersiz)`);
  }
  return failed;
}

(async () => {
  const report = { base: B, routes: ROUTES, themes: THEMES, widths: WIDTHS, n: N, static: [], scenarios: {} };
  report.static = await staticCheck();
  console.log(`statik denetim: ${report.static.length ? report.static.length + " sorun" : "sorun yok"}`);
  report.static.forEach((p) => console.log("  - " + p));

  const browser = await engine.launch();
  let failed = report.static.length > 0;
  for (const scen of SCEN) {
    if (scen === "erken-yazma") {
      if (await earlyTyping(browser, report)) failed = true;
      continue;
    }
    const stats = { inserted: 0 };
    const jobs = [];
    for (let i = 0; i < N; i++) for (const t of THEMES) for (const w of WIDTHS) for (const r of ROUTES) jobs.push({ i, t, w, r });
    const fails = [];
    let done = 0;
    async function run(j) {
      const ctx = await browser.newContext({ viewport: { width: j.w, height: j.w < 800 ? 844 : 900 }, colorScheme: j.t });
      await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), j.t);
      await ctx.addInitScript(probe);
      const page = await ctx.newPage();
      const errs = [];
      page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 200)));
      page.on("console", (m) => m.type() === "error" && errs.push("console: " + m.text().slice(0, 200)));
      await installNetwork(page, scen, j.i * 7919 + j.w, stats);
      await page.goto(scen === "barindirma" ? await finalUrl(j.r) : B + j.r, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(300);
      // Hydration sonrası sayfa etkileşimli mi? React kökü DOM'a bağlanmış olmalı.
      const hydrated = await page.evaluate(() => Object.keys(document.body).some((k) => k.startsWith("__reactFiber") || k.startsWith("__reactContainer")) || !!document.querySelector("[data-hydrated]") || Object.keys(document.querySelector("main, body > div") || {}).some((k) => k.startsWith("__reactFiber")));
      if (!hydrated) errs.push("hydration tamamlanmadı (React düğümü bulunamadı)");
      for (const s of await symptoms(page, j.t)) errs.push("belirti: " + s);
      if (errs.length) fails.push({ ...j, errs });
      await ctx.close();
      done++;
    }
    const q = [...jobs];
    await Promise.all(Array.from({ length: C }, async () => { while (q.length) await run(q.shift()); }));
    const count = (re) => fails.filter((f) => f.errs.some((e) => re.test(e))).length;
    const r418 = count(/#418|Hydration/i);
    const sym = { temaKaybi: count(/koyu tema sınıfı|koyu tema uygulanmadı/), acikKare: count(/açık renkli kare/), kokAtildi: count(/kök düğümleri atıldı|kök <html> öznitelikleri/) };
    report.scenarios[scen] = { loads: done, failedLoads: fails.length, hydration418: r418, symptoms: sym, fails };
    console.log(`${scen}: ${done} yükleme, hatalı ${fails.length} (#418: ${r418} · koyu tema kaybı: ${sym.temaKaybi} · açık kare: ${sym.acikKare} · kök yeniden kuruldu: ${sym.kokAtildi})`);
    fails.slice(0, 5).forEach((f) => console.log(`  - ${f.t} ${f.w} ${f.r} #${f.i}: ${f.errs[0]}`));
    if (fails.length) failed = true;
    if (scen === "barindirma") {
      report.scenarios[scen].inserted = stats.inserted;
      if (stats.inserted < done) {
        failed = true;
        console.log(`  - barindirma: ekleme ${done} yüklemenin yalnızca ${stats.inserted} tanesinde uygulanabildi (senaryo geçersiz)`);
      }
    }
  }
  await browser.close();
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
  console.log(failed ? "SONUÇ: BAŞARISIZ" : "SONUÇ: GEÇTİ");
  process.exit(failed ? 1 : 0);
})();
