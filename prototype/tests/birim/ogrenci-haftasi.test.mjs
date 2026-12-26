/**
 * Öğrenci kendi görevlerini yalnızca içinde bulunduğu haftada ekler, düzenler ve siler. İşaret bilgisi (durum, sonuç,
 * süre, not) her haftada açıktır ve "Geri al" çalışır. Koçun görevinin içeriği öğrencinin yolundan değişmez. Koç, bu
 * haftadan sonrasına da görev koyabilir; onun geçmiş hafta kuralı gecmis-haftalar.test.mjs içindedir. Kendi görevlerinin
 * kuralı koçu olan ve olmayan öğrencide aynıdır; koçluğu bitmiş koçun görevi ise bütünüyle kilitlidir (kocluk-bitisi.test.mjs).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { CURRENT_WEEK } = await src("state/selectors.ts");
const { addDays, DEMO_TODAY } = await src("lib/dates.ts");
const guard = await src("state/task-guard.ts");

const gun = (n) => addDays(CURRENT_WEEK, n);
const PAZAR = gun(6);
const DISARISI = { "geçen hafta": gun(-1), "gelecek hafta": gun(7), "üç ay sonra": gun(91) };
const kendi = (id, date, yama = {}) => ({ id, studentId: "elif", date, subject: "mat", type: "soru", topic: "Türev", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "self", ...yama });
const kocun = (id, date, yama = {}) => kendi(id, date, { source: "coach", ...yama });
const ile = (...gorevler) => ({ ...initialState, tasks: [...initialState.tasks, ...gorevler] });
const kaydet = (durum, task) => reducer(durum, { type: "task/upsert", task });
const isaretle = (durum, id, patch) => reducer(durum, { type: "task/patch", id, patch });
const sil = (durum, id) => reducer(durum, { type: "task/delete", id });
const bul = (durum, id) => durum.tasks.find((t) => t.id === id);
/** Boş bırakılmış alan ile hiç yazılmamış alan aynı sayılır. */
const duz = (x) => JSON.parse(JSON.stringify(x));
const SONUC = { status: "kismen", result: { d: 12, y: 3, b: 5 }, actualMinutes: 35, note: "Son beş soru kaldı" };

test("bu haftada: ekler, hafta içinde başka güne taşır, siler ve silmeyi geri alır", () => {
  for (const date of [CURRENT_WEEK, DEMO_TODAY, PAZAR]) {
    const eklendi = kaydet(initialState, kendi("k", date));
    assert.equal(eklendi.tasks.length, initialState.tasks.length + 1, date);
    for (const yeni of [CURRENT_WEEK, PAZAR]) {
      const tasindi = kaydet(eklendi, { ...kendi("k", yeni), topic: "İntegral" });
      assert.deepEqual([bul(tasindi, "k").date, bul(tasindi, "k").topic], [yeni, "İntegral"]);
      const silindi = sil(tasindi, "k");
      assert.equal(bul(silindi, "k"), undefined);
      assert.deepEqual(bul(kaydet(silindi, bul(tasindi, "k")), "k"), bul(tasindi, "k"));
    }
  }
});

for (const [ad, date] of Object.entries(DISARISI)) {
  test(`${ad}: ekleyemez, bu haftadaki görevini oraya taşıyamaz`, () => {
    assert.equal(kaydet(initialState, kendi("k", date)), initialState);
    assert.equal(reducer(initialState, { type: "task/addMany", tasks: [kendi("k1", DEMO_TODAY), kendi("k2", date)] }), initialState);
    const durum = ile(kendi("k", DEMO_TODAY));
    assert.equal(kaydet(durum, { ...bul(durum, "k"), date }), durum);
  });

  test(`${ad}: kendi görevinin içeriğini değiştiremez, silemez, bu haftaya taşıyamaz`, () => {
    const durum = ile(kendi("k", date));
    assert.equal(sil(durum, "k"), durum);
    for (const yama of [{ topic: "Başka konu" }, { date: DEMO_TODAY }, { targetQuestions: 5, targetMinutes: 5 }]) assert.deepEqual(duz(kaydet(durum, { ...bul(durum, "k"), ...yama }).tasks), duz(durum.tasks), JSON.stringify(yama));
  });

  test(`${ad}: koçun ve kendi görevini işaretler, sonuç ve not girer, geri alır`, () => {
    for (const t of [kocun("g", date), kendi("g", date)]) {
      const durum = ile(t);
      const isaretli = isaretle(durum, "g", SONUC);
      assert.deepEqual(duz(bul(isaretli, "g")), duz({ ...t, ...SONUC }));
      assert.deepEqual(duz(kaydet(isaretli, t).tasks), duz(durum.tasks), `geri alma: ${t.source}`);
      // İkinci bir işaretin geri alınması ilk işarete döner.
      const ilk = bul(isaretli, "g");
      assert.deepEqual(duz(bul(kaydet(isaretle(isaretli, "g", { status: "tamamlandi", note: undefined }), ilk), "g")), duz(ilk));
    }
  });
}

test("koçun görevinin içeriği öğrencinin yolundan değişmez ve görev silinmez", () => {
  const durum = ile(kocun("g", DEMO_TODAY), kendi("k", DEMO_TODAY));
  const g = bul(durum, "g");
  assert.equal(sil(durum, "g"), durum);
  for (const yama of [{ topic: "Başka konu" }, { date: PAZAR }, { source: "self" }, { removedAt: "2026-12-08T09:00:00.000Z" }, { targetQuestions: 1 }]) {
    assert.deepEqual(duz(kaydet(durum, { ...g, ...yama }).tasks), duz(durum.tasks), `kaydet ${JSON.stringify(yama)}`);
    assert.deepEqual(duz(isaretle(durum, "g", yama).tasks), duz(durum.tasks), `işaretle ${JSON.stringify(yama)}`);
  }
  // Kendi görevi koçun görevine ya da başka öğrencinin görevine dönüşmez.
  assert.equal(kaydet(durum, { ...bul(durum, "k"), source: "coach" }), durum);
  assert.equal(kaydet(durum, { ...bul(durum, "k"), studentId: "baskasi" }), durum);
});

test("işaretleme yalnızca gönderilen alanı yazar", () => {
  const durum = ile(kocun("g", DEMO_TODAY, SONUC));
  assert.deepEqual(bul(isaretle(durum, "g", { status: "tamamlandi" }), "g"), { ...bul(durum, "g"), status: "tamamlandi" });
  assert.equal(bul(isaretle(durum, "g", { note: undefined }), "g").note, undefined);
  assert.deepEqual(bul(isaretle(durum, "g", { note: undefined }), "g").result, SONUC.result);
});

test("geri alma, koçun bu arada yaptığı değişikliği bozmaz", () => {
  const eski = kocun("g", DEMO_TODAY);
  const isaretli = isaretle(ile(eski), "g", { status: "atlandi" });
  const degisti = { ...isaretli, tasks: isaretli.tasks.map((t) => (t.id === "g" ? { ...t, topic: "Koçun yeni konusu", removedAt: "2026-12-08T12:00:00.000Z" } : t)) };
  const geri = bul(kaydet(degisti, eski), "g");
  assert.deepEqual([geri.status, geri.topic, geri.removedAt], ["bekliyor", "Koçun yeni konusu", "2026-12-08T12:00:00.000Z"]);
});

test("koçluk bittikten sonra ve koçu hiç yokken de kendi görevlerinde aynı kural geçerlidir", () => {
  const temel = ile(kocun("g", DEMO_TODAY), kendi("k", DEMO_TODAY));
  const bitmis = iliskiyiDegistir(temel, "rel-elif-burak", { status: "ended" });
  assert.equal(isaretle(bitmis, "g", SONUC), bitmis, "biten koçluğun görevi işaretlenmez");
  assert.equal(kaydet(bitmis, { ...bul(bitmis, "g"), status: "tamamlandi" }), bitmis, "biten koçluğun görevi geri alma yoluyla da değişmez");
  for (const durum of [bitmis, { ...temel, relationships: temel.relationships.filter((r) => r.studentId !== "elif") }]) {
    assert.deepEqual(duz(kaydet(isaretle(durum, "k", SONUC), bul(durum, "k")).tasks), duz(durum.tasks), "işaretini geri alır");
    assert.deepEqual(duz(kaydet(sil(durum, "k"), bul(durum, "k")).tasks), duz(durum.tasks), "sildiğini geri alır");
    assert.equal(kaydet(durum, kendi("yeni", PAZAR)).tasks.length, durum.tasks.length + 1);
    assert.equal(kaydet(durum, kendi("yeni", gun(7))), durum, "gelecek hafta kapalı");
    assert.equal(kaydet(durum, kocun("yeni", DEMO_TODAY)), durum, "koç görevi eklenmez");
  }
});

test("koç gelecek haftaya taslak ekler, toplu ekler ve sildiği taslağı geri alır", () => {
  const taslak = kocun("t", gun(9), { draft: true, relationshipId: "rel-elif-burak" });
  const eklendi = kaydet(initialState, taslak);
  assert.equal(bul(eklendi, "t"), taslak);
  const silindi = reducer(eklendi, { type: "task/coachDelete", id: "t" });
  assert.equal(bul(silindi, "t"), undefined);
  assert.equal(bul(kaydet(silindi, taslak), "t"), taslak);
  assert.equal(reducer(initialState, { type: "task/addMany", tasks: [taslak, kocun("t2", gun(13), { draft: true })] }).tasks.length, initialState.tasks.length + 2);
  const izinsiz = iliskiyiDegistir(initialState, "rel-elif-burak", { scopes: { "plans.manage": "off" } });
  assert.equal(kaydet(izinsiz, taslak), izinsiz);
});

test("hafta pazartesiden pazara kadardır: pazar günü o hafta açık, pazartesi olunca kapanır", () => {
  const { studentCanPlan, studentCanEdit } = guard;
  for (const bugun of [CURRENT_WEEK, DEMO_TODAY, PAZAR]) for (let i = 0; i < 7; i++) assert.equal(studentCanPlan(gun(i), bugun), true, `${gun(i)} / ${bugun}`);
  for (let i = 0; i < 7; i++) assert.equal(studentCanPlan(gun(i), gun(7)), false, `${gun(i)} yeni haftada`);
  assert.deepEqual([studentCanPlan(gun(7), PAZAR), studentCanPlan(gun(7), gun(7)), studentCanPlan(gun(-1), CURRENT_WEEK)], [false, true, false]);
  // Yıl dönümü: 28 Aralık 2026 – 3 Ocak 2027 tek haftadır.
  assert.deepEqual([studentCanPlan("2027-01-03", "2026-12-28"), studentCanPlan("2027-01-04", "2026-12-28")], [true, false]);
  assert.deepEqual([studentCanEdit(kendi("k", PAZAR), PAZAR), studentCanEdit(kendi("k", PAZAR), gun(7)), studentCanEdit(kocun("g", PAZAR), PAZAR)], [true, false, false]);
});
