// Telefonda pencere ve çekmece düzeni: ortak altyapıyı (src/components/ui/dialog.tsx, sheet.tsx) kullanan pencereler.
// Her durum üç telefon ölçüsünde açılır (393×852: iPhone 16 tam ekran; 393×695: iPhone 16 Safari'nin görünür alanı;
// 375×667: iPhone SE) ve şunlar ölçülür:
//   P1 pencere görünümün içinde; yatay taşma yok.
//   P2 başlık, gövde ve alt bölüm üst üste binmiyor: içerik alt bölümün arkasında kalmıyor.
//   P3 gövde kalan yüksekliği kullanıyor: içerik sığmıyorsa pencere en büyük yüksekliğine ulaşmış ve gövde en az 96 px.
//   P4 gövde sonuna dek kayıyor; son içerik gövdenin görünen alanına geliyor.
//   P5 pencere kabının kendisi kaymıyor: içinde hiçbir öğe kabın dışına taşmıyor ve her odaklanabilir öğeye (görünmez
//      "gönder" düğmesi ve dosya girişi dahil) odak verildikten sonra başlık ile "Kapat" yerinde.
//   P6 bütün denetimler görünür alana getirilebiliyor ve üstleri kapalı değil.
//   P7 dokunmatik kaydırma (CDP dokunma olayları, yalnızca Chromium) gövdeyi kaydırır; sayfayı ve başlığı kaydırmaz.
//   P8 motordan bağımsız koruma: yüksekliği içeriğe göre belirlenen (`fit-content`) esnek pencerede kayan gövdenin
//      esnek tabanı `auto`.
//   K) Korumanın kendisi denenir: gövde sınıfı `flex-auto` yerine `flex-1` yapılınca P8 bunu yakalar.
//   Z) sayfa hatası yok.
// Neden P8: WebKit (iPhone Safari) `height: fit-content` + `flex: 1 1 0%` birleşiminde gövdeyi yalnızca dolgusu kadar
// (24 px) bırakır; içerik başlık ile alt bölüm arasında kaybolur. Chromium bunu çökertmez, bu yüzden Chromium'da ölçülen
// P1–P7 o hatayı GÖRMEZ. P8 hesaplanan stile bakar; sonucu her motorda aynıdır.
// Koçun görev ayrıntısı çekmecesi burada yok: açılması için önce görev atanması gerekir; o pencere plan-mobil.cjs'te ölçülür.
// Veriler sentetiktir (örnek öğrenci, tests/fixtures/odev/). Gerçek bir iPhone'da Safari testi DEĞİLDİR: Chromium emülasyonudur.
// Kullanım: BASE_URL=http://localhost:3100 node tests/pencere-mobil.cjs [çıktı.json]   (STATIK=1: statik çıktı)
//           PENCERE_GORUNTU=<klasör> verilirse her durumun ekran görüntüsü oraya yazılır.
const fs = require("fs");
const path = require("path");
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const STATIK = process.env.STATIK === "1";
const OUT = process.argv[2];
const SHOTS = process.env.PENCERE_GORUNTU || "";
const FX = path.join(__dirname, "fixtures", "odev", "koc-excel-tr.csv");

const VIEWPORTS = [
  { name: "393×852", width: 393, height: 852 },
  { name: "393×695", width: 393, height: 695 },
  { name: "375×667", width: 375, height: 667 },
];
const canon = (r) => {
  if (!STATIK) return r;
  const [p, q] = r.split("?");
  return (p.endsWith("/") ? p : p + "/") + (q ? "?" + q : "");
};
const PLAN = "/koc/ogrenciler/elif?sekme=plan";
const dialog = (p) => p.locator('[role="dialog"],[role="alertdialog"]').last();

/** Durumlar: `kind` pencerenin hangi ortak bileşenle kurulduğunu söyler (rapor için); ölçüm hepsinde aynıdır. */
const STATES = [
  { id: "sablon", name: "Koç · Şablondan uygula", kind: "pencere", url: PLAN, open: (p) => p.getByRole("button", { name: "Şablondan uygula" }).tap() },
  { id: "yukle-secim", name: "Koç · Dosyadan program yükle (dosya seçimi)", kind: "pencere, telefonda çekmece", url: PLAN, open: (p) => p.getByRole("button", { name: "Dosyadan yükle" }).tap() },
  {
    id: "yukle-sonuc", name: "Koç · Dosyadan program yükle (önizleme)", kind: "pencere, telefonda çekmece", url: PLAN,
    open: async (p) => {
      await p.getByRole("button", { name: "Dosyadan yükle" }).tap();
      await dialog(p).waitFor();
      await p.locator('[data-testid="program-dosya"]').setInputFiles(FX);
      await p.waitForFunction(() => { const d = document.querySelector('[role="dialog"]'); return d && /görev okundu/.test(d.textContent) && !d.textContent.includes("okunuyor"); }, null, { timeout: 30000 });
    },
  },
  { id: "koc-gorev-ekle", name: "Koç · Plana görev ekle", kind: "çekmece", url: PLAN, open: (p) => p.getByRole("button", { name: "Görev ekle", exact: true }).first().tap() },
  { id: "koc-sablon-duzenle", name: "Koç · Şablonu düzenle", kind: "çekmece", url: "/koc/sablonlar", open: (p) => p.getByRole("button", { name: /^Düzenle/ }).first().tap() },
  { id: "hesap-sil", name: "Koç · Hesabını sil", kind: "pencere", url: "/koc/hesap", open: (p) => p.locator("[data-rights-delete]").tap() },
  {
    id: "hesap-sil-hata", name: "Koç · Hesabını sil (hata durumu)", kind: "pencere", url: "/koc/hesap",
    open: async (p) => {
      await p.locator("[data-rights-delete]").tap();
      await dialog(p).waitFor();
      await p.locator("[data-rights-confirm]").tap();
      await dialog(p).locator("[aria-invalid='true']").first().waitFor();
    },
  },
  { id: "veri-indir", name: "Koç · Verilerimi indir", kind: "pencere", url: "/koc/hesap", open: (p) => p.locator("[data-rights-export]").tap() },
  { id: "aydinlatma", name: "Giriş · Aydınlatma metni", kind: "pencere", url: "/giris", open: (p) => p.locator("[data-notice-open]").first().tap() },
  { id: "ogr-gorev-ekle", name: "Öğrenci · Görev ekle", kind: "çekmece", url: "/ogrenci/plan", open: (p) => p.getByRole("button", { name: "Görev ekle" }).first().tap() },
  { id: "ogr-gorev-ayrinti", name: "Öğrenci · Görev ayrıntısı", kind: "çekmece", url: "/ogrenci/plan", open: (p) => p.locator("main li button:visible").filter({ hasText: /soru|dk/ }).first().tap() },
  { id: "ogr-deneme-ekle", name: "Öğrenci · Deneme ekle", kind: "çekmece", url: "/ogrenci/denemeler", open: (p) => p.getByRole("button", { name: "Deneme ekle" }).first().tap() },
  { id: "ogr-hedef", name: "Öğrenci · Hedefini düzenle", kind: "pencere", url: "/ogrenci", open: (p) => p.getByRole("button", { name: /Hedefini düzenle|Düzenle/ }).first().tap() },
  { id: "kurum-davet", name: "Kurum · Öğrenci davet et", kind: "pencere", url: "/kurum/davetler", open: (p) => p.getByRole("button", { name: "Öğrenci davet et" }).tap() },
  { id: "kurum-toplu-sil", name: "Kurum · Koç notu toplu silme", kind: "pencere", url: "/kurum/saklama", open: (p) => p.locator("[data-retention-bulk]").tap() },
  { id: "kosullar", name: "Kayıt · Kullanım koşulları", kind: "pencere", url: "/kayit/koc", open: (p) => p.getByRole("button", { name: "Kullanım koşullarını" }).tap() },
  {
    id: "not-duzelt", name: "Koç · Notu düzelt", kind: "pencere", url: "/koc/ogrenciler/elif",
    open: async (p) => {
      await p.getByRole("tab", { name: "Notlar" }).tap();
      await p.locator("[data-note]").getByRole("button", { name: /^Düzelt/ }).first().tap();
    },
  },
  {
    id: "rol-devret", name: "Kurum · Rolü değiştir (devirli)", kind: "pencere", url: "/kurum/uyeler",
    open: async (p) => {
      await p.locator('button[aria-label="Pınar Ekinci için işlemler"]:visible').tap();
      await p.getByRole("menuitem", { name: "Rolü değiştir" }).tap();
      await dialog(p).getByRole("combobox", { name: "Yeni rol" }).tap();
      await p.getByRole("option", { name: "Personel" }).tap();
    },
  },
];

/** Sayfada çalışır: en üstteki pencerenin bölgeleri, kayma alanı, kabın kayması ve denetimlerin ulaşılabilirliği. */
function measure() {
  const all = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
  const d = all[all.length - 1];
  if (!d) return null;
  const r1 = (n) => Math.round(n * 10) / 10;
  const R = (e) => { const x = e.getBoundingClientRect(); return { t: r1(x.top), b: r1(x.bottom), h: r1(x.height), l: r1(x.left), r: r1(x.right) }; };
  const vh = window.innerHeight, vw = window.innerWidth;
  const kids = [...d.children];
  const body = kids.find((c) => getComputedStyle(c).overflowY === "auto") || null;
  const foot = kids.find((c) => c.hasAttribute("data-alt-eylem")) || null;
  const head = kids.find((c) => c.querySelector("h2")) || null;
  const cs = getComputedStyle(d);
  const maxH = parseFloat(cs.maxHeight);
  const out = { vw, vh, title: ((d.querySelector("h2") || {}).textContent || "").trim(), dlg: R(d), head: head ? R(head) : null, foot: foot ? R(foot) : null, body: null, maxH: Number.isFinite(maxH) ? r1(maxH) : null };
  const P = { p1: [], p2: [], p3: [], p4: [], p5: [], p6: [] };
  if (out.dlg.t < -0.5 || out.dlg.b > vh + 0.5 || out.dlg.l < -0.5 || out.dlg.r > vw + 0.5) P.p1.push(`pencere görünümün dışında: ${out.dlg.t}–${out.dlg.b} (görünüm ${vh})`);
  if (document.documentElement.scrollWidth > vw + 1) P.p1.push("yatay taşma");
  if (head && out.head.t < out.dlg.t - 0.5) P.p2.push("başlık pencerenin üstünden taşıyor");
  if (foot && out.foot.b > out.dlg.b + 0.5) P.p2.push(`alt bölüm pencerenin altından taşıyor: ${out.foot.b} > ${out.dlg.b}`);
  if (head && foot && !body && out.head.b > out.foot.t + 0.5) P.p2.push("başlık alt bölümle üst üste");
  if (body) {
    const b = R(body);
    out.body = { ...b, client: body.clientHeight, scroll: body.scrollHeight };
    out.scrolls = body.scrollHeight > body.clientHeight + 1;
    if (head && b.t < out.head.b - 0.5) P.p2.push(`gövde başlığın arkasında: ${b.t} < ${out.head.b}`);
    if (foot && b.b > out.foot.t + 0.5) P.p2.push(`gövde alt bölümün arkasında: ${b.b} > ${out.foot.t}`);
    if (b.b > out.dlg.b + 0.5) P.p2.push(`gövde pencerenin altından taşıyor: ${b.b} > ${out.dlg.b}`);
    if (out.scrolls) {
      if (out.maxH !== null && out.dlg.h < out.maxH - 2) P.p3.push(`içerik sığmıyor ama pencere en büyük yüksekliğinde değil: ${out.dlg.h} < ${out.maxH}`);
      if (body.clientHeight < 96) P.p3.push(`kayan gövde çok kısa: ${body.clientHeight} px (içerik ${body.scrollHeight} px)`);
    }
    body.scrollTop = body.scrollHeight;
    if (body.scrollTop + body.clientHeight < body.scrollHeight - 1) P.p4.push("gövde sonuna dek kaymıyor");
    const last = body.lastElementChild;
    if (last && last.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom + 1) P.p4.push("son içerik gövdenin altında kalıyor");
    body.scrollTop = 0;
  }
  // P6: her etkileşimli öğe görünür alana getirilebilmeli ve üstü kapalı olmamalı.
  const sel = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="checkbox"], [role="radio"], [role="switch"], [role="combobox"], [role="tab"]';
  let controls = 0;
  for (const el of d.querySelectorAll(sel)) {
    const st = getComputedStyle(el);
    if (st.display === "none" || st.visibility === "hidden" || el.closest('[aria-hidden="true"]') || el.classList.contains("sr-only") || el.disabled) continue;
    if (el.getBoundingClientRect().width === 0) continue;
    const closed = el.closest("details:not([open])");
    if (closed && !el.closest("summary")) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    controls++;
    if (body && body.contains(el)) {
      // Yalnızca gövdeyi kaydır (scrollIntoView bütün ataları kaydırır; kabın kayması P5'te ayrıca denetlenir).
      const er = el.getBoundingClientRect(), br = body.getBoundingClientRect();
      body.scrollTop += er.top + er.height / 2 - (br.top + br.height / 2);
    }
    const x = el.getBoundingClientRect();
    const cx = x.left + x.width / 2, cy = x.top + x.height / 2;
    const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
    let why = "";
    if (x.top < -0.5 || x.bottom > vh + 0.5) why = `görünümün dışında (${r1(x.top)}–${r1(x.bottom)})`;
    else if (body && body.contains(el)) {
      const bb = body.getBoundingClientRect();
      if (x.height <= bb.height && (x.top < bb.top - 0.5 || x.bottom > bb.bottom + 0.5)) why = "gövdenin görünen alanına gelmiyor";
    }
    if (!why) {
      const hit = document.elementFromPoint(cx, cy);
      const lab = hit && hit.closest("label");
      if (!hit || !(el === hit || el.contains(hit) || hit.contains(el) || (lab && lab.contains(el)))) why = "üstü kapalı: " + (hit ? hit.tagName.toLowerCase() : "yok");
    }
    if (why) P.p6.push(`${name} → ${why}`);
  }
  if (body) body.scrollTop = 0;
  out.controls = controls;
  // P5: kabın kendisi kaymamalı. Önce taşma, sonra her odaklanabilir öğeye odak verip başlığın yerini ölç.
  const headTop = () => (head ? head.getBoundingClientRect().top : d.getBoundingClientRect().top);
  const h0 = headTop();
  if (d.scrollHeight > d.clientHeight + 1) P.p5.push(`kabın içinde taşan öğe var: ${d.scrollHeight} > ${d.clientHeight}`);
  const active = document.activeElement;
  let focusables = 0;
  for (const el of d.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])')) {
    if (el.disabled || getComputedStyle(el).display === "none" || getComputedStyle(el).visibility === "hidden") continue;
    if (el.closest("details:not([open])") && !el.closest("summary")) continue;
    focusables++;
    el.focus();
    if (d.scrollTop !== 0 || Math.abs(headTop() - h0) > 0.5) {
      P.p5.push(`odak kabı kaydırdı: ${(el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 30)} (kap ${d.scrollTop} px, başlık ${r1(headTop() - h0)} px)`);
      d.scrollTop = 0;
      break;
    }
  }
  if (active && active.focus) active.focus();
  if (body) body.scrollTop = 0;
  out.focusables = focusables;
  out.P = P;
  return out;
}

/** Sayfada çalışır (P8): içeriğe göre yükseklik alan esnek pencerede kayan gövdenin esnek tabanı. Sorun yoksa "". */
function basisGuard() {
  const all = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
  const d = all[all.length - 1];
  if (!d) return "pencere yok";
  const body = [...d.children].find((c) => getComputedStyle(c).overflowY === "auto");
  if (!body) return "";
  const cs = getComputedStyle(d);
  if (!/flex/.test(cs.display) || !/column/.test(cs.flexDirection)) return "";
  // Hesaplanan `height` çoğu motorda piksele çevrilir; anahtar sözcüğü computedStyleMap verir. O yoksa sınıfa bakılır.
  let keyword = "";
  try {
    keyword = d.computedStyleMap ? String(d.computedStyleMap().get("height")) : "";
  } catch {}
  const intrinsic = /fit-content|min-content|max-content/.test(keyword) || (!keyword && /(^|\s)h-(fit|min|max)(\s|$)/.test(d.className));
  if (!intrinsic) return "";
  const basis = getComputedStyle(body).flexBasis;
  return basis === "auto" || basis === "content" ? "" : `pencere yüksekliği ${keyword || "içeriğe göre"}, gövdenin esnek tabanı ${basis} (WebKit'te gövde çöker)`;
}

const results = [];

async function scenario(vp) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: true, hasTouch: true, colorScheme: "light" }));
  const errors = [];
  const ok = (name, pass, detail = "") => {
    results.push({ viewport: vp.name, name, pass: !!pass, detail: pass ? "" : String(detail) });
    console.log(`${pass ? "  ✓" : "  ✗"} ${vp.name} · ${name}${pass ? "" : " — " + detail}`);
  };
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));

  for (const s of STATES) {
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${s.id}: pageerror: ${e.message.slice(0, 160)}`));
    page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && errors.push(`${s.id}: ${m.text().slice(0, 160)}`));
    try {
      await page.goto(B + canon(s.url), { waitUntil: "networkidle" });
      await s.open(page);
      await dialog(page).waitFor({ state: "visible", timeout: 8000 });
      await pause(600); // açılış animasyonu ve ertelenmiş gövde
      // Bildirim varsa kapat: ölçümde pencerenin üstünü örtmesin.
      await page.evaluate(() => document.querySelectorAll('button[aria-label="Bildirimi kapat"]').forEach((b) => b.click()));
      const m = await page.evaluate(measure);
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: path.join(SHOTS, `${vp.width}x${vp.height}-${s.id}.png`) });
      }
      const size = m.body ? `gövde ${m.body.client}/${m.body.scroll} px` : "gövdesiz";
      const tag = `${s.name} [${s.kind}; ${size}]`;
      ok(`P1 ${tag} · görünümün içinde`, m.P.p1.length === 0, m.P.p1.join("; "));
      ok(`P2 ${s.name} · başlık, gövde, alt bölüm üst üste binmiyor`, m.P.p2.length === 0, m.P.p2.join("; "));
      ok(`P3 ${s.name} · gövde kalan yüksekliği kullanıyor`, m.P.p3.length === 0, m.P.p3.join("; "));
      ok(`P4 ${s.name} · gövde sonuna dek kayıyor`, m.P.p4.length === 0, m.P.p4.join("; "));
      ok(`P5 ${s.name} · pencere kabı kaymıyor (${m.focusables} odaklanabilir öğe)`, m.P.p5.length === 0, m.P.p5.join("; "));
      ok(`P6 ${s.name} · ${m.controls} denetimin hepsi ulaşılabilir`, m.controls > 0 && m.P.p6.length === 0, m.P.p6.slice(0, 4).join("; "));
      if (m.scrolls && engineName === "chromium") {
        const before = await page.evaluate(() => {
          const all = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
          const d = all[all.length - 1];
          const body = [...d.children].find((c) => getComputedStyle(c).overflowY === "auto");
          const r = body.getBoundingClientRect();
          return { x: Math.round(r.left + 10), y: Math.round(r.top + r.height * 0.7), st: body.scrollTop, range: body.scrollHeight - body.clientHeight, sy: scrollY, head: d.querySelector("h2").getBoundingClientRect().top };
        });
        const c = await ctx.newCDPSession(page);
        const dy = 120;
        await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: before.x, y: before.y }] });
        for (let i = 1; i <= 12; i++) await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: before.x, y: Math.round(before.y - (dy * i) / 12) }] });
        await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await c.detach();
        await pause(400);
        const after = await page.evaluate(() => {
          const all = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
          const d = all[all.length - 1];
          const body = [...d.children].find((c) => getComputedStyle(c).overflowY === "auto");
          return { st: body.scrollTop, sy: scrollY, head: d.querySelector("h2").getBoundingClientRect().top };
        });
        // İçerik yalnızca birkaç piksel taşıyorsa gövde en çok o kadar kayabilir.
        const want = Math.min(40, before.range) - 1;
        ok(`P7 ${s.name} · dokunmatik kaydırma gövdeyi kaydırır, sayfayı ve başlığı kaydırmaz`, after.st - before.st >= want && after.sy === before.sy && Math.abs(after.head - before.head) < 0.5, `gövde ${after.st - before.st} (beklenen en az ${want}), sayfa ${after.sy - before.sy}, başlık ${after.head - before.head}`);
      }
      const guard = await page.evaluate(basisGuard);
      ok(`P8 ${s.name} · gövdenin esnek tabanı içeriğin boyu`, guard === "", guard);
      if (s.id === "sablon") {
        // K) Koruma gerçekten yakalıyor mu: eski sınıfı (flex-1 → 1 1 0%) geçici olarak geri koy.
        const caught = await page.evaluate((src) => {
          const d = document.querySelector('[role="dialog"]');
          const body = [...d.children].find((c) => getComputedStyle(c).overflowY === "auto");
          const had = body.classList.contains("flex-auto");
          body.classList.remove("flex-auto");
          body.classList.add("flex-1");
          const basis = getComputedStyle(body).flexBasis;
          const msg = new Function("return (" + src + ")()")();
          body.classList.remove("flex-1");
          body.classList.add("flex-auto");
          return { had, basis, msg };
        }, basisGuard.toString());
        ok("K1 koruma eski düzeni (flex-1) yakalıyor", caught.had && caught.msg !== "" && caught.msg !== "pencere yok", JSON.stringify(caught));
      }
    } catch (e) {
      ok(`${s.name} açılıp ölçülebiliyor`, false, e.message.split("\n")[0].slice(0, 200));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp.width}x${vp.height}-${s.id}-hata.png`) }).catch(() => {});
    }
    await page.close();
  }
  ok("Z1 sayfa hatası yok", errors.length === 0, errors.slice(0, 3).join(" | "));
  await browser.close();
}

(async () => {
  console.log(`pencere-mobil · ${engineName} · ${B}${STATIK ? " · statik" : ""}`);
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
