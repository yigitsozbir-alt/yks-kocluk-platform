// Ortak bildirim: bütün ekranlar aynı bileşeni kullanır (src/components/ui/toast.tsx). Örnek iş, Bugün ekranında görev
// işaretleyince çıkan "Geri al"dır.
//   Düğmenin boyu: telefonda (dik ve yan) ve dar pencerede dokunma alanı en az 44 × 44 px; fareyle kullanılan ekranda 32 px.
//   Davranış: düğme işini yapar ve bildirimi kapatır; çarpı, sağa kaydırma ve Escape iş yapmadan kapatır; ekranda en
//   çok üç bildirim durur ve her düğme kendi bildiriminin işini yapar; klavyeyle ulaşılır; ekran okuyucuya okunur.
//   Süre: düğmeli bildirim 7, düğmesiz bildirim 4,5 saniye sonra kendiliğinden kapanır; fare üzerindeyken beklenir.
// Veriler sentetiktir.
// Kullanım: BASE_URL=http://localhost:3100 node tests/bildirim.cjs [çıktı.json]
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const fs = require("fs");

const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const TODAY = process.env.STATIK === "1" ? "/ogrenci/" : "/ogrenci";
const OUT = process.argv[2];
const PHONE = { name: "390", width: 390, height: 844, mobile: true };
const NARROW = { name: "700", width: 700, height: 800, mobile: false };
const DESKTOP = { name: "1440", width: 1440, height: 900, mobile: false };
/** Bugün ekranındaki görevler: ilk üçü bekliyor, sonuncusu tamamlanmış. */
const [ELEKTRIK, KIMYA, DIL, TUREV] = ["Elektrik akımı", "Kimyasal tepkimeler", "Dil bilgisi — fiilimsiler", "Türev — uygulamalar"];
const results = [];

/** Bildirimlerin açılıp kapandığı anları sayfanın kendi saatiyle, ekran okuyucuya okunan metinleri olduğu gibi kaydeder. */
const RECORD = () => {
  window.shown = [];
  window.spoken = new Set();
  new MutationObserver((list) => {
    const at = performance.now();
    for (const m of list) {
      const el = m.target;
      if (m.type === "attributes" && el.matches(".anim-toast") && el.dataset.state === "closed") for (const s of window.shown) if (s.el === el) s.closed ??= at;
      for (const n of m.addedNodes) if (n.nodeType === 1) for (const t of n.matches(".anim-toast") ? [n] : n.querySelectorAll(".anim-toast")) window.shown.push({ el: t, opened: at });
    }
    for (const s of document.querySelectorAll("[role=status][aria-live=assertive]")) if (s.textContent) window.spoken.add(s.textContent);
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] });
};

async function openToday(browser, vp) {
  const ctx = await browser.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, colorScheme: "light" }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));
  await page.addInitScript(RECORD);
  await page.goto(B + TODAY, { waitUntil: "networkidle" });

  const ok = (name, pass, detail = "") => {
    results.push({ viewport: vp.name, name, pass: !!pass, detail: pass ? "" : String(detail).slice(0, 300) });
    console.log(`${pass ? "  ✓" : "  ✗"} ${vp.name} · ${name}${pass ? "" : " — " + String(detail).slice(0, 300)}`);
  };
  const press = (loc) => (vp.mobile ? loc.tap() : loc.click());
  const tapAt = (p) => (vp.mobile ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y));
  const tasks = page.locator("section[aria-labelledby=today-tasks]");
  const row = (task) => tasks.getByRole("button", { name: new RegExp(`^${task}: tamamlandı`) });
  /** Bugünün işaretli görevleri. */
  const marked = () => tasks.locator("button[aria-pressed=true]").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label").split(":")[0]));
  /** İş geri alındı mı. Liste, bildirim kapandıktan hemen sonra güncellenir; sonucu beklenir. */
  const undone = (task) => tasks.getByRole("button", { name: `${task}: tamamlandı olarak işaretle`, exact: true }).waitFor({ timeout: 3000 }).then(() => true, () => false);
  /** İş duruyor mu: geç gelen bir geri alma da görülsün diye önce beklenir. */
  const kept = async (task) => {
    await page.waitForTimeout(400);
    return (await marked()).includes(task);
  };
  const open = page.locator(".anim-toast[data-state=open]");
  const toast = (text) => open.filter({ hasText: text });
  const undo = (task) => toast(task).getByRole("button", { name: "Geri al", exact: true });
  const cross = (task) => toast(task).getByRole("button", { name: "Bildirimi kapat", exact: true });
  /** Bildirim yerine oturana kadar bekler (giriş hareketi 200 ms). */
  const settled = () => open.last().evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)).then(() => {}));
  const mark = async (...names) => {
    for (const task of names) {
      await row(task).scrollIntoViewIfNeeded();
      await press(row(task));
      await toast(task).waitFor();
      await settled();
    }
  };
  const gone = (text) => toast(text).waitFor({ state: "detached", timeout: 3000 }).then(() => true, () => false);
  /** Baştan başlar: örnek veri ilk hâline döner, bildirim kalmaz. */
  const reset = () => page.goto(B + TODAY, { waitUntil: "networkidle" });
  /** Düğmenin boyu; dört kenarına da gerçekten basılabiliyor mu, kendi bildiriminin içinde ve çarpıyla aynı hizada mı. */
  const size = (btn) =>
    btn.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const t = el.closest(".anim-toast").getBoundingClientRect();
      const c = el.closest(".anim-toast").querySelector("[aria-label='Bildirimi kapat']").getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      const free = [[x, r.top + 1], [x, r.bottom - 1], [r.left + 1, y], [r.right - 1, y]].every(([a, b]) => el.contains(document.elementFromPoint(a, b)));
      const inside = r.top > t.top && r.bottom < t.bottom && r.left > t.left && r.right < t.right;
      return { width: r.width, height: r.height, placed: free && inside && Math.abs(y - c.top - c.height / 2) < 1 };
    });
  /** Sağa kaydırma: telefonda parmakla (yalnızca Chromium), ötekilerde fareyle. */
  const swipe = async (from, distance) => {
    const steps = [...Array(9)].map((_, i) => ({ x: from.x + (distance * i) / 8, y: from.y }));
    if (vp.mobile && engineName === "chromium") {
      const cdp = await ctx.newCDPSession(page);
      for (const [i, p] of steps.entries()) await cdp.send("Input.dispatchTouchEvent", { type: i ? "touchMove" : "touchStart", touchPoints: [p] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      return cdp.detach();
    }
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (const p of steps) await page.mouse.move(p.x, p.y);
    await page.mouse.up();
  };
  /** Kapanan ilk bildirimin ekranda kaldığı süre (ms). */
  const lifetime = () => page.waitForFunction(() => window.shown[0]?.closed && window.shown[0].closed - window.shown[0].opened, null, { timeout: 20000 }).then((h) => h.jsonValue());
  return { ctx, page, errors, ok, press, tapAt, marked, undone, kept, open, toast, undo, cross, mark, gone, reset, size, swipe, lifetime };
}

const say = (o) => JSON.stringify(o);
const big = (s) => s.width >= 44 && s.height >= 44 && s.placed;

/** Telefonda da masaüstünde de aynı olan davranış. */
async function common(t) {
  const { page, ok, press, marked, undone, kept, open, toast, undo, cross, mark, gone, reset } = t;
  const start = say(await marked());

  await mark(ELEKTRIK);
  const spoken = await page.evaluate(() => [...window.spoken]);
  ok("ekran okuyucuya başlığı, açıklaması ve düğmesiyle okunur", spoken.length === 1 && /^Bildirim Görev tamamlandı\s*Elektrik akımı.*Geri al$/.test(spoken[0]), say(spoken));
  await press(undo(ELEKTRIK));
  ok("“Geri al” işi geri alır ve bildirimi kapatır", (await gone(ELEKTRIK)) && (await undone(ELEKTRIK)) && say(await marked()) === start, say(await marked()));

  await mark(ELEKTRIK);
  await press(cross(ELEKTRIK));
  ok("çarpı bildirimi kapatır, işi geri almaz", (await gone(ELEKTRIK)) && (await kept(ELEKTRIK)), say(await marked()));
  await reset();

  await mark(ELEKTRIK, KIMYA, DIL, TUREV);
  const three = [await toast(ELEKTRIK).count(), await toast(KIMYA).count(), await toast(DIL).count(), await toast(TUREV).count()];
  ok("en çok üç bildirim durur; dördüncü gelince en eskisi gider", say(three) === "[0,1,1,1]", say(three));
  const sizes = await Promise.all([0, 1, 2].map((i) => t.size(open.nth(i).getByRole("button").first())));
  ok("üst üste üç bildirimde her düğme kendi bildiriminin içinde, çarpısıyla aynı hizadadır; örtülmez", sizes.every((s) => s.placed), say(sizes));
  await press(undo(DIL));
  const only = (await gone(DIL)) && (await undone(DIL)) && (await open.count()) === 2;
  const left = await marked();
  ok("ortadaki bildirimin düğmesi yalnızca kendi işini geri alır, ötekiler durur", only && left.includes(ELEKTRIK) && left.includes(KIMYA) && !left.includes(TUREV), `${say(left)} · açık bildirim ${await open.count()}`);
  await reset();
}

/**
 * Düğmenin ortasından 20 px yukarısı ve aşağısı da düğmedir. Telefonda tarayıcı, parmağı en yakın düğmeye kaydırır;
 * alanın gerçekten 44 px olduğunu aynı denemenin fareyle yapılanı gösterir.
 */
async function edges({ ok, tapAt, undone, undo, mark, gone, reset }) {
  for (const [edge, away] of [["üst", -20], ["alt", 20]]) {
    await mark(ELEKTRIK);
    const b = await undo(ELEKTRIK).boundingBox();
    await tapAt({ x: b.x + b.width / 2, y: b.y + b.height / 2 + away });
    ok(`alanın ${edge} kenarına basmak da geri alır`, (await gone(ELEKTRIK)) && (await undone(ELEKTRIK)), `yükseklik ${b.height}`);
    await reset();
  }
}

async function phone(browser) {
  const t = await openToday(browser, PHONE);
  const { page, ok, tapAt, kept, toast, undo, cross, mark, gone, reset, size, swipe } = t;
  await mark(ELEKTRIK);
  const upright = await size(undo(ELEKTRIK));
  ok("düğmenin dokunma alanı en az 44 × 44 px", big(upright), say(upright));
  const place = await toast(ELEKTRIK).evaluate((el) => {
    const bars = [...document.querySelectorAll("[data-alt-eylem]")].map((x) => x.getBoundingClientRect()).filter((r) => r.height && r.top < innerHeight);
    const r = el.getBoundingClientRect();
    return { left: r.left, right: innerWidth - r.right, gap: Math.min(...bars.map((b) => b.top)) - r.bottom };
  });
  ok("bildirim tam genişliktedir ve alt sekme çubuğunun üstünde durur", place.left === 12 && place.right === 12 && place.gap >= 8 && place.gap < 10, say(place));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => innerWidth === 844);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); // bildirim yeni yerine geçsin
  const sideways = await size(undo(ELEKTRIK));
  ok("telefon yan tutulunca da en az 44 × 44 px", big(sideways), say(sideways));
  await page.setViewportSize({ width: PHONE.width, height: PHONE.height });
  await reset();

  await edges(t);

  await mark(ELEKTRIK);
  const box = await toast(ELEKTRIK).boundingBox();
  const c = await cross(ELEKTRIK).boundingBox();
  await tapAt({ x: box.x + 90, y: box.y + box.height / 2 });
  ok("yazıya dokunmak bildirimi kapatmaz, işi geri almaz", (await kept(ELEKTRIK)) && (await toast(ELEKTRIK).count()) === 1, `açık ${await toast(ELEKTRIK).count()}`);
  await tapAt({ x: c.x + 2, y: c.y + c.height / 2 });
  ok("çarpının düğmeye bakan kenarı yalnızca kapatır", (await gone(ELEKTRIK)) && (await kept(ELEKTRIK)), `açık ${await toast(ELEKTRIK).count()}`);
  await reset();

  await mark(ELEKTRIK);
  const u = await undo(ELEKTRIK).boundingBox();
  const start = { x: u.x + u.width / 2, y: u.y + u.height / 2 - 14 };
  await swipe(start, 40);
  ok("kısa kaydırmada bildirim yerine döner, iş geri alınmaz", (await kept(ELEKTRIK)) && (await toast(ELEKTRIK).count()) === 1 && (await toast(ELEKTRIK).boundingBox()).x === 12, `açık ${await toast(ELEKTRIK).count()}`);
  await swipe(start, 80);
  ok("düğmeden başlayan sağa kaydırma bildirimi kapatır, işi geri almaz", (await gone(ELEKTRIK)) && (await kept(ELEKTRIK)), `açık ${await toast(ELEKTRIK).count()}`);
  await reset();

  await common(t);
  ok("konsol/sayfa hatası yok", !t.errors.length, t.errors.slice(0, 2).join(" | "));
  await t.ctx.close();
}

async function desktop(browser) {
  const narrow = await openToday(browser, NARROW);
  await narrow.mark(ELEKTRIK);
  const n = await narrow.size(narrow.undo(ELEKTRIK));
  narrow.ok("dar pencerede (telefon düzeni) fareyle de en az 44 × 44 px", big(n), say(n));
  await narrow.reset();
  await edges(narrow);
  await narrow.ctx.close();

  const t = await openToday(browser, DESKTOP);
  const { page, ok, undone, kept, open, toast, undo, mark, gone, reset, size, swipe } = t;
  await mark(ELEKTRIK);
  const s = await size(undo(ELEKTRIK));
  const r = await toast(ELEKTRIK).evaluate((el) => [innerWidth - el.getBoundingClientRect().right, innerHeight - el.getBoundingClientRect().bottom, el.getBoundingClientRect().width]);
  ok("düğme 32 px, bildirim sağ altta ve 380 px genişliğinde (değişmedi)", s.height === 32 && s.placed && say(r.map(Math.round)) === "[20,20,380]", `${say(s)} ${say(r)}`);
  const title = await toast(ELEKTRIK).getByText("Görev tamamlandı").boundingBox();
  await swipe({ x: title.x + 20, y: title.y + 8 }, 80);
  ok("fareyle sağa sürüklemek bildirimi kapatır, işi geri almaz", (await gone(ELEKTRIK)) && (await kept(ELEKTRIK)), `açık ${await toast(ELEKTRIK).count()}`);
  await reset();

  // Klavye: F8 bildirimlere götürür; sıra en yeniden eskiye doğru bildirim, düğmesi, çarpısıdır.
  await mark(ELEKTRIK, KIMYA);
  const focus = () => page.evaluate(() => {
    const a = document.activeElement;
    return `${a.closest(".anim-toast")?.textContent.match(/Elektrik|Kimyasal/)?.[0]} ${a.matches("li") ? "bildirim" : a.getAttribute("aria-label") || a.textContent}`;
  });
  const order = [];
  await page.keyboard.press("F8");
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    order.push(await focus());
  }
  ok("klavye sırası: bildirim, düğmesi, çarpısı; en yeniden eskiye", say(order) === say(["Kimyasal", "Elektrik"].flatMap((x) => [`${x} bildirim`, `${x} Geri al`, `${x} Bildirimi kapat`])), say(order));
  await page.keyboard.press("Shift+Tab");
  const ring = await page.evaluate(() => [document.activeElement.textContent, getComputedStyle(document.activeElement).outlineStyle, parseFloat(getComputedStyle(document.activeElement).outlineWidth)]);
  ok("odaktaki düğmenin çerçevesi görünür", ring[0] === "Geri al" && ring[1] === "solid" && ring[2] >= 2, say(ring));
  await page.keyboard.press("Enter");
  ok("Enter yalnızca o bildirimin işini geri alır", (await gone(ELEKTRIK)) && (await undone(ELEKTRIK)) && (await kept(KIMYA)) && (await open.count()) === 1, `açık ${await open.count()}`);
  await reset();

  await mark(ELEKTRIK, KIMYA);
  await page.keyboard.press("Escape");
  const first = (await gone(KIMYA)) && (await toast(ELEKTRIK).count()) === 1;
  await page.waitForFunction(() => document.querySelectorAll(".anim-toast").length === 1); // kapanış hareketi bitsin
  await page.keyboard.press("Escape");
  ok("Escape bildirimleri yeniden eskiye tek tek kapatır, işleri geri almaz", first && (await gone(ELEKTRIK)) && (await kept(ELEKTRIK)) && (await kept(KIMYA)), `ilk basış: ${first}`);
  await reset();

  await common(t);
  const errors = [...narrow.errors, ...t.errors];
  ok("konsol/sayfa hatası yok", !errors.length, errors.slice(0, 2).join(" | "));
  await t.ctx.close();
}

/** Süreler: üç ayrı sayfada aynı anda ölçülür. */
async function timing(browser) {
  const range = (ms, want) => ms >= want - 50 && ms < want + 1500;
  await Promise.all([
    (async () => {
      const t = await openToday(browser, PHONE);
      await t.mark(ELEKTRIK);
      const ms = await t.lifetime();
      t.ok("düğmeli bildirim 7 saniye sonra kendiliğinden kapanır, iş geri alınmaz", range(ms, 7000) && (await t.kept(ELEKTRIK)), `${Math.round(ms)} ms`);
      await t.ctx.close();
    })(),
    (async () => {
      const t = await openToday(browser, PHONE);
      await t.press(t.page.getByRole("radio", { name: "4 — İyi", exact: true }));
      await t.press(t.page.getByRole("button", { name: "Kaydet", exact: true }));
      const note = t.toast("Gün sonu notun kaydedildi");
      await note.waitFor();
      const buttons = await note.getByRole("button").count();
      const ms = await t.lifetime();
      t.ok("düğmesiz bildirimde yalnızca çarpı vardır; 4,5 saniye sonra kapanır", buttons === 1 && range(ms, 4500), `düğme ${buttons} · ${Math.round(ms)} ms`);
      await t.ctx.close();
    })(),
    (async () => {
      const t = await openToday(browser, DESKTOP);
      await t.mark(ELEKTRIK);
      await t.page.waitForTimeout(4000);
      await t.toast(ELEKTRIK).hover();
      await t.page.waitForTimeout(4500);
      const still = await t.toast(ELEKTRIK).count();
      await t.page.mouse.move(5, 5);
      const ms = await t.lifetime();
      t.ok("fare üzerindeyken süre beklenir; ayrılınca kalan süre sonunda kapanır", still === 1 && ms > 9000 && ms < 13500, `açık ${still} · ${Math.round(ms)} ms`);
      await t.ctx.close();
    })(),
  ]);
}

(async () => {
  console.log(`motor: ${engineName} · adres: ${B}`);
  const browser = await engine.launch();
  for (const [name, part] of [["telefon", phone], ["masaüstü", desktop], ["süre", timing]]) {
    try {
      await part(browser);
    } catch (e) {
      results.push({ viewport: name, name: "senaryo tamamlandı", pass: false, detail: e.message.split("\n").slice(0, 2).join(" ") });
      console.log(`  ✗ ${name} · senaryo tamamlandı — ${e.message.split("\n").slice(0, 2).join(" ")}`);
    }
  }
  await browser.close();
  const failed = results.filter((r) => !r.pass);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ base: B, engine: engineName, results }, null, 2));
  console.log(`\n${results.length - failed.length}/${results.length} denetim geçti`);
  console.log(`SONUÇ: ${failed.length ? "BAŞARISIZ" : "GEÇTİ"}`);
  process.exitCode = failed.length ? 1 : 0;
})();
