/**
 * Haftalık yüzdenin tek tanımı vardır; öğrenci, koç ve veli ekranları aynı sayıyı gösterir.
 * Yüzde = (tamamlanan + kısmen × 0,5) ÷ günü gelen görev. Günü gelen görev: geçmiş günlerin hepsi ve bugün işaretlenenler.
 * Günü gelen görev yoksa yüzde de yoktur (null): ekran "—" yazar, %0 yazmaz ve koçun ortalamasına katmaz.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { buildRow, coachRows } = await src("state/coach-rows.ts");
const { CURRENT_WEEK, progressLabel, tasksInWeek, weekCompletionSoFar, weekProgress } = await src("state/selectors.ts");
const { FULL_ROSTER } = await src("data/roster.ts");
const { addDays, DEMO_TODAY } = await src("lib/dates.ts");
const { formatPercent } = await src("lib/format.ts");

const DUN = addDays(DEMO_TODAY, -1);
const YARIN = addDays(DEMO_TODAY, 1);
const kisi = (id) => FULL_ROSTER.find((s) => s.id === id);
const hafta = (durum, baslangic = CURRENT_WEEK) => weekProgress(tasksInWeek(durum, "elif", baslangic));
const yuzde = (durum) => formatPercent(weekCompletionSoFar(durum, "elif"));
const gorevleri = (degistir) => ({ ...initialState, tasks: initialState.tasks.flatMap((t) => (t.studentId === "elif" ? degistir(t) : [t])) });
const isaretle = (durum, id, status) => reducer(durum, { type: "task/patch", id, patch: { status } });
const bul = (kosul) => initialState.tasks.find((t) => t.studentId === "elif" && kosul(t));
const ornek = bul((t) => t.source === "self");
const ekle = (yama) => ({ ...initialState, tasks: [...initialState.tasks, { ...ornek, id: "ek-1", status: "bekliyor", result: undefined, actualMinutes: undefined, note: undefined, ...yama }] });

test("örnek öğrenci: 30 görevin 7'sinin günü geldi, 6'sı tamam, 1'i kısmen; yüzde 93", () => {
  assert.deepEqual(hafta(initialState), { total: 30, due: 7, done: 6, partial: 1, ratio: 6.5 / 7 });
  assert.equal(yuzde(initialState), "%93");
});

test("bugünün bekleyen görevi işaretlenince sayılır: tamamlandı, kısmen ve atlandı", () => {
  const bekleyen = bul((t) => t.date === DEMO_TODAY && t.status === "bekliyor");
  assert.equal(yuzde(isaretle(initialState, bekleyen.id, "tamamlandi")), "%94");
  assert.equal(yuzde(isaretle(initialState, bekleyen.id, "atlandi")), "%81");
  assert.deepEqual(hafta(isaretle(initialState, bekleyen.id, "kismen")), { total: 30, due: 8, done: 6, partial: 2, ratio: 7 / 8 });
});

test("dünden kalan bekleyen görev bölende kalır; bugün bekleyen görev kalmaz", () => {
  assert.equal(hafta(ekle({ date: DUN })).ratio, 6.5 / 8);
  assert.equal(hafta(ekle({ date: DEMO_TODAY })).ratio, 6.5 / 7);
});

test("yarının görevi bugün bitince yüzde değişmez, günü gelince sayılır", () => {
  const yarin = bul((t) => t.date === YARIN && t.status === "bekliyor");
  assert.deepEqual(hafta(isaretle(initialState, yarin.id, "tamamlandi")), hafta(initialState));
});

test("günü gelen görev yokken yüzde yoktur; koçun satırında ilerleme açık ama değer boştur", () => {
  const ileride = gorevleri((t) => (t.date > DEMO_TODAY ? [t] : []));
  const bekleyen = gorevleri((t) => (t.date === DEMO_TODAY && t.status === "bekliyor" ? [t] : []));
  const gorevsiz = gorevleri(() => []);
  for (const [ad, durum] of Object.entries({ ileride, bekleyen, gorevsiz })) {
    assert.equal(weekCompletionSoFar(durum, "elif"), null, ad);
    assert.equal(hafta(durum).due, 0, ad);
    const satir = buildRow(durum, kisi("elif"));
    assert.equal(satir.canProgress, true, ad);
    assert.equal(satir.completion, null, ad);
  }
  assert.ok(hafta(ileride).total > 0 && hafta(bekleyen).total > 0, "karşı örnek: görevler var, yalnızca günü gelmedi");
});

test("günü gelen ama hiç yapılmayan görev %0'dır, boş değildir", () => {
  const hic = gorevleri((t) => (t.date === DUN ? [{ ...t, status: "bekliyor" }] : []));
  assert.equal(weekCompletionSoFar(hic, "elif"), 0);
  assert.equal(yuzde(hic), "%0");
});

test("geçen hafta tamamıyla, gelecek hafta hiç sayılmaz", () => {
  const gecen = addDays(CURRENT_WEEK, -7);
  const gelecek = addDays(CURRENT_WEEK, 7);
  const kaydir = (gun) => gorevleri((t) => [{ ...t, date: addDays(t.date, gun) }]);
  const eski = kaydir(-7);
  assert.deepEqual(hafta(eski, gecen), { total: 30, due: 30, done: 6, partial: 1, ratio: 6.5 / 30 });
  assert.deepEqual(hafta(kaydir(7), gelecek), { total: 30, due: 0, done: 0, partial: 0, ratio: null });
});

test("taslak ve plandan kaldırılan görev sayılmaz; öğrencinin kendi görevi sayılır", () => {
  const once = hafta(initialState);
  assert.deepEqual(hafta(ekle({ date: DUN, source: "coach", draft: true })), once);
  assert.deepEqual(hafta(ekle({ date: DUN, source: "coach", status: "atlandi", removedAt: "2026-12-08T09:00:00.000Z" })), once);
  assert.deepEqual(hafta(ekle({ date: DUN, status: "tamamlandi" })), { ...once, total: 31, due: 8, done: 7, ratio: 7.5 / 8 });
});

test("koçun gördüğü oran öğrencinin gördüğüyle aynıdır; paylaşım kapalıysa koçta hiç yoktur", () => {
  const buyuk = reducer(initialState, { type: "coach/scale", scale: "large" });
  const acik = coachRows(buyuk).filter((r) => r.canProgress);
  assert.ok(acik.length > 50);
  for (const r of acik) assert.equal(r.completion, weekProgress(tasksInWeek(buyuk, r.s.id, CURRENT_WEEK)).ratio, r.s.id);
  const kapali = buildRow(iliskiyiDegistir(initialState, "rel-elif-burak", { scopes: { "progress.read": "off" } }), kisi("elif"));
  assert.equal(kapali.canProgress, false);
  assert.equal(kapali.completion, null);
});

test("koçun gördüğü sayı kısmen yapılanı da söyler; ek Türkçeye uyar", () => {
  const p = (due, done, partial) => progressLabel({ total: due, due, done, partial, ratio: due ? (done + partial / 2) / due : null });
  assert.equal(progressLabel(hafta(initialState)), "6/7 görev, 1’i kısmen");
  assert.equal(p(6, 6, 0), "6/6 görev");
  assert.equal(p(0, 0, 0), "Günü gelen görev yok");
  const ekler = { 1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u", 10: "u", 12: "si", 20: "si", 30: "u", 40: "ı", 50: "si", 60: "ı", 70: "i", 80: "i", 90: "ı", 100: "ü" };
  for (const [n, ek] of Object.entries(ekler)) assert.equal(p(120, 0, Number(n)), `0/120 görev, ${n}’${ek} kısmen`);
});
