/**
 * Koçun yazma işlemleri de aynı yetki tablosuna uyar: ekran düğmeyi gizlemeyi unutsa bile işlem uygulanmaz.
 * Öğrencinin kendi görevleri ilişkinin durumundan etkilenmez; koçun görevleri koçluk bitince öğrenciye de kilitlenir.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { hasStudentRecord, importRemovableIds } = await src("state/task-guard.ts");
const { DEMO_COACH } = await src("state/access.ts");
const { CURRENT_WEEK, examsOf, visibleExams } = await src("state/selectors.ts");
const { DEMO_TODAY } = await src("lib/dates.ts");

const ILISKI = "rel-elif-burak";
const kur = (status, scopes = {}) => iliskiyiDegistir(initialState, ILISKI, { status, scopes });
const elifin = initialState.tasks.filter((t) => t.studentId === "elif" && t.source === "coach" && !t.removedAt && !t.draft);
const kayitsiz = elifin.find((t) => !hasStudentRecord(t) && t.date >= DEMO_TODAY);
const kismen = elifin.find((t) => t.status === "kismen") ?? elifin.find((t) => t.status === "atlandi");
const yeni = { ...kayitsiz, id: "yeni-1", title: undefined, status: "bekliyor", draft: true };
const duzelt = (t, yama) => ({ date: t.date, subject: t.subject, type: t.type, topic: t.topic, title: t.title, description: t.description, targetQuestions: t.targetQuestions, targetMinutes: t.targetMinutes, ...yama });
const deneme = { id: "ex-yeni", studentId: "elif", type: "TYT", name: "Sentetik", date: DEMO_TODAY, enteredBy: "coach", sections: {} };
const not = { ...initialState.notes[0], id: "not-yeni", studentId: "elif" };

const PLAN = {
  "yeni koç görevi": { type: "task/upsert", task: yeni },
  "toplu ekleme": { type: "task/addMany", tasks: [yeni] },
  "taslakları atama": { type: "task/assignDrafts", studentId: "elif", week: CURRENT_WEEK },
  "dosyadan program": { type: "task/import", studentId: "elif", removeIds: [], tasks: [yeni], kind: "xlsx", assigned: 0 },
  "düzenleme": { type: "task/coachEdit", id: kayitsiz.id, edit: duzelt(kayitsiz, { topic: "Yeni konu" }) },
  "silme": { type: "task/coachDelete", id: kayitsiz.id },
  "plandan kaldırma": { type: "task/coachRemove", id: kismen.id, at: "2026-12-09T09:00:00.000Z" },
};
const taslakli = (durum) => ({ ...durum, tasks: [...durum.tasks, { ...yeni, id: "taslak-1" }] });

test("sentetik veride denemeler için uygun görevler var", () => {
  assert.ok(kayitsiz && kismen && hasStudentRecord(kismen));
});

for (const [ad, islem] of Object.entries(PLAN)) {
  test(`plan işlemi: ${ad} yalnızca etkin ilişkide ve plan izniyle uygulanır`, () => {
    const acik = taslakli(kur("active", { "plans.manage": "on" }));
    assert.notDeepEqual(reducer(acik, islem).tasks, acik.tasks, "karşı örnek: izin varken uygulanmalı");
    for (const [status, izin] of [["pending_guardian", "on"], ["pending_seat", "on"], ["ended", "on"], ["active", "off"]]) {
      const durum = taslakli(kur(status, { "plans.manage": izin }));
      assert.equal(reducer(durum, islem), durum, `${status}/${izin}`);
    }
  });
}

test("koç deneme sonucunu yalnızca izin verilince girer; öğrenci her zaman girer", () => {
  const izinli = kur("active", { "exams.write": "on" });
  assert.equal(reducer(izinli, { type: "exam/add", exam: deneme }).exams.length, izinli.exams.length + 1);
  for (const durum of [kur("active", { "exams.write": "off" }), kur("active", { "exams.write": "pending_guardian" }), kur("ended", { "exams.write": "on" })])
    assert.equal(reducer(durum, { type: "exam/add", exam: deneme }), durum);
  const bitmis = kur("ended");
  assert.equal(reducer(bitmis, { type: "exam/add", exam: { ...deneme, enteredBy: "self" } }).exams.length, bitmis.exams.length + 1);
});

test("öğrenci sildiği denemeyi geri alır; denemeyi koçun girmiş olması ve koçun izni bunu değiştirmez", () => {
  const kayitlar = initialState.exams.filter((e) => e.studentId === "elif");
  assert.ok(kayitlar.some((e) => e.enteredBy === "coach") && kayitlar.some((e) => e.enteredBy === "self"), "iki tür kayıt da örnekte olmalı");
  for (const [status, izin] of [["active", "on"], ["active", "off"], ["active", "pending_guardian"], ["ended", "on"]]) {
    const durum = kur(status, { "exams.write": izin, "history.past_exams": "off" });
    for (const e of kayitlar) {
      const silindi = reducer(durum, { type: "exam/delete", id: e.id });
      assert.ok(!examsOf(silindi, "elif").some((x) => x.id === e.id));
      assert.equal(reducer(silindi, { type: "exam/delete", id: e.id }), silindi, "ikinci basış bir şey yapmaz");
      const geri = reducer(silindi, { type: "exam/restore", id: e.id });
      assert.deepEqual(examsOf(geri, "elif"), examsOf(durum, "elif"), `${status}/${izin}/${e.enteredBy}`);
      assert.equal(reducer(geri, { type: "exam/restore", id: e.id }), geri, "ikinci basışta kayıt yinelenmez");
    }
    assert.equal(reducer(durum, { type: "exam/restore", id: "ex-yeni" }), durum, "silinmemiş kayıt geri alınamaz");
    assert.equal(reducer(durum, { type: "exam/delete", id: "yok" }), durum);
  }
});

test("silinen denemeyi koç da göremez", () => {
  const durum = kur("active", { "exams.read": "on", "history.past_exams": "on" });
  const gorulen = visibleExams(durum, DEMO_COACH, "elif");
  assert.ok(gorulen.length > 1);
  const silindi = reducer(durum, { type: "exam/delete", id: gorulen[0].id });
  assert.deepEqual(visibleExams(silindi, DEMO_COACH, "elif"), gorulen.slice(1));
});

test("aynı gün girilen denemelerin sırası, hangi sırayla silinip geri alınırsa alınsın değişmez", () => {
  const ekle = (s, id, type) => reducer(s, { type: "exam/add", exam: { ...deneme, id, type, enteredBy: "self" } });
  const durum = ekle(ekle(ekle(initialState, "ayni-1", "TYT"), "ayni-2", "TYT"), "ayni-3", "AYT");
  const sira = (s) => examsOf(s, "elif").map((e) => e.id);
  assert.deepEqual(sira(durum).slice(-3), ["ayni-1", "ayni-2", "ayni-3"]);
  for (const silinen of [["ayni-1"], ["ayni-2"], ["ayni-1", "ayni-2"], ["ayni-2", "ayni-1"], ["ayni-3", "ayni-1", "ayni-2"]]) {
    const eksik = silinen.reduce((s, id) => reducer(s, { type: "exam/delete", id }), durum);
    assert.equal(sira(eksik).length, sira(durum).length - silinen.length);
    for (const geriSirasi of [silinen, [...silinen].reverse()]) {
      const geri = geriSirasi.reduce((s, id) => reducer(s, { type: "exam/restore", id }), eksik);
      assert.deepEqual(sira(geri), sira(durum), `${silinen} silindi, ${geriSirasi} sırasıyla geri alındı`);
    }
  }
});

test("koç notu yalnızca etkin ilişkide eklenir", () => {
  assert.equal(reducer(initialState, { type: "note/add", note: not }).notes.length, initialState.notes.length + 1);
  for (const status of ["pending_guardian", "pending_seat", "ended"]) {
    const durum = kur(status);
    assert.equal(reducer(durum, { type: "note/add", note: not }), durum, status);
  }
});

test("öğrenci, ilişki bitince koçun görevini işaretleyemez; kendi görevini ekler, işaretler ve geri alır", () => {
  const dene = (durum, t) => {
    const isaretli = reducer(durum, { type: "task/patch", id: t.id, patch: { status: "tamamlandi" } });
    assert.equal(isaretli.tasks.find((x) => x.id === t.id).status, "tamamlandi");
    assert.equal(reducer(isaretli, { type: "task/upsert", task: t }).tasks.find((x) => x.id === t.id).status, "bekliyor");
  };
  const bitmis = kur("ended");
  assert.equal(reducer(bitmis, { type: "task/patch", id: kayitsiz.id, patch: { status: "tamamlandi" } }), bitmis);
  assert.equal(reducer(bitmis, { type: "task/upsert", task: { ...kayitsiz, status: "tamamlandi" } }), bitmis);
  dene(initialState, kayitsiz);
  const kendi = { ...yeni, id: "kendi-1", source: "self", draft: false, relationshipId: undefined };
  const eklendi = reducer(bitmis, { type: "task/upsert", task: kendi });
  assert.equal(eklendi.tasks.length, bitmis.tasks.length + 1);
  dene(eklendi, kendi);
});

test("ilerleme kapalıyken öğrencinin kaydı olan göreve koç dokunamaz; kaydı olmayan görev düzenlenir ve silinir", () => {
  const kapali = kur("active", { "progress.read": "off" });
  const kayitli = elifin.filter(hasStudentRecord);
  assert.ok(kayitli.length > 3);
  for (const t of kayitli) {
    assert.equal(reducer(kapali, { type: "task/coachEdit", id: t.id, edit: duzelt(t, { topic: "Yeni konu" }) }), kapali, `düzenleme ${t.id}`);
    assert.equal(reducer(kapali, { type: "task/coachRemove", id: t.id, at: "2026-12-09T09:00:00.000Z" }), kapali, `kaldırma ${t.id}`);
    assert.equal(reducer(kapali, { type: "task/coachDelete", id: t.id }), kapali, `silme ${t.id}`);
  }
  assert.notEqual(reducer(kapali, PLAN["düzenleme"]), kapali);
  assert.notEqual(reducer(kapali, PLAN["silme"]), kapali);
});

test("öğrencinin girdiği tek bir bilgi de kayıttır: koç o görevi silemez, dosya onu değiştirmez; kaldırılan görevde kayıt durur", () => {
  const KAYIT = { işaret: { status: "atlandi" }, sonuç: { result: { d: 1, y: 0, b: 0 } }, süre: { actualMinutes: 5 }, not: { note: "Yarın bakacağım" } };
  const at = "2026-12-09T09:00:00.000Z";
  assert.equal(hasStudentRecord({ ...kayitsiz, note: "   " }), false, "boş not kayıt değildir");
  for (const [ad, yama] of Object.entries(KAYIT)) {
    const t = { ...kayitsiz, ...yama };
    const durum = { ...initialState, tasks: initialState.tasks.map((x) => (x.id === t.id ? t : x)) };
    assert.equal(hasStudentRecord(t), true, ad);
    assert.equal(reducer(durum, { type: "task/coachDelete", id: t.id }), durum, `${ad}: silinmez`);
    assert.equal(importRemovableIds(durum.tasks, "elif", [t.id]).size, 0, `${ad}: dosya değiştirmez`);
    assert.deepEqual(reducer(durum, { type: "task/coachRemove", id: t.id, at }).tasks.find((x) => x.id === t.id), { ...t, removedAt: at }, `${ad}: kaldırılınca kayıt durur`);
  }
});

test("ilerleme kapatılmadan önce kaldırılan görev geri alınabilir", () => {
  const kaldirilmis = reducer(initialState, PLAN["plandan kaldırma"]);
  assert.ok(kaldirilmis.tasks.find((t) => t.id === kismen.id).removedAt);
  const kapali = iliskiyiDegistir(kaldirilmis, ILISKI, { scopes: { "progress.read": "off" } });
  assert.equal(reducer(kapali, { type: "task/coachRestore", id: kismen.id }).tasks.find((t) => t.id === kismen.id).removedAt, undefined);
});
