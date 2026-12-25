// Ana sayfa ve paket sayfası denetimleri (TASARIM_KARARLARI.md §18).
//   1. Ana sayfa, 14 ekran boyutu × açık/koyu tema (+ 390 × 844'te 3× piksel yoğunluğu). Her birinde:
//      yatay taşma yok; bölümler beklenen sırada; tek h1; konsolda hata yok;
//      hero kadrajı (1024 px ve üstü dikey, altı yatay) ve temaya uygun fotoğraf (açık: gündüz, koyu: akşam);
//      "Öğrenci olarak başla" ilk ekranda (yükseklik ≥ 560 px ise);
//      tanıtım: yedi daire tek satırda ve üst üste binmiyor; yedi bölümün her biri sırayla açılır, her birinde tek panel
//      görünür, cihaz çerçeveleri sahneye sığar, "Örnek veri" etiketi kesilmeden görünür, görseller yüklenir;
//      karşılaştırma ve koçluk haftası telefonda liste, 768 px ve üstünde tablo; koçluk fotoğrafı yalnızca 1024 px ve üstünde;
//      ekranda görünen her görsel yüklenmiş ve boyutu ekrana uygun (büyütülmüş ya da gereğinden büyük dosya yok);
//      öteki temanın görselleri hiç istenmez; Chromium'da yalnızca AVIF iner; aynı dosya iki kez istenmez;
//      video bilgisi boşken (public/tanitim/video/video.json) oynatıcı ve oynat düğmesi yok, durum cümlesi var.
//  1b. Giriş fotoğrafının önyüklemesi: HTML'de stil dosyasından önce dört bağlantı (iki kadraj × iki sistem teması, media
//      ile yalnızca biri eşleşir); seçili tema sistem temasıyla aynıysa doğru dosya bir kez ve HTML'den istenir, öteki
//      temanınki hiç; farklıysa tema ön betiği doğru dosyayı bir kez ister (390 ve 1440 px, dört durum).
//   2. Tanıtım: sekmeye tıklama; ok tuşları (iki uçta başa/sona sarar), Home ve End; "Önceki/Sonraki bölüm" odağı yeni
//      bölümün başlığına taşır ve bölümün üstü görünmüyorsa bölüme kaydırır; son bölümde "Paketleri incele"; daire durumları.
//   3. Video: geçerli bir video bilgisi gelince (tests/fixtures/tanitim-video, sentetik dosyalar) kapak ve oynat düğmesi;
//      video basılmadan inmez; basınca Türkçe altyazılı oynatıcı; daire videoda o bölüme atlar (oynatma yalnızca Chromium'da);
//      dikey telefonda dikey kurgu. Hatalı bilgi reddedilir, ekranlar kalır (dokuz durum: dış adres, eksik, sırasız ya da
//      süreyi aşan bölüm, desteklenmeyen tür, 404, bozuk JSON vb.).
//   4. JavaScript kapalı: tanıtımın yedi bölümü alt alta, seçiciler gizli; paket seçicide üç ailenin paneli;
//      telefondaki karşılaştırmada üç sütun.
//   5. Derin bağlantılar: /#urun, /#sss, /#paket-kocluk, /fiyatlandirma#karsilastirma.
//   6. Paket seçici: tıklama ve ok tuşlarıyla aile değişir; adres güncellenir, geçmişe kayıt eklenmez.
//   7. Karşılaştırma: telefonda iki sütun, seçimle değişir, aynı paket seçilince sütunlar yer değiştirir;
//      geniş ekranda tablo ve kaydırırken üstte kalan başlık satırı.
//   8. Ana sayfa içeriği: paylaşım örneği, SSS, metin (sahte istatistik, başarı hikâyesi, yorum, fiyat, indirim yok;
//      zorunlu uyarılar yerinde), bağlantılar.
//   9. Paket sayfası (/fiyatlandirma): 390 ve 1440, iki tema: taşma yok, bölümler, bütün karşılaştırma satırları,
//      dönemler (telefonda liste, geniş ekranda tablo), SSS yalnızca "Ödeme ve üyelik", metin, bağlantılar.
//  10. Görsel dosyaları: shots.ts ile ekranlar.json aynı; dosyalar bütçe içinde (ekran: AVIF ≤ 50 KB, WebP ≤ 80 KB;
//      fotoğraf: fotograflar.json'daki bütçe).
// Kullanım: BASE_URL=http://localhost:3100 node tests/landing.cjs [çıktı.json]
//           Statik çıktıda da aynı komut, yalnızca adres değişir (BASE_URL=http://localhost:3400); ayrı ayar gerekmez.
const { engine, engineName, contextOptions, tabKey } = require("./_engine.cjs");
const fs = require("fs");
const path = require("path");

const B = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
const root = path.join(__dirname, "..");
const THEME_KEY = "yks2-tema";

const SIZES = [
  [320, 568], [375, 667], [390, 844], [430, 932], // telefon
  [844, 390], // yatay telefon
  [768, 1024], [820, 1180], [1024, 768], [1024, 1366], // tablet
  [1280, 800], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], // dizüstü ve masaüstü
];
const SECTIONS = ["urun", "paketler", "karsilastirma", "kocluk", "guven", "sss", "basla"];
const PRICING_SECTIONS = ["karsilastirma", "donemler", "sss"];
const H1 = "Hedefin belli. Yol haritan hazır.";
const PRICING_H1 = "Paketler ve karşılaştırma";
const CHAPTERS = 7;
const CHAPTER_IDS = ["bugun", "plan", "gorev", "deneme", "koc", "gelisim", "birlikte"];
const STAGE_LG = 576; // 36rem: 1024 px ve üstünde sahne yüksekliği
const PREVIEW_TEXT = fs.readFileSync(path.join(root, "src", "components", "shell", "preview-strip.tsx"), "utf8").match(/PREVIEW_STRIP_TEXT = "([^"]+)"/)[1];
const PHOTO_NOTE = "Fotoğraflar temsilîdir: yapay zekâ ile üretildi, kişiler gerçek değildir.";
const VIDEO_STATUS = "Tanıtım videosu henüz hazır değil; hazır olduğunda bu bölümde oynatılacak.";
const MANIFEST = "/tanitim/video/video.json";
const FIXTURES = path.join(__dirname, "fixtures", "tanitim-video");

// Sahte sayı, başarı hikâyesi, yorum, fiyat ve indirim kalıpları (proje kuralı 8, görev metni) ve geri gelmemesi gereken cümleler.
const BANNED = [
  [/\d[\d.,]*\s*\+\s*(öğrenci|koç|kurum|kullanıcı|veli)/i, "sayıyla övünme"],
  [/binlerce|yüzlerce|on binlerce/i, "belirsiz büyük sayı"],
  [/başarı hik[âa]ye|kazandı|hedefine ulaştı|derece yaptı|birinci oldu/i, "başarı hikâyesi"],
  [/memnuniyet|memnun kal|★|yorumlar|referanslar|müşterilerimiz|kullanıcılarımız/i, "yorum veya referans"],
  [/garanti|en iyi|lider|bir numara|1 numara|kesin sonuç/i, "iddia"],
  [/%\s?\d|\d\s?%/, "yüzde iddiası"],
  [/₺|\d\s*(TL|lira)\b|\b(TL|lira)\s*\d/i, "fiyat"],
  [/fiyat\S*\s*[:=]?\s*\d/i, "fiyat"],
  [/indirim|kampanya|fırsat|sınırlı süre|son gün|kaçırma/i, "indirim veya baskı"],
  [/BM-Q\d|Açık karar/, "karar kodu (herkese açık sayfada sade dille yazılır)"],
  [/Kayıtlar değiştirilemez ve silinemez/, "denetim kaydı cümlesi (KUR-02)"],
  [/Öğrencilerin çoğu reşit değil/, "doğrulanmamış iddia"],
];

const fails = [];
const fail = (where, msg) => fails.push(`${where}: ${msg}`);
const failedSince = (n) => fails.length > n;
const report = { engine: engineName, base: B, sizes: [], heroPreload: {}, tour: {}, video: {}, noJs: {}, deepLink: {}, picker: {}, comparison: {}, sharing: {}, faq: {}, text: {}, links: {}, pricing: [], files: {} };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function newPage(browser, { width, height, theme = "light", dpr = 1, motion = "no-preference", js = true }) {
  const ctx = await browser.newContext(contextOptions({ viewport: { width, height }, deviceScaleFactor: dpr, colorScheme: theme, reducedMotion: motion, javaScriptEnabled: js, locale: "tr-TR", timezoneId: "Europe/Istanbul" }));
  await ctx.addInitScript(([k, t]) => {
    try {
      localStorage.setItem(k, t);
    } catch {}
  }, [THEME_KEY, theme]);
  const page = await ctx.newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text().slice(0, 200)));
  page.on("request", (r) => requests.push(r.url()));
  return { ctx, page, errors, requests };
}

/** React öğeyi bağladı mı (hidrasyon bitti mi)? Bağlanınca DOM düğümünde __reactProps$… anahtarı olur. */
async function hydrated(page, selector) {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  }, selector, { timeout: 15000 });
}

/** Tembel görsellerin yüklenmesi için sayfayı baştan sona kaydırır, sonra başa döner. */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.round(innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 70));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await wait(300);
}

const tourIndex = (page) => page.evaluate(() => Number(document.querySelector("[data-tour]")?.getAttribute("data-tour-index")));
async function waitIndex(page, i) {
  await page.waitForFunction((n) => document.querySelector("[data-tour]")?.getAttribute("data-tour-index") === String(n), i, { timeout: 5000 }).catch(() => {});
  return tourIndex(page);
}

/** Sayfada (ya da verilen kapsamda) görünen görsellerin ölçüleri. Tarayıcıda çalışır. */
function imageInfo(scopeSel) {
  const scope = scopeSel ? document.querySelector(scopeSel) : document;
  const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  return [...scope.querySelectorAll("img[data-shot], img[data-photo]")].filter(visible).map((img) => {
    const r = img.getBoundingClientRect();
    const cur = img.currentSrc ? new URL(img.currentSrc).pathname : "";
    const pic = img.closest("picture");
    const src = pic ? [...pic.querySelectorAll("source")].find((s) => cur && s.srcset.includes(cur)) : null;
    const cands = (src?.srcset || "")
      .split(",")
      .map((x) => parseInt((x.trim().split(/\s+/)[1] || "").replace("w", ""), 10))
      .filter((n) => n > 0);
    return { name: cur.split("/").pop(), id: img.dataset.shot || img.dataset.photo, w: r.width, h: r.height, nw: img.naturalWidth, nh: img.naturalHeight, complete: img.complete, cands };
  });
}

/** Görsel yüklendi mi, dosya ekrana uygun mu? (büyütülen ya da gereğinden büyük dosya) */
function checkImages(where, imgs, dpr) {
  for (const im of imgs) {
    if (!im.complete || !im.nw) {
      fail(where, `görsel yüklenmedi: ${im.id} ${im.name || "(kaynak yok)"}`);
      continue;
    }
    // naturalWidth, srcset'te `sizes` genişliğine göre düzeltilmiş değerdir; dosyanın gerçek genişliği adındadır.
    // En-boy oranı için naturalWidth/naturalHeight yine doğrudur (ikisi aynı oranla düzeltilir).
    const file = parseInt((/-(\d+)\.(avif|webp)$/.exec(im.name) || [])[1], 10);
    if (!file) {
      fail(where, `görselin dosya genişliği okunamadı: ${im.name}`);
      continue;
    }
    const need = Math.max(im.w, im.h * (im.nw / im.nh)) * dpr; // object-cover: kutuyu kaplayan genişlik
    const bigger = im.cands.filter((c) => c > file);
    const fitting = im.cands.filter((c) => c >= need * 0.97 && c < file);
    if (file < need * 0.97 && bigger.length) fail(where, `${im.name} büyütülüyor: dosya ${file}px, gereken ${Math.round(need)}px (daha büyüğü var: ${bigger.join(",")})`);
    if (file > need * 2 && fitting.length) fail(where, `${im.name} gereğinden büyük: dosya ${file}px, gereken ${Math.round(need)}px (${fitting.join(",")} yeterdi)`);
  }
}

/** Görünen bir cihaz çerçevesindeki "Örnek veri" etiketi: var mı, görünüyor mu, kesiliyor mu? Tarayıcıda çalışır. */
function sampleTags(scopeSel) {
  const scope = scopeSel ? document.querySelector(scopeSel) : document;
  const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const clipped = (el) => {
    const r = el.getBoundingClientRect();
    for (let p = el.parentElement; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
      const q = p.getBoundingClientRect();
      if (r.left < q.left - 1 || r.right > q.right + 1 || r.top < q.top - 1 || r.bottom > q.bottom + 1) return true;
    }
    return false;
  };
  return [...scope.querySelectorAll("[data-device], [data-sharing-demo]")].filter(visible).map((el) => {
    const tag = [...el.querySelectorAll("span")].find((s) => s.textContent.trim() === "Örnek veri");
    return { what: el.getAttribute("data-device") || "paylaşım örneği", tag: !!tag, visible: tag ? visible(tag) : false, clipped: tag ? clipped(tag) : false };
  });
}

/** Sayfa metni (betik ve stil hariç, boşluklar sadeleşmiş). */
const pageText = (page) =>
  page.evaluate(() => {
    const c = document.body.cloneNode(true);
    c.querySelectorAll("script, style, noscript, template").forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, " ");
  });

function checkText(where, text) {
  const found = BANNED.filter(([re]) => re.test(text)).map(([re, why]) => `${why}: "${text.match(re)[0]}"`);
  for (const f of found) fail(where, f);
  if (!text.includes(PREVIEW_TEXT)) fail(where, "önizleme şeridi metni yok");
  return found;
}

/** Sayfadaki bağlantılar: # hedefleri var mı, iç sayfalar açılıyor mu, başka sayfaya giden #'ler o sayfada var mı? */
async function checkLinks(where, page, route) {
  const links = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")));
  const here = route.split("#")[0];
  const isLocal = (h) => h.startsWith("#") || h.startsWith(`${here}#`);
  const local = [...new Set(links.filter(isLocal).map((h) => h.slice(h.indexOf("#") + 1)))];
  const missing = await page.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), local);
  for (const id of missing) fail(where, `#${id} hedefi sayfada yok`);
  const internal = [...new Set(links.filter((h) => h.startsWith("/") && !isLocal(h)))];
  const pages = new Map();
  const broken = [];
  for (const h of internal) {
    const [p, hash] = h.split("#");
    if (!pages.has(p)) {
      const r = await page.request.get(B + p, { maxRedirects: 3 }).catch(() => null);
      pages.set(p, r && r.status() < 400 ? await r.text() : null);
      if (!r || r.status() >= 400) broken.push(`${p} → ${r ? r.status() : "yanıt yok"}`);
    }
    const html = pages.get(p);
    if (hash && html && !html.includes(`id="${hash}"`)) broken.push(`${h}: hedef sayfada #${hash} yok`);
  }
  for (const b of broken) fail(where, `bağlantı ${b}`);
  return { local, internal: internal.length, broken };
}

// ------------------------------------------------------------------------------------------------------------
// 1. Ana sayfa, ekran boyutları × tema; tanıtımın yedi bölümü her boyutta
async function sizes(browser) {
  const runs = [];
  for (const [w, h] of SIZES) for (const theme of ["light", "dark"]) runs.push({ width: w, height: h, theme, dpr: 1 });
  runs.push({ width: 390, height: 844, theme: "light", dpr: 3 });
  for (const run of runs) {
    const { width, height, theme, dpr } = run;
    const where = `${width}×${height} ${theme}${dpr > 1 ? ` @${dpr}x` : ""}`;
    const n0 = fails.length;
    const { ctx, page, errors, requests } = await newPage(browser, run);
    await page.goto(B + "/", { waitUntil: "load", timeout: 60000 });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});

    // İlk ekran: ana düğme görünür mü (sayfa başında)?
    const first = await page.evaluate(() => {
      const a = [...document.querySelectorAll("section[aria-labelledby='hero-baslik'] a")].find((x) => x.textContent.trim() === "Öğrenci olarak başla");
      const r = a?.getBoundingClientRect();
      return r ? { bottom: Math.round(r.bottom), vh: innerHeight } : null;
    });
    await scrollThrough(page);

    const info = await page.evaluate(() => {
      const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
      const main = document.getElementById("icerik");
      const heroImg = [...document.querySelectorAll("img[data-photo^='hero-']")].find(visible);
      const tabs = [...document.querySelectorAll("[data-tour-tabs] > button")];
      const bubbles = tabs.map((b) => b.querySelector("span[aria-hidden]").getBoundingClientRect());
      let minGap = Infinity;
      for (let k = 1; k < bubbles.length; k++) minGap = Math.min(minGap, bubbles[k].left - bubbles[k - 1].right);
      const tabRects = tabs.map((b) => b.getBoundingClientRect());
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        sections: [...(main?.querySelectorAll("section[id]") || [])].map((s) => s.id),
        h1: [...document.querySelectorAll("h1")].map((x) => x.textContent.replace(/\s+/g, " ").trim()),
        hero: heroImg ? { src: heroImg.currentSrc } : null,
        tour: document.querySelector("[data-tour]")?.getAttribute("data-tour"),
        tabs: tabs.length,
        tabRows: new Set(tabRects.map((r) => Math.round(r.top))).size,
        tabMin: tabRects.length ? { w: Math.min(...tabRects.map((r) => r.width)), h: Math.min(...tabRects.map((r) => r.height)) } : null,
        tabsRight: tabRects.length ? Math.max(...tabRects.map((r) => r.right)) : 0,
        minGap,
        video: !!document.querySelector("#urun video"),
        playButton: [...document.querySelectorAll("#urun button")].some((b) => /Tanıtımı oynat/.test(b.textContent)),
        status: visible(document.querySelector("[data-video-status]")),
        compareTable: visible(document.querySelector("#karsilastirma [data-comparison-table]")),
        comparePairs: visible(document.querySelector("#karsilastirma [data-comparison-pairs]")),
        coachTable: visible(document.querySelector("[data-coaching-table]")),
        coachList: visible(document.querySelector("[data-coaching-list]")),
        coachPhoto: visible(document.querySelector("img[data-photo='koc']")),
        familyPanels: [...document.querySelectorAll("[data-family-panel]")].filter(visible).map((p) => p.getAttribute("data-family-panel")),
        vw: innerWidth,
      };
    });
    const imgs = await page.evaluate(imageInfo, null);
    const tags = await page.evaluate(sampleTags, null);

    const row = { size: where, overflow: info.overflow, images: imgs.length, errors: 0, chapters: [] };
    report.sizes.push(row);
    if (info.overflow > 0) fail(where, `yatay taşma ${info.overflow}px`);
    if (JSON.stringify(info.sections) !== JSON.stringify(SECTIONS)) fail(where, `bölüm sırası: ${info.sections.join(",")}`);
    if (info.h1.length !== 1 || info.h1[0] !== H1) fail(where, `h1: ${JSON.stringify(info.h1)}`);

    // Hero
    const wantFrame = width >= 1024 ? "hero-dikey" : "hero-yatay";
    const wantTone = theme === "dark" ? "aksam" : "gunduz";
    if (!info.hero) fail(where, "hero fotoğrafı görünmüyor");
    else if (!info.hero.src.includes(`${wantFrame}-${wantTone}`)) fail(where, `hero fotoğrafı ${info.hero.src.split("/").pop()} (beklenen ${wantFrame}-${wantTone})`);
    if (height >= 560 && (!first || first.bottom > first.vh)) fail(where, `"Öğrenci olarak başla" ilk ekranda değil (alt kenar ${first?.bottom}, ekran ${first?.vh})`);

    // Tanıtım seçici ve video durumu
    if (info.tour !== "screens") fail(where, `tanıtım durumu ${info.tour} (video bilgisi boşken "screens")`);
    if (info.tabs !== CHAPTERS) fail(where, `${info.tabs} bölüm dairesi`);
    if (info.tabRows !== 1) fail(where, `daireler ${info.tabRows} satıra dağılmış`);
    if (info.minGap < 0) fail(where, `daireler üst üste biniyor (${info.minGap.toFixed(1)}px)`);
    if (info.tabsRight > info.vw) fail(where, "daireler ekrandan taşıyor");
    if (info.tabMin && (info.tabMin.w < 24 || info.tabMin.h < 44)) fail(where, `daire düğmesi küçük (${Math.round(info.tabMin.w)}×${Math.round(info.tabMin.h)})`);
    if (info.video || info.playButton) fail(where, "video bilgisi boşken oynatıcı ya da oynat düğmesi var");
    if (!info.status) fail(where, "videonun hazır olmadığını söyleyen cümle görünmüyor");

    // Düzen: telefonda liste, 768 px ve üstünde tablo
    const wide = width >= 768;
    if (info.compareTable !== wide || info.comparePairs === wide) fail(where, `karşılaştırma düzeni: tablo ${info.compareTable}, iki sütun ${info.comparePairs}`);
    if (info.coachTable !== wide || info.coachList === wide) fail(where, `koçluk haftası düzeni: tablo ${info.coachTable}, liste ${info.coachList}`);
    if (info.coachPhoto !== width >= 1024) fail(where, `koçluk fotoğrafı ${info.coachPhoto ? "görünüyor" : "görünmüyor"}`);
    if (JSON.stringify(info.familyPanels) !== '["ogrenci"]') fail(where, `paket paneli: ${info.familyPanels.join(",")}`);

    // Sayfa görselleri ve etiketler (tanıtımın ilk bölümü dahil)
    checkImages(where, imgs, dpr);
    for (const t of tags) {
      if (!t.tag) fail(where, `${t.what}: "Örnek veri" etiketi yok`);
      else if (!t.visible || t.clipped) fail(where, `${t.what}: "Örnek veri" etiketi görünmüyor ya da kesiliyor`);
    }
    const devices = tags.filter((t) => t.what !== "paylaşım örneği").length;
    if (devices !== 2) fail(where, `${devices} cihaz çerçevesi görünüyor (beklenen 2: giriş ve tanıtımın ilk bölümü)`);
    if (!tags.some((t) => t.what === "paylaşım örneği")) fail(where, "paylaşım örneği yok");

    // Tanıtımın yedi bölümü
    await hydrated(page, "#tanitim-bolum-1");
    for (let i = 0; i < CHAPTERS; i++) {
      if (i > 0) await page.click(`#tanitim-bolum-${i + 1}`);
      const idx = await waitIndex(page, i);
      if (idx !== i) {
        fail(where, `${i + 1}. daireye tıklayınca bölüm ${idx + 1} açık`);
        continue;
      }
      const panel = `#tanitim-panel-${i + 1}`;
      await page.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: "center" }), panel);
      await page
        .waitForFunction((sel) => [...document.querySelectorAll(`${sel} img[data-shot]`)].filter((im) => im.getClientRects().length > 0).every((im) => im.complete && im.naturalWidth > 0), panel, { timeout: 10000 })
        .catch(() => {});
      const ch = await page.evaluate(
        ({ sel, lg }) => {
          const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
          const p = document.querySelector(sel);
          const stage = p.querySelector("[data-stage]");
          const s = stage.getBoundingClientRect();
          const frames = [...stage.querySelectorAll("[data-device]")].filter(visible).map((f) => f.getBoundingClientRect());
          const h3 = p.querySelector("h3").getBoundingClientRect();
          return {
            panels: [...document.querySelectorAll("[data-chapter-panel]")].filter(visible).map((x) => x.getAttribute("data-chapter-panel")),
            stageH: s.height,
            frames: frames.length,
            outside: frames.filter((f) => f.left < s.left - 1.5 || f.right > s.right + 1.5 || f.top < s.top - 1.5 || f.bottom > s.bottom + 1.5).length,
            textBeside: lg ? h3.left >= s.right - 1 : h3.top >= s.bottom - 1,
          };
        },
        { sel: panel, lg: width >= 1024 },
      );
      const chImgs = await page.evaluate(imageInfo, panel);
      const chTags = await page.evaluate(sampleTags, panel);
      row.chapters.push({ frames: ch.frames, images: chImgs.length });
      const w = `${where} bölüm ${i + 1}`;
      if (JSON.stringify(ch.panels) !== JSON.stringify([CHAPTER_IDS[i]])) fail(w, `görünen panel: ${ch.panels.join(",")}`);
      if (!ch.frames) fail(w, "sahnede cihaz çerçevesi yok");
      if (ch.outside) fail(w, `${ch.outside} cihaz çerçevesi sahneden taşıyor`);
      if (width >= 1024 && Math.abs(ch.stageH - STAGE_LG) > 1) fail(w, `sahne yüksekliği ${Math.round(ch.stageH)}px (beklenen ${STAGE_LG}; bölüm değişince metin oynamasın)`);
      if (!ch.textBeside) fail(w, width >= 1024 ? "başlık sahnenin yanında değil" : "başlık sahnenin altında değil");
      checkImages(w, chImgs, dpr);
      if (chTags.length !== ch.frames) fail(w, "etiket sayısı çerçeve sayısıyla aynı değil");
      for (const t of chTags) if (!t.tag || !t.visible || t.clipped) fail(w, `${t.what}: "Örnek veri" etiketi yok, görünmüyor ya da kesiliyor`);
    }

    // İstekler: öteki temanın görselleri istenmemeli; Chromium'da yalnızca AVIF; aynı dosya bir kez; video bilgisi en çok bir kez.
    const media = requests.filter((u) => u.includes("/tanitim/") && !u.includes("/tanitim/video/"));
    const wrongTheme = media.filter((u) => (theme === "dark" ? /-(acik|gunduz)-/ : /-(koyu|aksam)-/).test(u));
    if (wrongTheme.length) fail(where, `öteki temanın görseli indi: ${wrongTheme.map((u) => u.split("/").pop()).join(", ")}`);
    if (engineName === "chromium") {
      const notAvif = media.filter((u) => !u.endsWith(".avif"));
      if (notAvif.length) fail(where, `AVIF dışı görsel indi: ${notAvif.map((u) => u.split("/").pop()).join(", ")}`);
    }
    const dup = media.filter((u, i) => media.indexOf(u) !== i);
    if (dup.length) fail(where, `aynı görsel iki kez istendi: ${[...new Set(dup)].map((u) => u.split("/").pop()).join(", ")}`);
    const manifestReq = requests.filter((u) => new URL(u).pathname === MANIFEST).length;
    if (manifestReq > 1) fail(where, `video bilgisi ${manifestReq} kez istendi`);
    const video = requests.filter((u) => /\.(mp4|webm|vtt)$/.test(new URL(u).pathname));
    if (video.length) fail(where, `video dosyası istendi: ${video.join(", ")}`);
    row.media = media.length;
    row.errors = errors.length;
    if (errors.length) fail(where, `konsol/sayfa hatası: ${errors.slice(0, 3).join(" | ")}`);

    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where.padEnd(20)} ${imgs.length} görsel, ${row.chapters.reduce((a, c) => a + c.images, 0)} tanıtım görseli (7 bölüm), ${media.length} istek`);
    await ctx.close();
  }
}

// ------------------------------------------------------------------------------------------------------------
// 2. Tanıtım: sekmeler, klavye, önceki/sonraki bölüm ve odak
async function tour(browser) {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const where = `tanıtım ${width}`;
    const n0 = fails.length;
    const { ctx, page, errors } = await newPage(browser, { width, height });
    await page.goto(B + "/#urun", { waitUntil: "load" });
    await hydrated(page, "#tanitim-bolum-1");
    const state = () =>
      page.evaluate(() => {
        const tabs = [...document.querySelectorAll("[data-tour-tabs] > button")];
        const visible = (el) => el.getClientRects().length > 0;
        return {
          index: Number(document.querySelector("[data-tour]").getAttribute("data-tour-index")),
          roles: tabs.map((t) => t.getAttribute("role")).join(","),
          tablist: document.querySelector("[data-tour-tabs]").getAttribute("role"),
          selected: tabs.map((t) => t.getAttribute("aria-selected")).join(""),
          tabindex: tabs.map((t) => t.getAttribute("tabindex")).join(","),
          panels: [...document.querySelectorAll("[data-chapter-panel]")].filter(visible).map((p) => p.id),
          tabpanels: document.querySelectorAll("[role='tabpanel']").length,
          focus: document.activeElement?.id || document.activeElement?.tagName,
          focusVisible: document.activeElement?.matches(":focus-visible") && getComputedStyle(document.activeElement).outlineStyle !== "none",
          tones: tabs
            .map((t) => {
              const c = t.querySelector("span[aria-hidden]").className.split(/\s+/);
              return c.includes("bg-primary") ? "A" : c.includes("bg-primary-subtle") ? "S" : c.includes("border-line-strong") ? "N" : "?";
            })
            .join(""),
        };
      });
    const s0 = await state();
    report.tour[where] = { initial: s0 };
    if (s0.tablist !== "tablist" || s0.roles !== Array(7).fill("tab").join(",")) fail(where, `sekme rolleri: ${s0.tablist} / ${s0.roles}`);
    if (s0.selected !== "truefalsefalsefalsefalsefalsefalse") fail(where, `aria-selected: ${s0.selected}`);
    if (s0.tabindex !== "0,-1,-1,-1,-1,-1,-1") fail(where, `tabindex: ${s0.tabindex}`);
    if (s0.tabpanels !== 7 || JSON.stringify(s0.panels) !== '["tanitim-panel-1"]') fail(where, `paneller: ${s0.tabpanels} tabpanel, görünen ${s0.panels.join(",")}`);
    const status = await page.textContent("[data-video-status]");
    if (!status.includes(VIDEO_STATUS)) fail(where, "video durum cümlesi farklı");

    // Tıklama: 5. bölüm
    await page.click("#tanitim-bolum-5");
    const s1 = await state();
    if (s1.index !== 4 || s1.selected[0] === "t" || !s1.panels.includes("tanitim-panel-5") || s1.panels.length !== 1) fail(where, `5. daireye tıklama: bölüm ${s1.index + 1}, paneller ${s1.panels.join(",")}`);

    // Klavye: sağ ok ×3 (sona gelince başa sarar), sol ok (sona sarar), Home, End
    const keys = [["ArrowRight", 5], ["ArrowRight", 6], ["ArrowRight", 0], ["ArrowLeft", 6], ["Home", 0], ["End", 6], ["Home", 0]];
    const seq = [];
    for (const [k, want] of keys) {
      await page.keyboard.press(k);
      const s = await state();
      seq.push(s.index + 1);
      if (s.index !== want) fail(where, `${k}: bölüm ${s.index + 1} (beklenen ${want + 1})`);
      if (s.focus !== `tanitim-bolum-${want + 1}`) fail(where, `${k}: odak ${s.focus} (beklenen tanitim-bolum-${want + 1})`);
      if (!s.focusVisible) fail(where, `${k}: odaktaki dairede görünür odak çizgisi yok`);
      if (s.tabindex.split(",").filter((x) => x === "0").length !== 1) fail(where, `${k}: birden çok daire sekme sırasında (${s.tabindex})`);
    }
    report.tour[where].keys = seq;

    // Sonraki / önceki bölüm: odak yeni bölümün başlığına geçer
    await page.click("#tanitim-panel-1 [data-tour-nav] button:has-text('Sonraki bölüm')");
    await page.waitForFunction(() => document.activeElement?.id === "tanitim-baslik-2", null, { timeout: 3000 }).catch(() => {});
    const s2 = await state();
    if (s2.index !== 1 || s2.focus !== "tanitim-baslik-2") fail(where, `"Sonraki bölüm": bölüm ${s2.index + 1}, odak ${s2.focus}`);
    await page.click("#tanitim-panel-2 [data-tour-nav] button:has-text('Önceki bölüm')");
    await page.waitForFunction(() => document.activeElement?.id === "tanitim-baslik-1", null, { timeout: 3000 }).catch(() => {});
    const s3 = await state();
    if (s3.index !== 0 || s3.focus !== "tanitim-baslik-1") fail(where, `"Önceki bölüm": bölüm ${s3.index + 1}, odak ${s3.focus}`);
    if (s3.tones !== "ASNNSSS") fail(where, `daire durumları ${s3.tones} (beklenen ASNNSSS: seçili, bakılmış, sıradaki)`);
    const firstNav = await page.$$eval("#tanitim-panel-1 [data-tour-nav] > *", (els) => els.map((e) => e.textContent.trim()));
    if (JSON.stringify(firstNav) !== '["Sonraki bölüm"]') fail(where, `ilk bölümün gezinmesi: ${firstNav.join(", ")}`);

    // Bölümün üstü görünmüyorken "Sonraki bölüm": sayfa bölümün başına kaydırılır (sabit üst çubuğun altında)
    await page.evaluate(() => {
      const b = [...document.querySelectorAll("#tanitim-panel-1 [data-tour-nav] button")].find((x) => x.textContent.includes("Sonraki"));
      window.scrollTo(0, b.getBoundingClientRect().bottom + scrollY - innerHeight + 24);
    });
    await wait(200);
    const before = await page.evaluate(() => Math.round(document.querySelector("[data-tour]").getBoundingClientRect().top));
    await page.click("#tanitim-panel-1 [data-tour-nav] button:has-text('Sonraki bölüm')");
    await wait(1500);
    const after = await page.evaluate(() => Math.round(document.querySelector("[data-tour]").getBoundingClientRect().top));
    report.tour[where].scroll = { before, after };
    if (before < 72 && (after < 40 || after > 110)) fail(where, `"Sonraki bölüm" sonrası bölümün üstü ${after}px'te (beklenen ≈ 72)`);

    // Son bölüm: "Paketleri incele" #paketler'e gider; "Sonraki bölüm" yok
    await page.click("#tanitim-bolum-7");
    const lastNav = await page.$$eval("#tanitim-panel-7 [data-tour-nav] > *", (els) => els.map((e) => [e.tagName, e.textContent.trim(), e.getAttribute("href")]));
    if (JSON.stringify(lastNav) !== JSON.stringify([["BUTTON", "Önceki bölüm", null], ["A", "Paketleri incele", "#paketler"]])) fail(where, `son bölümün gezinmesi: ${JSON.stringify(lastNav)}`);
    await page.click("#tanitim-panel-7 [data-tour-nav] a");
    await wait(1200);
    const pk = await page.evaluate(() => ({ top: Math.round(document.getElementById("paketler").getBoundingClientRect().top), hash: location.hash }));
    if (pk.hash !== "#paketler" || Math.abs(pk.top - 72) > 40) fail(where, `"Paketleri incele": ${JSON.stringify(pk)}`);

    if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: sekmeler, klavye (${seq.join("→")}), önceki/sonraki ve odak, kaydırma ${before}→${after}px, son bölüm`);
    await ctx.close();
  }
}

// ------------------------------------------------------------------------------------------------------------
// 3. Video: geçerli bilgiyle oynatıcı, hatalı bilgiyle ekranlar
const VIDEO_OK = {
  src: "/tanitim/video/ornek.webm",
  type: "video/webm",
  poster: "/tanitim/video/kapak.png",
  captions: "/tanitim/video/altyazi.vtt",
  duration: 7,
  chapters: [0, 1, 2, 3, 4, 5, 6],
};
const FIXTURE_FILES = {
  "ornek.webm": "video/webm",
  "ornek-dikey.webm": "video/webm",
  "kapak.png": "image/png",
  "kapak-dikey.png": "image/png",
  "altyazi.vtt": "text/vtt",
};

// Giriş fotoğrafının önyüklemesi (hero-photo.ts). HTML: <head>'de, stil dosyasından önce dört bildirimsel bağlantı
// (kadraj × sistem teması). Tarayıcıda: seçili tema sistem temasıyla aynıysa fotoğraf HTML bağlantısıyla (ayrıştırıcı)
// istenir ve betik bağlantı eklemez; farklıysa doğru dosyayı tema ön betiği ister ve fotoğraf doğru temayla görünür
// (sistem temasının dosyası da en çok bir kez iner: bilinen bedel, rapora yazılır).
async function heroPreload(browser) {
  const where = "fotoğraf önyüklemesi";
  const n0 = fails.length;
  const html = await (await fetch(B + "/")).text();
  const head = html.slice(0, html.indexOf("</head>"));
  const attr = (tag, name) => (new RegExp(`\\s${name}="([^"]*)"`, "i").exec(tag) || [])[1];
  const links = [...head.matchAll(/<link\b[^>]*>/g)].filter((m) => attr(m[0], "rel") === "preload" && attr(m[0], "as") === "image");
  const firstCss = [...head.matchAll(/<link\b[^>]*>/g)].find((m) => attr(m[0], "rel") === "stylesheet");
  const WANT = [
    ["(prefers-color-scheme: light) and (min-width: 1024px)", "hero-dikey-gunduz", [480, 768, 1024]],
    ["(prefers-color-scheme: light) and (max-width: 1023.98px)", "hero-yatay-gunduz", [480, 768, 1152, 1536]],
    ["(prefers-color-scheme: dark) and (min-width: 1024px)", "hero-dikey-aksam", [480, 768, 1024]],
    ["(prefers-color-scheme: dark) and (max-width: 1023.98px)", "hero-yatay-aksam", [480, 768, 1152, 1536]],
  ];
  if (links.length !== WANT.length) fail(where, `${links.length} görsel önyükleme bağlantısı (beklenen ${WANT.length})`);
  for (const [media, name, widths] of WANT) {
    const l = links.find((m) => attr(m[0], "media") === media);
    if (!l) {
      fail(where, `"${media}" bağlantısı yok`);
      continue;
    }
    const set = attr(l[0], "imageSrcSet") || "";
    const wantSet = widths.map((w) => `/tanitim/foto/${name}-${w}.avif ${w}w`).join(", ");
    if (set !== wantSet) fail(where, `${name}: aday listesi "${set}"`);
    if (attr(l[0], "type") !== "image/avif" || attr(l[0], "fetchPriority") !== "high") fail(where, `${name}: type/fetchpriority eksik`);
    if (!firstCss || l.index > firstCss.index) fail(where, `${name}: bağlantı stil dosyasından sonra (ön tarayıcı geç görür)`);
  }
  // Tarayıcı: [genişlik, sistem teması, seçili tema]
  const CASES = [[390, "light", "light"], [1440, "dark", "dark"], [390, "light", "dark"], [1440, "dark", "light"]];
  const rows = [];
  for (const [width, scheme, stored] of CASES) {
    const at = `${where} ${width} sistem ${scheme}, seçili ${stored}`;
    const ctx = await browser.newContext(contextOptions({ viewport: { width, height: width < 800 ? 844 : 900 }, colorScheme: scheme, locale: "tr-TR" }));
    await ctx.addInitScript(([k, t]) => {
      try {
        localStorage.setItem(k, t);
      } catch {}
    }, [THEME_KEY, stored]);
    const page = await ctx.newPage();
    const heroReq = []; // { file, initiator }
    if (engineName === "chromium") {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      cdp.on("Network.requestWillBeSent", (e) => {
        if (e.request.url.includes("/tanitim/foto/hero-")) heroReq.push({ file: e.request.url.split("/").pop(), initiator: e.initiator.type });
      });
    } else page.on("request", (r) => r.url().includes("/tanitim/foto/hero-") && heroReq.push({ file: r.url().split("/").pop(), initiator: "?" }));
    await page.goto(B + "/", { waitUntil: "load" });
    await wait(300);
    const shown = await page.evaluate(() => {
      const img = [...document.querySelectorAll("img[data-photo^='hero-']")].find((i) => i.getClientRects().length > 0);
      return img ? img.currentSrc.split("/").pop() : null;
    });
    const scripted = await page.evaluate(() => document.querySelectorAll("link[data-hero-preload]").length);
    const frame = width >= 1024 ? "hero-dikey" : "hero-yatay";
    const tone = stored === "dark" ? "aksam" : "gunduz";
    const other = stored === "dark" ? "gunduz" : "aksam";
    const right = heroReq.filter((r) => r.file.startsWith(`${frame}-${tone}-`));
    const wrong = heroReq.filter((r) => r.file.includes(`-${other}-`));
    if (!shown || !shown.startsWith(`${frame}-${tone}-`)) fail(at, `görünen fotoğraf ${shown} (beklenen ${frame}-${tone})`);
    if (right.length !== 1) fail(at, `doğru dosya ${right.length} kez istendi: ${heroReq.map((r) => r.file).join(", ")}`);
    if (scheme === stored) {
      if (wrong.length) fail(at, `öteki temanın dosyası indi: ${wrong.map((r) => r.file).join(", ")}`);
      if (scripted) fail(at, "tema sistemle aynıyken betik önyükleme ekledi");
      if (engineName === "chromium" && right[0] && right[0].initiator !== "parser") fail(at, `fotoğraf HTML bağlantısıyla değil, "${right[0].initiator}" ile istendi`);
    } else {
      if (scripted !== 1) fail(at, `tema sistemden farklıyken betik ${scripted} önyükleme ekledi (beklenen 1)`);
      if (wrong.length > 1) fail(at, `sistem temasının dosyası ${wrong.length} kez indi`);
    }
    rows.push({ width, scheme, stored, shown, requests: heroReq.map((r) => `${r.file} (${r.initiator})`) });
    await ctx.close();
  }
  report.heroPreload = { links: links.length, cases: rows };
  console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: ${links.length} bağlantı stil dosyasından önce; ${rows.map((r) => `${r.width}/${r.scheme}/${r.stored} → ${r.requests.join(" + ")}`).join("; ")}`);
}

/** video.json ve sentetik dosyaları tarayıcı içinde yanıtlar (sunucuya ve diske hiçbir şey yazılmaz). */
async function routeVideo(ctx, manifest) {
  await ctx.route(`**${MANIFEST}`, (r) =>
    manifest?.status ? r.fulfill({ status: manifest.status, body: "" }) : r.fulfill({ status: 200, contentType: "application/json", body: typeof manifest === "string" ? manifest : JSON.stringify(manifest) }),
  );
  for (const [name, type] of Object.entries(FIXTURE_FILES)) {
    // Tarayıcı, sunucu bayt aralığı istemeyi (Range) desteklemiyorsa videoyu ileri sarılamaz sayar; gerçek bir sunucu gibi yanıt verilir.
    const body = fs.readFileSync(path.join(FIXTURES, name));
    await ctx.route(`**/tanitim/video/${name}`, (r) => {
      const range = /^bytes=(\d*)-(\d*)$/.exec(r.request().headers()["range"] || "");
      if (!range) return r.fulfill({ status: 200, contentType: type, headers: { "Accept-Ranges": "bytes" }, body });
      const start = range[1] === "" ? Math.max(0, body.length - +range[2]) : +range[1];
      const end = range[1] !== "" && range[2] !== "" ? Math.min(+range[2], body.length - 1) : body.length - 1;
      return r.fulfill({
        status: 206,
        contentType: type,
        headers: { "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${body.length}` },
        body: body.subarray(start, end + 1),
      });
    });
  }
}

async function openTour(page) {
  await page.goto(B + "/", { waitUntil: "load" });
  await page.evaluate(() => document.getElementById("urun").scrollIntoView());
}

async function video(browser) {
  const playable = engineName === "chromium"; // Playwright'ın Chromium'u WebM oynatır; öteki motorlarda yalnızca yapı denetlenir.
  // A. Geçerli bilgi, geniş ekran
  {
    const where = "video 1440";
    const n0 = fails.length;
    const { ctx, page, errors, requests } = await newPage(browser, { width: 1440, height: 900 });
    await routeVideo(ctx, { video: VIDEO_OK });
    await openTour(page);
    await page.waitForSelector("[data-tour='video']", { timeout: 8000 }).catch(() => fail(where, "video durumuna geçilmedi"));
    const s = await page.evaluate(() => {
      const g = document.querySelector("[data-tour-tabs]");
      const btns = [...g.querySelectorAll("button")];
      const visible = (el) => el.getClientRects().length > 0;
      return {
        role: g.getAttribute("role"),
        label: g.getAttribute("aria-label"),
        tabRoles: btns.filter((b) => b.getAttribute("role")).length,
        current: btns.map((b) => b.getAttribute("aria-current") || "-").join(","),
        names: btns.map((b) => b.textContent.trim()),
        poster: document.querySelector("[data-video-stage] img")?.getAttribute("src"),
        stage: document.querySelector("[data-video-stage]")?.getAttribute("data-video-stage"),
        play: [...document.querySelectorAll("[data-video-stage] button")].map((b) => b.textContent.trim()),
        video: !!document.querySelector("#urun video"),
        screens: document.querySelectorAll("#urun [data-stage]").length,
        nav: document.querySelectorAll("#urun [data-tour-nav]").length,
        status: !!document.querySelector("[data-video-status]"),
        panels: [...document.querySelectorAll("[data-chapter-panel]")].filter(visible).map((p) => p.getAttribute("data-chapter-panel")),
      };
    });
    report.video[where] = { structure: s };
    if (s.role !== "group" || s.label !== "Tanıtım bölümleri" || s.tabRoles) fail(where, `bölüm düğmeleri: rol ${s.role}, ${s.tabRoles} sekme rolü`);
    if (s.current !== "true,-,-,-,-,-,-") fail(where, `aria-current: ${s.current}`);
    if (!s.names[0]?.includes("videoda bu bölüme git")) fail(where, `düğme adı: ${s.names[0]}`);
    if (s.poster !== VIDEO_OK.poster || s.stage !== "poster") fail(where, `kapak: ${s.poster}, sahne ${s.stage}`);
    if (JSON.stringify(s.play) !== JSON.stringify(["Tanıtımı oynat (7 saniye)"])) fail(where, `oynat düğmesi: ${JSON.stringify(s.play)}`);
    if (s.video) fail(where, "oynat basılmadan <video> var");
    if (s.screens || s.nav || s.status) fail(where, "video durumunda ekran sahnesi, gezinme ya da durum cümlesi kaldı");
    if (JSON.stringify(s.panels) !== '["bugun"]') fail(where, `görünen metin: ${s.panels.join(",")}`);
    if (requests.some((u) => u.endsWith(".webm"))) fail(where, "video oynat basılmadan indi");

    await page.click("[data-video-stage] button");
    await page.waitForSelector("#urun video", { timeout: 5000 }).catch(() => fail(where, "oynat sonrası <video> yok"));
    const v = await page.evaluate(() => {
      const el = document.querySelector("#urun video");
      const src = el?.querySelector("source");
      const tr = el?.querySelector("track");
      return el && { controls: el.controls, playsInline: el.playsInline, src: src?.getAttribute("src"), type: src?.getAttribute("type"), track: tr && { kind: tr.kind, lang: tr.srclang, label: tr.label, def: tr.default, src: tr.getAttribute("src") }, stage: document.querySelector("[data-video-stage]").getAttribute("data-video-stage") };
    });
    report.video[where].player = v;
    if (!v || !v.controls || v.src !== VIDEO_OK.src || v.type !== VIDEO_OK.type || v.stage !== "playing") fail(where, `oynatıcı: ${JSON.stringify(v)}`);
    if (!v?.track || v.track.kind !== "captions" || v.track.lang !== "tr" || !v.track.def || v.track.src !== VIDEO_OK.captions) fail(where, `altyazı: ${JSON.stringify(v?.track)}`);

    if (playable) {
      await page.waitForFunction(() => document.querySelector("#urun video")?.readyState >= 1, null, { timeout: 8000 }).catch(() => fail(where, "video yüklenmedi"));
      await page.click("#tanitim-bolum-4");
      await page.waitForFunction(() => Math.abs(document.querySelector("#urun video").currentTime - 3) < 0.6, null, { timeout: 4000 }).catch(() => {});
      const t = await page.evaluate(() => ({ t: document.querySelector("#urun video").currentTime, current: [...document.querySelectorAll("[data-tour-tabs] button")].map((b) => b.getAttribute("aria-current") || "-").join(","), index: document.querySelector("[data-tour]").getAttribute("data-tour-index") }));
      report.video[where].seek = t;
      if (Math.abs(t.t - 3) > 0.6) fail(where, `4. daire videoyu ${t.t.toFixed(2)}. saniyeye götürdü (beklenen 3)`);
      if (t.index !== "3" || t.current !== "-,-,-,true,-,-,-") fail(where, `atlama sonrası bölüm ${t.index}, aria-current ${t.current}`);
      // Video ilerledikçe bölüm de ilerler (onTimeUpdate)
      await page.evaluate(() => {
        const el = document.querySelector("#urun video");
        el.currentTime = 5.5;
      });
      await page.waitForFunction(() => document.querySelector("[data-tour]").getAttribute("data-tour-index") === "5", null, { timeout: 4000 }).catch(() => {});
      const idx = await tourIndex(page);
      if (idx !== 5) fail(where, `video 5,5. saniyedeyken bölüm ${idx + 1} (beklenen 6)`);
    }
    if (requests.some((u) => !u.startsWith(B))) fail(where, `dış istek: ${requests.filter((u) => !u.startsWith(B)).slice(0, 2).join(", ")}`);
    if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: kapak, oynat düğmesi, basmadan indirme yok, altyazılı oynatıcı${playable ? ", bölüme atlama ve bölüm takibi" : " (oynatma Chromium'da denetlenir)"}`);
    await ctx.close();
  }

  // B. Oynatmadan önce daireye basınca video o bölümden başlar
  if (playable) {
    const where = "video, oynatmadan bölüm seçimi";
    const n0 = fails.length;
    const { ctx, page, errors } = await newPage(browser, { width: 1440, height: 900 });
    await routeVideo(ctx, { video: VIDEO_OK });
    await openTour(page);
    await page.waitForSelector("[data-tour='video']", { timeout: 8000 });
    await page.click("#tanitim-bolum-6");
    await page.waitForFunction(() => {
      const el = document.querySelector("#urun video");
      return el && el.readyState >= 1 && Math.abs(el.currentTime - 5) < 0.6;
    }, null, { timeout: 8000 }).catch(() => {});
    const t = await page.evaluate(() => ({ t: document.querySelector("#urun video")?.currentTime, current: [...document.querySelectorAll("[data-tour-tabs] button")].map((b) => b.getAttribute("aria-current") || "-").join(",") }));
    report.video[where] = t;
    if (t.t == null || Math.abs(t.t - 5) > 0.6) fail(where, `video ${t.t}. saniyeden başladı (beklenen 5)`);
    if (t.current !== "-,-,-,-,-,true,-") fail(where, `aria-current ${t.current}`);
    if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: 6. daire videoyu ${t.t?.toFixed(2)}. saniyeden başlattı`);
    await ctx.close();
  }

  // C. Dikey telefonda dikey kurgu
  {
    const where = "video 390 dikey";
    const n0 = fails.length;
    const { ctx, page, errors } = await newPage(browser, { width: 390, height: 844 });
    await routeVideo(ctx, { video: { ...VIDEO_OK, portrait: { src: "/tanitim/video/ornek-dikey.webm", poster: "/tanitim/video/kapak-dikey.png" } } });
    await openTour(page);
    await page.waitForSelector("[data-tour='video']", { timeout: 8000 }).catch(() => fail(where, "video durumuna geçilmedi"));
    await page.waitForFunction(() => document.querySelector("[data-video-stage] img")?.getAttribute("src")?.includes("dikey"), null, { timeout: 4000 }).catch(() => {});
    const s = await page.evaluate(() => {
      const st = document.querySelector("[data-video-stage]").getBoundingClientRect();
      return { poster: document.querySelector("[data-video-stage] img")?.getAttribute("src"), ratio: st.width / st.height, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    if (s.poster !== "/tanitim/video/kapak-dikey.png") fail(where, `kapak ${s.poster}`);
    if (Math.abs(s.ratio - 9 / 16) > 0.02) fail(where, `sahne oranı ${s.ratio.toFixed(3)} (beklenen 9:16)`);
    if (s.overflow > 0) fail(where, `yatay taşma ${s.overflow}px`);
    await page.click("[data-video-stage] button");
    await page.waitForSelector("#urun video", { timeout: 5000 }).catch(() => {});
    const src = await page.evaluate(() => document.querySelector("#urun video source")?.getAttribute("src"));
    if (src !== "/tanitim/video/ornek-dikey.webm") fail(where, `video kaynağı ${src}`);
    if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
    report.video[where] = { ...s, src };
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: dikey kapak ve kaynak, oran ${s.ratio.toFixed(3)}`);
    await ctx.close();
  }

  // D. Hatalı bilgi: ekranlar kalır, dış adrese istek gitmez
  const BAD = [
    ["dış adres", { video: { ...VIDEO_OK, src: "https://example.com/v.webm" } }],
    ["altı bölüm", { video: { ...VIDEO_OK, chapters: [0, 1, 2, 3, 4, 5] } }],
    ["sıfırdan başlamayan bölümler", { video: { ...VIDEO_OK, chapters: [0.5, 1, 2, 3, 4, 5, 6] } }],
    ["sırasız bölümler", { video: { ...VIDEO_OK, chapters: [0, 2, 1, 3, 4, 5, 6] } }],
    ["süreyi aşan bölüm", { video: { ...VIDEO_OK, chapters: [0, 1, 2, 3, 4, 5, 9] } }],
    ["desteklenmeyen tür", { video: { ...VIDEO_OK, type: "video/ogg" } }],
    ["dış dikey kaynak", { video: { ...VIDEO_OK, portrait: { src: "https://example.com/d.webm", poster: "/tanitim/video/kapak-dikey.png" } } }],
    ["404", { status: 404 }],
    ["bozuk JSON", "{video:"],
  ];
  const results = [];
  for (const [label, manifest] of BAD) {
    const where = `video, hatalı bilgi (${label})`;
    const { ctx, page, errors, requests } = await newPage(browser, { width: 1440, height: 900 });
    await routeVideo(ctx, manifest);
    const got = page.waitForResponse((r) => new URL(r.url()).pathname === MANIFEST, { timeout: 8000 }).catch(() => null);
    await openTour(page);
    const res = await got;
    await wait(500);
    const s = await page.evaluate(() => ({ mode: document.querySelector("[data-tour]").getAttribute("data-tour"), video: !!document.querySelector("#urun video"), stage: !!document.querySelector("[data-video-stage]") }));
    const ext = requests.filter((u) => !u.startsWith(B));
    const errs = errors.filter((e) => !(manifest.status === 404 && /404|Failed to load resource/i.test(e)));
    results.push(`${label}: ${s.mode}`);
    if (!res) fail(where, "video bilgisi istenmedi");
    if (s.mode !== "screens" || s.video || s.stage) fail(where, `kabul edildi: ${JSON.stringify(s)}`);
    if (ext.length) fail(where, `dış istek: ${ext.slice(0, 2).join(", ")}`);
    if (errs.length) fail(where, `hata: ${errs.slice(0, 2).join(" | ")}`);
    await ctx.close();
  }
  report.video.rejected = results;
  console.log(`${fails.some((f) => f.startsWith("video, hatalı")) ? "✗" : "✓"} video, hatalı bilgi: ${BAD.length} durumun hepsinde ekranlar kaldı, dış istek yok`);
}

// ------------------------------------------------------------------------------------------------------------
// 4. JavaScript kapalı
async function noJs(browser) {
  for (const width of [390, 1440]) {
    const where = `JavaScript kapalı ${width}`;
    const n0 = fails.length;
    const { ctx, page } = await newPage(browser, { width, height: width < 800 ? 844 : 900, js: false });
    await page.goto(B + "/", { waitUntil: "load" });
    await wait(300);
    const s = await page.evaluate(() => {
      const shown = (el) => !!el && el.getClientRects().length > 0;
      const pairs = document.querySelector("#karsilastirma [data-comparison-pairs]");
      const firstRow = pairs?.querySelector("li[data-row] dl");
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        tabs: shown(document.querySelector("[data-tour-tabs]")),
        nav: [...document.querySelectorAll("[data-tour-nav]")].some(shown),
        panels: [...document.querySelectorAll("[data-chapter-panel]")].filter(shown).length,
        h3: [...document.querySelectorAll("#urun [data-chapter-panel] h3")].filter(shown).length,
        status: shown(document.querySelector("[data-video-status]")),
        radios: shown(document.querySelector("[data-family-picker] [role='radiogroup']")),
        families: [...document.querySelectorAll("[data-family-panel]")].filter(shown).map((p) => p.getAttribute("data-family-panel")),
        table: shown(document.querySelector("#karsilastirma [data-comparison-table]")),
        pairCols: firstRow ? [...firstRow.children].filter(shown).length : 0,
        pairHead: pairs ? [...pairs.querySelectorAll("[data-pair-strip] span[aria-hidden]")].filter(shown).map((x) => x.textContent.trim()) : [],
        selects: pairs ? [...pairs.querySelectorAll("button[aria-label$='paket']")].filter(shown).length : 0,
      };
    });
    report.noJs[where] = s;
    if (s.overflow > 0) fail(where, `yatay taşma ${s.overflow}px`);
    if (s.tabs || s.nav) fail(where, "çalışmayan bölüm seçici ya da önceki/sonraki düğmeleri görünüyor");
    if (s.panels !== 7 || s.h3 !== 7) fail(where, `tanıtım: ${s.panels} panel, ${s.h3} başlık (beklenen yedi bölüm alt alta)`);
    if (!s.status) fail(where, "video durum cümlesi yok");
    if (s.radios) fail(where, "çalışmayan paket seçim kutuları görünüyor");
    if (JSON.stringify(s.families) !== '["ogrenci","kocluk","kurum"]') fail(where, `paket panelleri: ${s.families.join(",")}`);
    if (width >= 768 && !s.table) fail(where, "karşılaştırma tablosu yok");
    if (width < 768) {
      if (s.pairCols !== 3) fail(where, `telefondaki karşılaştırmada ${s.pairCols} sütun (beklenen 3)`);
      if (s.selects) fail(where, "çalışmayan seçim kutuları görünüyor");
      if (JSON.stringify(s.pairHead) !== '["Öğrenci Platformu","Kişisel Koçluk","Kurumsal Çözüm"]') fail(where, `sütun adları: ${s.pairHead.join(",")}`);
    }
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: ${s.panels} bölüm alt alta, ${s.families.length} paket paneli${width < 768 ? `, karşılaştırmada ${s.pairCols} sütun` : ", tablo"}`);
    await ctx.close();
  }
}

// ------------------------------------------------------------------------------------------------------------
// 5. Derin bağlantılar
async function deepLinks(browser) {
  const cases = [
    ["/#urun", "urun"],
    ["/#sss", "sss"],
    ["/#paket-kocluk", "paket-kocluk"],
    ["/fiyatlandirma#karsilastirma", "karsilastirma"],
  ];
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const [url, id] of cases) {
      const where = `${url} ${width}`;
      const n0 = fails.length;
      const { ctx, page, errors } = await newPage(browser, { width, height });
      await page.goto(B + url, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
      if (id === "paket-kocluk") await page.waitForFunction(() => document.querySelector("[data-family-panel='kocluk']")?.getClientRects().length > 0, null, { timeout: 5000 }).catch(() => {});
      await wait(400);
      const s = await page.evaluate((i) => {
        const shown = (el) => el.getClientRects().length > 0;
        return { top: Math.round(document.getElementById(i).getBoundingClientRect().top), family: [...document.querySelectorAll("[data-family-panel]")].filter(shown).map((p) => p.getAttribute("data-family-panel")), checked: document.querySelector("[data-family-picker] [role='radio'][aria-checked='true']")?.textContent };
      }, id);
      report.deepLink[where] = s;
      if (Math.abs(s.top - 72) > 40) fail(where, `hedef ${s.top}px'te (beklenen ≈ 72px, sabit üst çubuğun altı)`);
      if (id === "paket-kocluk" && (JSON.stringify(s.family) !== '["kocluk"]' || !s.checked?.includes("Kişisel Koçluk"))) fail(where, `seçili paket: ${s.family.join(",")} / ${s.checked}`);
      if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
      console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: hedef ${s.top}px${id === "paket-kocluk" ? `, panel ${s.family.join(",")}` : ""}`);
      await ctx.close();
    }
  }
}

// ------------------------------------------------------------------------------------------------------------
// 6. Paket seçici
/** Koşul en çok 5 saniyede sağlanır mı? Sağlanınca hemen döner. */
const becomes = (page, fn) => page.waitForFunction(fn, null, { timeout: 5000 }).then(() => true, () => false);

async function picker(browser) {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const where = `paket seçici ${width}`;
    const n0 = fails.length;
    const { ctx, page, errors } = await newPage(browser, { width, height });
    await page.goto(B + "/", { waitUntil: "load" });
    await hydrated(page, "[data-family-picker] [role='radio']");
    const state = () =>
      page.evaluate(() => {
        const shown = (el) => el.getClientRects().length > 0;
        const panel = [...document.querySelectorAll("[data-family-panel]")].find(shown);
        const facts = panel ? Object.fromEntries([...panel.querySelectorAll("dt")].map((dt) => [dt.textContent.replace("Öneri", "").trim(), dt.nextElementSibling?.textContent.trim()])) : {};
        return {
          panels: [...document.querySelectorAll("[data-family-panel]")].filter(shown).map((p) => p.getAttribute("data-family-panel")),
          checked: [...document.querySelectorAll("[data-family-picker] [role='radio']")].map((r) => r.getAttribute("aria-checked") === "true"),
          hash: location.hash,
          history: history.length,
          price: facts["Fiyat"],
          cta: panel?.querySelector("aside a")?.textContent.trim(),
          focus: document.activeElement?.getAttribute("role"),
        };
      });
    const s0 = await state();
    if (JSON.stringify(s0.panels) !== '["ogrenci"]' || JSON.stringify(s0.checked) !== "[true,false,false]") fail(where, `başlangıç: ${JSON.stringify(s0)}`);
    await page.click("[data-family-picker] [role='radio']:has-text('Kişisel Koçluk')");
    const s1 = await state();
    if (JSON.stringify(s1.panels) !== '["kocluk"]' || s1.hash !== "#paket-kocluk") fail(where, `tıklama: panel ${s1.panels}, adres ${s1.hash}`);
    if (s1.history !== s0.history) fail(where, `seçim geçmişe kayıt ekledi (${s0.history} → ${s1.history})`);
    // Radix RadioGroup ok tuşuyla seçimi, odak yeni seçeneğe geldiği anda tuş hâlâ basılıysa yapar; odağı da tuştan sonraki
    // görevde taşır. Bu yüzden tuş sabit bir süre değil, odak taşınana kadar basılı tutulur: sayfa o anda meşgulse sabit süre
    // dolar, tuş odaktan önce bırakılmış olur. Bekleme sınırlıdır; odak taşınmazsa ya da seçim onu izlemezse test kalır.
    await page.keyboard.down("ArrowRight");
    const moved = await becomes(page, () => [...document.querySelectorAll("[data-family-picker] [role='radio']")].indexOf(document.activeElement) === 2);
    await page.keyboard.up("ArrowRight");
    if (!moved) fail(where, "sağ ok: odak üçüncü seçeneğe geçmedi");
    await becomes(page, () => location.hash === "#paket-kurum");
    const s2 = await state();
    if (JSON.stringify(s2.panels) !== '["kurum"]' || JSON.stringify(s2.checked) !== "[false,false,true]" || s2.hash !== "#paket-kurum" || s2.focus !== "radio") fail(where, `sağ ok: panel ${s2.panels}, seçili ${s2.checked}, adres ${s2.hash}, odak ${s2.focus}`);
    for (const s of [s0, s1, s2]) if (s.price !== "Henüz belirlenmedi") fail(where, `${s.panels[0]}: fiyat "${s.price}"`);
    const ctas = [s0.cta, s1.cta, s2.cta];
    if (JSON.stringify(ctas) !== JSON.stringify(["Öğrenci olarak başla", "Öğrenci olarak başla", "Kurumunu yönet"])) fail(where, `düğmeler: ${ctas.join(" / ")}`);
    report.picker[where] = { panels: [s0, s1, s2].map((s) => s.panels[0]), hashes: [s1.hash, s2.hash], ctas };
    if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: tıklama ve ok tuşu, adres ${s1.hash} → ${s2.hash}, geçmiş değişmedi, fiyat yok`);
    await ctx.close();
  }
}

// ------------------------------------------------------------------------------------------------------------
// 7. Karşılaştırma

/** Klavyeyle geri giderken (Shift+Tab) her satır bağlantısı görünür kalmalı: kaydırırken üstte kalan başlık satırı ya da
 *  seçim şeridi odaktaki bağlantıyı tamamen örtmemeli (WCAG 2.4.11). Örtülen bağlantıların adlarını döndürür. */
async function stickyFocus(page, scopeSel) {
  const n = await page.evaluate((sel) => {
    const as = [...document.querySelectorAll(`${sel} a`)].filter((a) => a.getClientRects().length > 0);
    as[as.length - 1].focus();
    return as.length;
  }, scopeSel);
  const covered = [];
  let seen = 1;
  for (let i = 0; i < n + 5; i++) {
    await page.keyboard.press("Shift+Tab");
    const r = await page.evaluate((sel) => {
      const el = document.activeElement;
      if (!el || !el.closest(sel) || el.tagName !== "A") return null;
      const b = el.getBoundingClientRect();
      const pts = [[b.left + 2, b.top + b.height / 2], [b.left + b.width / 2, b.top + b.height / 2], [b.right - 2, b.top + b.height / 2]];
      const hidden = pts.filter(([x, y]) => {
        if (y < 0 || y > innerHeight) return true;
        const t = document.elementFromPoint(x, y);
        return !t || (!el.contains(t) && !t.contains(el));
      }).length;
      return { label: el.textContent.trim().slice(0, 40), hidden: hidden === pts.length };
    }, scopeSel);
    if (!r) break;
    seen++;
    if (r.hidden) covered.push(r.label);
  }
  return { links: n, seen, covered };
}

async function comparison(browser) {
  // Telefonda iki sütun
  {
    const where = "karşılaştırma 390";
    const n0 = fails.length;
    const { ctx, page, errors } = await newPage(browser, { width: 390, height: 844 });
    await page.goto(B + "/", { waitUntil: "load" });
    await hydrated(page, "#karsilastirma button[aria-label='Soldaki paket']");
    const state = () =>
      page.evaluate(() => {
        const box = document.querySelector("#karsilastirma [data-comparison-pairs]");
        const shown = (el) => el.getClientRects().length > 0;
        const row = box.querySelector("li[data-row='odeyen']") || box.querySelector("li[data-row]");
        return {
          pairs: box.getAttribute("data-comparison-pairs"),
          names: [...row.querySelectorAll("dl > div")].filter(shown).map((d) => d.querySelector("dt").textContent),
          cells: [...row.querySelectorAll("dl > div")].filter(shown).map((d) => d.querySelector("dd").textContent.trim()),
          rows: box.querySelectorAll("li[data-row]").length,
          left: box.querySelector("button[aria-label='Soldaki paket']").textContent.trim(),
          right: box.querySelector("button[aria-label='Sağdaki paket']").textContent.trim(),
        };
      });
    const choose = async (side, name) => {
      await page.click(`#karsilastirma button[aria-label='${side}']`);
      await page.click(`[role='option']:has-text('${name}')`);
      await wait(150);
    };
    const s0 = await state();
    await choose("Soldaki paket", "Kurumsal Çözüm");
    const s1 = await state();
    await choose("Sağdaki paket", "Kurumsal Çözüm");
    const s2 = await state();
    report.comparison[where] = { s0, s1, s2 };
    if (s0.pairs !== "ogrenci,kocluk" || JSON.stringify(s0.names) !== '["Öğrenci Platformu","Kişisel Koçluk"]') fail(where, `başlangıç: ${s0.pairs} ${s0.names}`);
    if (s1.pairs !== "kurum,kocluk" || s1.left !== "Kurumsal Çözüm" || JSON.stringify(s1.names) !== '["Kurumsal Çözüm","Kişisel Koçluk"]') fail(where, `soldaki seçim: ${s1.pairs} ${s1.names}`);
    if (s2.pairs !== "kocluk,kurum" || s2.left !== "Kişisel Koçluk" || s2.right !== "Kurumsal Çözüm") fail(where, `aynı paket seçilince yer değiştirme: ${s2.pairs} (${s2.left} / ${s2.right})`);
    if (s1.cells[0] !== "Kurum") fail(where, `"Kim öder" satırı Kurumsal Çözüm için "${s1.cells[0]}"`);
    const sf = await stickyFocus(page, "#karsilastirma [data-comparison-pairs]");
    report.comparison[where].stickyFocus = sf;
    if (sf.seen < sf.links) fail(where, `geri giderken ${sf.seen}/${sf.links} bağlantıya gelindi`);
    if (sf.covered.length) fail(where, `geri giderken seçim şeridinin altında kalan bağlantı: ${sf.covered.slice(0, 3).join(" | ")}`);
    if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: ${s0.rows} satır, iki sütun, seçim ve yer değiştirme (${s0.pairs} → ${s1.pairs} → ${s2.pairs}), geri giderken ${sf.seen} bağlantı görünür`);
    await ctx.close();
  }
  // Geniş ekranda tablo ve üstte kalan başlık satırı
  {
    const where = "karşılaştırma 1440";
    const n0 = fails.length;
    const { ctx, page, errors } = await newPage(browser, { width: 1440, height: 900 });
    await page.goto(B + "/", { waitUntil: "load" });
    const s = await page.evaluate(() => {
      const t = document.querySelector("#karsilastirma [data-comparison-table]");
      const mid = t.querySelectorAll("tr[data-row]")[Math.floor(t.querySelectorAll("tr[data-row]").length / 2)];
      window.scrollTo(0, mid.getBoundingClientRect().top + scrollY - 300);
      return { head: [...t.querySelectorAll("thead th")].map((th) => th.textContent.trim()), caption: t.querySelector("caption")?.textContent, rows: t.querySelectorAll("tr[data-row]").length };
    });
    await wait(200);
    const top = await page.evaluate(() => Math.round(document.querySelector("#karsilastirma [data-comparison-table] thead th").getBoundingClientRect().top));
    report.comparison[where] = { ...s, stickyTop: top };
    if (JSON.stringify(s.head) !== JSON.stringify(["Özellik", "Öğrenci Platformu", "Kişisel Koçluk", "Kurumsal Çözüm"])) fail(where, `başlıklar: ${s.head.join(", ")}`);
    if (s.caption !== "Üç paketin temel farkları") fail(where, `tablo adı: ${s.caption}`);
    if (Math.abs(top - 64) > 2) fail(where, `kaydırırken başlık satırı ${top}px'te (beklenen 64, üst çubuğun altı)`);
    const sf = await stickyFocus(page, "#karsilastirma [data-comparison-table]");
    report.comparison[where].stickyFocus = sf;
    if (sf.seen < sf.links) fail(where, `geri giderken ${sf.seen}/${sf.links} bağlantıya gelindi`);
    if (sf.covered.length) fail(where, `geri giderken başlık satırının altında kalan bağlantı: ${sf.covered.slice(0, 3).join(" | ")}`);
    if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
    console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: ${s.rows} satır, başlık satırı kaydırırken ${top}px'te, geri giderken ${sf.seen} bağlantı görünür`);
    await ctx.close();
  }
}

// ------------------------------------------------------------------------------------------------------------
// 8. Ana sayfa içeriği (1440 × 900, açık tema)
async function content(browser) {
  const where = "içerik";
  const n0 = fails.length;
  const { ctx, page, errors } = await newPage(browser, { width: 1440, height: 900 });
  await page.goto(B + "/", { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  await hydrated(page, "[data-sharing-demo] [role='switch']");

  // Paylaşım örneği
  const storage = () => page.evaluate(() => JSON.stringify({ l: Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]), s: Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k)]), c: document.cookie }));
  const st0 = await storage();
  await page.evaluate(() => document.querySelector("[data-sharing-demo]").scrollIntoView({ block: "center" }));
  const sum0 = await page.textContent("[data-sharing-summary]");
  const switches = page.locator("[data-sharing-demo] [role='switch']");
  const n = await switches.count();
  const last = switches.nth(n - 1);
  const checked0 = await last.getAttribute("aria-checked");
  await last.click();
  await wait(150);
  const sum1 = await page.textContent("[data-sharing-summary]");
  const checked1 = await last.getAttribute("aria-checked");
  await last.press("Space");
  await wait(150);
  const sum2 = await page.textContent("[data-sharing-summary]");
  const st1 = await storage();
  report.sharing = { switches: n, sum0, sum1, sum2 };
  if (n !== 4) fail("paylaşım", `${n} anahtar (beklenen 4)`);
  if (checked0 === checked1) fail("paylaşım", "anahtar tıklamayla değişmedi");
  if (sum0 === sum1) fail("paylaşım", "özet anahtarla değişmedi");
  if (!/gün sonu notları/i.test(sum1.split("Koçun görmez")[0])) fail("paylaşım", `açılan anahtar "görür" kısmına geçmedi: ${sum1}`);
  if (sum2 !== sum0) fail("paylaşım", "Boşluk tuşuyla geri alınamadı");
  if (st0 !== st1) fail("paylaşım", "tarayıcıya veri yazıldı");
  if (!(await page.getAttribute("[data-sharing-summary]", "aria-live"))) fail("paylaşım", "özet aria-live taşımıyor");

  // SSS: iki grup, 16 soru; tıklama ve klavyeyle açılıp kapanır
  const faqInfo = await page.evaluate(() => ({ count: document.querySelectorAll("#sss [data-faq]").length, groups: [...document.querySelectorAll("#sss [data-faq-group]")].map((g) => g.getAttribute("data-faq-group")) }));
  const faq = page.locator("#sss [data-faq]").first();
  const summary = faq.locator("summary");
  await summary.scrollIntoViewIfNeeded();
  const open = () => faq.evaluate((d) => d.open);
  const o0 = await open();
  await summary.click();
  const o1 = await open();
  await summary.click();
  const o2 = await open();
  await summary.focus();
  await page.keyboard.press("Enter");
  const o3 = await open();
  await page.keyboard.press("Space");
  const o4 = await open();
  report.faq = { ...faqInfo, states: [o0, o1, o2, o3, o4] };
  if (JSON.stringify([o0, o1, o2, o3, o4]) !== JSON.stringify([false, true, false, true, false])) fail("SSS", `açılıp kapanma: ${JSON.stringify([o0, o1, o2, o3, o4])}`);
  if (faqInfo.count !== 16 || JSON.stringify(faqInfo.groups) !== '["kullanim","odeme"]') fail("SSS", `${faqInfo.count} soru, gruplar ${faqInfo.groups.join(",")} (beklenen 16; kullanım ve ödeme)`);

  // Metin
  const text = await pageText(page);
  const found = checkText("metin", text);
  report.text = { length: text.length, banned: found, sampleTags: (text.match(/Örnek veri/g) || []).length };
  const REQUIRED = [
    [PHOTO_NOTE, "fotoğraf notu (altbilgi)"],
    [VIDEO_STATUS, "videonun hazır olmadığı"],
    ["Fiyatlar henüz belirlenmedi", "paketlerde fiyat durumu"],
    ["Platform koçla görüşme ayarlamaz ve görüşme sayısı vaat etmez.", "görüşme vaadi yok"],
    ["öğrenci arayan koçlardan biri sana atanır", "koçu olmayana koç atanması"],
    ["iletişim bilgileri henüz eklenmedi", "iletişim durumu"],
    ["Şimdilik yalnızca YKS: TYT, AYT ve YDT.", "ilk ekrandaki bilgi"],
  ];
  for (const [t, why] of REQUIRED) if (!text.includes(t)) fail("metin", `zorunlu cümle yok: ${why}`);
  const prices = await page.evaluate(() => [...document.querySelectorAll("tr[data-row='fiyat'] td, li[data-row='fiyat'] dd")].map((c) => c.textContent.trim()));
  if (!prices.length || prices.some((p) => p !== "Henüz belirlenmedi")) fail("metin", `fiyat satırı: ${prices.join(" / ")}`);

  // Bağlantılar
  report.links["/"] = await checkLinks("bağlantı", page, "/");

  if (errors.length) fail(where, `hata: ${errors.slice(0, 3).join(" | ")}`);
  console.log(`${failedSince(n0) ? "✗" : "✓"} içerik: paylaşım örneği, SSS (${faqInfo.count} soru), metin (${found.length} yasak, ${REQUIRED.length} zorunlu cümle), ${report.links["/"].local.length} # ve ${report.links["/"].internal} iç bağlantı`);
  await ctx.close();
}

// ------------------------------------------------------------------------------------------------------------
// 9. Paket sayfası
async function pricing(browser) {
  let keyRows = null;
  {
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900 });
    await page.goto(B + "/", { waitUntil: "load" });
    keyRows = await page.$$eval("#karsilastirma [data-comparison-table] tr[data-row]", (rs) => rs.map((r) => r.getAttribute("data-row")));
    await ctx.close();
  }
  for (const width of [390, 1440])
    for (const theme of ["light", "dark"]) {
      const where = `/fiyatlandirma ${width} ${theme}`;
      const n0 = fails.length;
      const { ctx, page, errors, requests } = await newPage(browser, { width, height: width < 800 ? 844 : 900, theme });
      await page.goto(B + "/fiyatlandirma", { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
      const s = await page.evaluate(() => {
        const shown = (el) => !!el && el.getClientRects().length > 0;
        const main = document.getElementById("icerik");
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          h1: [...document.querySelectorAll("h1")].map((x) => x.textContent.trim()),
          sections: [...main.querySelectorAll("section[id]")].map((x) => x.id),
          radios: document.querySelectorAll("[data-family-picker] [role='radio']").length,
          tableRows: [...document.querySelectorAll("#karsilastirma [data-comparison-table] tr[data-row]")].map((r) => r.getAttribute("data-row")),
          pairRows: document.querySelectorAll("#karsilastirma [data-comparison-pairs] li[data-row]").length,
          table: shown(document.querySelector("#karsilastirma [data-comparison-table]")),
          pairs: shown(document.querySelector("#karsilastirma [data-comparison-pairs]")),
          periodsTable: shown(document.querySelector("[data-periods-table]")),
          periodsList: shown(document.querySelector("[data-periods-list]")),
          faqGroups: [...document.querySelectorAll("#sss [data-faq-group]")].map((g) => g.getAttribute("data-faq-group")),
          faq: document.querySelectorAll("#sss [data-faq]").length,
        };
      });
      const row = { where, overflow: s.overflow, rows: s.tableRows.length, faq: s.faq };
      report.pricing.push(row);
      if (s.overflow > 0) fail(where, `yatay taşma ${s.overflow}px`);
      if (s.h1.length !== 1 || s.h1[0] !== PRICING_H1) fail(where, `h1: ${JSON.stringify(s.h1)}`);
      if (JSON.stringify(s.sections) !== JSON.stringify(PRICING_SECTIONS)) fail(where, `bölümler: ${s.sections.join(",")}`);
      if (s.radios !== 3) fail(where, `${s.radios} paket seçeneği`);
      if (s.tableRows.length !== s.pairRows) fail(where, `tablo ${s.tableRows.length} satır, telefon düzeni ${s.pairRows} satır`);
      if (!(s.tableRows.length > keyRows.length) || keyRows.some((k) => !s.tableRows.includes(k))) fail(where, `bütün karşılaştırma ana sayfadaki temel satırları kapsamıyor (${s.tableRows.length} / ${keyRows.length})`);
      const wide = width >= 768;
      if (s.table !== wide || s.pairs === wide) fail(where, `karşılaştırma düzeni: tablo ${s.table}, iki sütun ${s.pairs}`);
      if (s.periodsTable !== wide || s.periodsList === wide) fail(where, `dönemler düzeni: tablo ${s.periodsTable}, liste ${s.periodsList}`);
      if (JSON.stringify(s.faqGroups) !== '["odeme"]' || s.faq !== 9) fail(where, `SSS: ${s.faqGroups.join(",")} grubu, ${s.faq} soru (beklenen yalnızca ödeme ve üyelik, 9 soru)`);
      if (width === 1440 && theme === "light") {
        const text = await pageText(page);
        checkText(`${where} metin`, text);
        for (const t of ["Fiyatlar henüz belirlenmedi", "Bu önizlemede ödeme alınmaz."]) if (!text.includes(t)) fail(`${where} metin`, `zorunlu cümle yok: "${t}"`);
        report.links["/fiyatlandirma"] = await checkLinks(`${where} bağlantı`, page, "/fiyatlandirma");
      }
      const ext = requests.filter((u) => !u.startsWith(B));
      if (ext.length) fail(where, `dış istek: ${ext.slice(0, 2).join(", ")}`);
      if (errors.length) fail(where, `hata: ${errors.slice(0, 2).join(" | ")}`);
      console.log(`${failedSince(n0) ? "✗" : "✓"} ${where}: ${s.tableRows.length} karşılaştırma satırı, dönemler ${wide ? "tablo" : "liste"}, ${s.faq} soru`);
      await ctx.close();
    }
}

// ------------------------------------------------------------------------------------------------------------
// 10. Görsel dosyaları ve bütçe
function files() {
  const shotsTs = fs.readFileSync(path.join(root, "src", "components", "public", "landing", "shots.ts"), "utf8");
  const device = {};
  for (const m of shotsTs.matchAll(/(telefon|dizustu): \{ width: (\d+), height: (\d+), files: \[([\d, ]+)\] \}/g)) device[m[1]] = { w: +m[2], h: +m[3], files: m[4].split(",").map((x) => +x.trim()) };
  const block = shotsTs.slice(shotsTs.indexOf("export const SHOTS"));
  const shots = [...block.matchAll(/^ {2}"?([a-z-]+)"?: \{\s*\n\s*device: "(telefon|dizustu)"/gm)].map((m) => ({ id: m[1], device: m[2] }));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "public", "tanitim", "ekran", "ekranlar.json"), "utf8"));
  const byName = new Map(manifest.ekranlar.flatMap((e) => e.dosyalar.map((d) => [d.ad, { ...d, entry: e }])));
  let checked = 0;
  if (shots.length !== 11) fail("dosyalar", `shots.ts'te ${shots.length} ekran (beklenen 11)`);
  if (byName.size !== shots.length * 8) fail("dosyalar", `ekranlar.json'da ${byName.size} dosya (beklenen ${shots.length * 8})`);
  for (const s of shots) {
    const d = device[s.device];
    for (const theme of ["acik", "koyu"])
      for (const w of d.files)
        for (const fmt of ["avif", "webp"]) {
          const name = `${s.id}-${theme}-${w}.${fmt}`;
          const f = byName.get(name);
          checked++;
          if (!f) {
            fail("dosyalar", `${name} ekranlar.json'da yok`);
            continue;
          }
          if (f.entry.cihaz !== s.device || f.entry.css[0] !== d.w || f.entry.css[1] !== d.h) fail("dosyalar", `${name}: cihaz/boyut shots.ts ile farklı`);
          if (f.genislik !== w || f.yukseklik !== Math.round((w * d.h) / d.w)) fail("dosyalar", `${name}: ${f.genislik}×${f.yukseklik}`);
          if (f.bayt > (fmt === "avif" ? 50 : 80) * 1024) fail("dosyalar", `${name}: ${(f.bayt / 1024).toFixed(1)} KB bütçeyi aşıyor`);
          if (!fs.existsSync(path.join(root, "public", "tanitim", "ekran", name))) fail("dosyalar", `${name} dosyası yok`);
        }
  }
  const photos = JSON.parse(fs.readFileSync(path.join(root, "public", "tanitim", "foto", "fotograflar.json"), "utf8")).fotograflar;
  let photoFiles = 0;
  for (const p of photos)
    for (const d of p.dosyalar) {
      photoFiles++;
      if (d.bayt > p.butce) fail("dosyalar", `${d.ad}: ${(d.bayt / 1024).toFixed(1)} KB, bütçe ${(p.butce / 1024).toFixed(0)} KB`);
      if (d.genislik > p.kaynak.genislik) fail("dosyalar", `${d.ad}: kaynaktan geniş (büyütülmüş)`);
      if (!fs.existsSync(path.join(root, "public", "tanitim", "foto", d.ad))) fail("dosyalar", `${d.ad} dosyası yok`);
    }
  // Video yeri: yayındaki bilgi boş olmalı (video hazır değil); test dosyaları public/ altına konmamalı.
  const live = JSON.parse(fs.readFileSync(path.join(root, "public", "tanitim", "video", "video.json"), "utf8"));
  if (live.video !== null) fail("dosyalar", "public/tanitim/video/video.json dolu: video hazır değilken boş (null) kalmalı");
  const stray = fs.readdirSync(path.join(root, "public", "tanitim", "video")).filter((f) => f !== "video.json");
  if (stray.length) fail("dosyalar", `public/tanitim/video/ altında beklenmeyen dosya: ${stray.join(", ")}`);
  report.files = { shots: shots.length, shotFiles: checked, photos: photos.length, photoFiles };
  console.log(`${fails.some((f) => f.startsWith("dosyalar")) ? "✗" : "✓"} dosyalar: ${shots.length} ekran × 2 tema × 2 genişlik × 2 biçim = ${checked} dosya; ${photos.length} fotoğraf, ${photoFiles} dosya; video bilgisi boş`);
}

(async () => {
  files();
  const browser = await engine.launch();
  try {
    await sizes(browser);
    await heroPreload(browser);
    await tour(browser);
    await video(browser);
    await noJs(browser);
    await deepLinks(browser);
    await picker(browser);
    await comparison(browser);
    await content(browser);
    await pricing(browser);
  } finally {
    await browser.close();
  }
  report.fails = fails;
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
  if (fails.length) {
    console.log(`\n${fails.length} sorun:`);
    for (const f of fails) console.log("  - " + f);
  }
  console.log(`\nSONUÇ: ${fails.length ? `BAŞARISIZ (${fails.length} sorun)` : `BAŞARILI (${report.sizes.length} boyut/tema × 7 bölüm, fotoğraf önyüklemesi, tanıtım, video, JavaScript kapalı, derin bağlantılar, paket seçici, karşılaştırma, içerik, paket sayfası, dosyalar)`}`);
  process.exit(fails.length ? 1 : 0);
})();
