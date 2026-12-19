// Faz 1.3 — kip pencere (Sheet/Dialog) davranış regresyonu. INP düzeltmeleri (ModalOpenMark, ertelenmiş panel gövdesi,
// memo'lu görev satırları) davranışı değiştirmemeli:
//   1. Açılışta odak "Kapat"a gider; form gövdesi gelir; panel son yüksekliğinde açılır (zıplama yok).
//   2. Arka plan tıklanamaz: görünümün panel dışındaki noktası kaplamaya (overlay) düşer, sayfaya değil.
//   3. Panel içindeki Select (Radix, ayrı katman) çalışır; Escape önce listeyi kapatır, panel açık kalır.
//   4. Kapanınca <body> ve doğrudan çocuklarının satır içi pointer-events değerleri eski hâline döner; odak tetikleyiciye
//      döner (focus-return.ts; Radix bunu yalnızca <Dialog.Trigger> ile açılan pencerelerde yapıyordu).
//   5. Panelden panele geçiş (görev ayrıntısı → Düzenle → form): yeni kaplama da tıklamaları tutar; sonunda odak
//      görev satırına döner.
//   6. Kaplamaya tıklamak paneli kapatır ve alttaki öğeyi etkinleştirmez.
//   7. Görev işaretleme + bildirimdeki "Geri al": satır ve sayaç güncellenir (memo'lu satırlar).
// Kullanım: BASE_URL=http://localhost:3100 node tests/modal.cjs [çıktı.json]   (BROWSER=webkit|firefox da olur)
const fs = require("fs");
const { engine, engineName, contextOptions } = require("./_engine.cjs");
const B = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.argv[2];

const VIEWPORTS = [
  { name: "390 mobil", width: 390, height: 844, mobile: true },
  { name: "1440 masaüstü", width: 1440, height: 900, mobile: false },
];

const results = [];
function check(vp, name, ok, detail = "") {
  results.push({ viewport: vp.name, name, ok: !!ok, detail });
  console.log(`${ok ? "  ✓" : "  ✗"} ${vp.name} · ${name}${detail ? ` — ${detail}` : ""}`);
}

// <body>'nin doğrudan çocuklarının satır içi pointer-events değerleri (Radix'in odak koruyucu SPAN'ları hariç).
const bodyState = (p) =>
  p.evaluate(() => ({
    body: document.body.style.pointerEvents,
    kids: [...document.body.children].filter((c) => !c.hasAttribute("data-radix-focus-guard")).map((c) => c.style.pointerEvents),
  }));

// Panelin dışında kalan bir nokta: masaüstünde sol taraf, telefonda panelin üstü.
const outsidePoint = (vp) => (vp.mobile ? { x: Math.round(vp.width / 2), y: 24 } : { x: Math.round(vp.width * 0.2), y: Math.round(vp.height / 2) });

const hitAt = (p, pt) =>
  p.evaluate(({ x, y }) => {
    const e = document.elementFromPoint(x, y);
    return { overlay: !!e && String(e.className).includes("bg-overlay"), page: !!e?.closest("main, nav, header, aside"), tag: e ? `${e.tagName}.${String(e.className).slice(0, 30)}` : "yok" };
  }, pt);

const activeName = (p) => p.evaluate(() => { const a = document.activeElement; return (a?.getAttribute("aria-label") || a?.textContent || "").trim().slice(0, 40); });

async function scenario(vp) {
  const ctx = await engine.launch().then((b) => b.newContext(contextOptions({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile })));
  const browser = ctx.browser();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const act = (loc) => (vp.mobile ? loc.tap() : loc.click());
  const pt = outsidePoint(vp);

  // --- 1–4: "Görev ekle" paneli ---
  await page.goto(B + "/ogrenci/plan", { waitUntil: "networkidle" });
  const before = await bodyState(page);
  const trigger = page.getByRole("button", { name: "Görev ekle" }).first();
  await act(trigger);
  const dlg = page.getByRole("dialog");
  await dlg.waitFor();
  check(vp, "açılışta odak Kapat'ta", (await activeName(page)) === "Kapat", await activeName(page));
  const topic = dlg.getByRole("textbox", { name: "Konu", exact: true });
  const bodyArrived = await topic.waitFor({ timeout: 5000 }).then(() => true, () => false);
  check(vp, "ertelenmiş form gövdesi geldi", bodyArrived);
  const h = await dlg.evaluate((d) => Math.round(d.getBoundingClientRect().height));
  const expectH = vp.mobile ? Math.round(vp.height * 0.92) : vp.height;
  check(vp, "panel son yüksekliğinde açılır", Math.abs(h - expectH) <= 2, `${h} px (beklenen ${expectH})`);
  const hit = await hitAt(page, pt);
  check(vp, "arka plan kaplamayla örtülü", hit.overlay && !hit.page, hit.tag);

  const subject = dlg.getByRole("combobox", { name: "Ders" });
  const oldSubject = (await subject.textContent()).trim();
  await act(subject);
  const listbox = page.getByRole("listbox");
  await listbox.waitFor();
  const option = listbox.getByRole("option").filter({ hasNotText: oldSubject }).nth(1);
  const optText = (await option.textContent()).trim();
  await act(option);
  await listbox.waitFor({ state: "detached" });
  const newSubject = (await subject.textContent()).trim();
  check(vp, "panel içindeki Select çalışır", newSubject === optText && newSubject !== oldSubject, `${oldSubject} → ${newSubject}`);
  await act(subject);
  await listbox.waitFor();
  await page.keyboard.press("Escape");
  await listbox.waitFor({ state: "detached" });
  check(vp, "Escape önce listeyi kapatır, panel açık kalır", await dlg.isVisible());

  await page.keyboard.press("Escape");
  await dlg.waitFor({ state: "detached" });
  await page.waitForTimeout(100);
  const after = await bodyState(page);
  check(vp, "kapanınca <body> pointer-events geri alındı", after.body === before.body, `"${after.body}"`);
  check(vp, "kapanınca gövde çocukları eski hâlinde", JSON.stringify(after.kids) === JSON.stringify(before.kids), after.kids.filter(Boolean).join(",") || "satır içi değer yok");
  check(vp, "odak tetikleyiciye döndü", /ekle/i.test(await activeName(page)), await activeName(page));

  // --- 5: panelden panele geçiş --- (Liste görünümü: haftanın tamamı; telefonda varsayılan "Gün"de kendi görev olmayabilir)
  await act(page.getByRole("radio", { name: "Liste" }).locator("visible=true").first());
  const selfRow = page.locator("main li").filter({ has: page.locator("button[aria-pressed]") }).filter({ hasText: "Kendi görevin" }).first();
  const rowOpen = selfRow.locator("button:not([aria-pressed])").first();
  const rowName = ((await rowOpen.getAttribute("aria-label")) || (await rowOpen.textContent()) || "").trim().slice(0, 40);
  await act(rowOpen);
  await dlg.waitFor();
  await act(dlg.getByRole("button", { name: "Düzenle" }));
  await page.getByRole("heading", { name: "Görevi düzenle" }).waitFor();
  const hit2 = await hitAt(page, pt);
  check(vp, "geçişte yeni kaplama da arka planı örter", hit2.overlay && !hit2.page, hit2.tag);
  const overlaysMarked = await page.evaluate(() => [...document.querySelectorAll("body > .bg-overlay, body > [class*='bg-overlay']")].every((o) => o.style.pointerEvents === "auto"));
  check(vp, "kaplamalar satır içi pointer-events:auto taşır", overlaysMarked);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.waitForTimeout(100);
  const after2 = await bodyState(page);
  check(vp, "geçiş sonrası <body> temiz", after2.body === before.body && JSON.stringify(after2.kids) === JSON.stringify(before.kids));
  check(vp, "zincirin sonunda odak görev satırına döner", (await activeName(page)) === rowName, await activeName(page));

  // --- 6: kaplamaya tıklamak ---
  const pressedBefore = await page.locator("main button[aria-pressed=true]").count();
  const url = page.url();
  await act(trigger);
  await dlg.waitFor();
  await topic.waitFor();
  if (vp.mobile) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  const closed = await dlg.waitFor({ state: "detached", timeout: 3000 }).then(() => true, () => false);
  await page.waitForTimeout(150);
  const pressedAfter = await page.locator("main button[aria-pressed=true]").count();
  check(vp, "kaplamaya tıklamak paneli kapatır, sayfayı etkilemez", closed && page.url() === url && pressedAfter === pressedBefore, `kapandı=${closed}, işaretli ${pressedBefore}→${pressedAfter}`);

  // --- 7: görev işaretleme + Geri al ---
  await page.goto(B + "/ogrenci", { waitUntil: "networkidle" });
  const list = page.locator("section[aria-labelledby=today-tasks]");
  const counter = async () => (await list.locator("h2 + span").textContent()).trim();
  const pressed = () => list.locator("button[aria-pressed=true]").count();
  const p0 = await pressed();
  const c0 = await counter();
  await act(list.locator("button[aria-pressed=false]").first());
  await page.waitForTimeout(150);
  const p1 = await pressed();
  const c1 = await counter();
  check(vp, "görev işaretlenince satır ve sayaç güncellenir", p1 === p0 + 1 && c1 !== c0 && c1.startsWith(`${p1}/`), `${c0} → ${c1}`);
  await act(page.getByRole("button", { name: "Geri al" }).first());
  await page.waitForTimeout(150);
  const p2 = await pressed();
  const c2 = await counter();
  check(vp, "Geri al işaretlemeyi geri alır", p2 === p0 && c2 === c0, `${c1} → ${c2}`);

  check(vp, "konsol/sayfa hatası yok", errors.length === 0, errors.slice(0, 2).join(" | "));
  await browser.close();
}

(async () => {
  console.log(`motor: ${engineName} · adres: ${B}`);
  for (const vp of VIEWPORTS) {
    try {
      await scenario(vp);
    } catch (e) {
      check(vp, "senaryo tamamlandı", false, e.message.split("\n")[0]);
    }
  }
  const failed = results.filter((r) => !r.ok);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ engine: engineName, base: B, results }, null, 2));
  console.log(`${results.length - failed.length}/${results.length} geçti`);
  console.log(failed.length ? "SONUÇ: BAŞARISIZ" : "SONUÇ: GEÇTİ");
  process.exit(failed.length ? 1 : 0);
})();
