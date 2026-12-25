/**
 * Koçun "Öğrenciye ata"sı yalnızca baktığı haftanın taslaklarını atar. Pencerede yazan sayı ile atanan görev sayısı
 * aynı işlevden gelir. Günü geçmiş ve seçim bekleyen taslaklar atanmaz; atanmayan hiçbir taslak kaybolmaz.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { CURRENT_WEEK, tasksInWeek, weekCompletionSoFar } = await src("state/selectors.ts");
const { DEMO_COACH } = await src("state/access.ts");
const { addDays, DEMO_TODAY } = await src("lib/dates.ts");
const { weekDrafts } = await src("state/task-guard.ts");

const GELECEK = addDays(CURRENT_WEEK, 7);
/** Aynı koçun başka bir öğrencisi. */
const BASKASI = initialState.relationships.find((r) => r.coachId === DEMO_COACH.id && r.studentId !== "elif" && r.status === "active").studentId;
const taslak = (id, date, yama = {}) => ({ id, studentId: "elif", date, subject: "matematik", type: "soru", topic: "Türev", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "coach", draft: true, ...yama });
const ile = (...taslaklar) => ({ ...initialState, tasks: [...initialState.tasks, ...taslaklar] });
const ata = (durum, week, studentId = "elif") => reducer(durum, { type: "task/assignDrafts", studentId, week });
/** Taslaklıktan çıkan görevler. */
const atanan = (once, sonra) => sonra.tasks.filter((t) => !t.draft && once.tasks.find((o) => o.id === t.id)?.draft).map((t) => t.id).sort();

const BU = [taslak("bu-1", DEMO_TODAY), taslak("bu-2", addDays(CURRENT_WEEK, 6))];
const SONRAKI = [taslak("son-1", GELECEK), taslak("son-2", addDays(GELECEK, 3)), taslak("son-3", addDays(GELECEK, 6))];

test("iki haftada taslak varken yalnızca seçilen hafta atanır; hafta pazartesiden pazara kadardır", () => {
  const uzak = taslak("uzak", addDays(GELECEK, 7));
  const durum = ile(...BU, ...SONRAKI, uzak);
  const gelecek = ata(durum, GELECEK);
  assert.deepEqual(atanan(durum, gelecek), ["son-1", "son-2", "son-3"]);
  const bu = ata(durum, CURRENT_WEEK);
  assert.deepEqual(atanan(durum, bu), ["bu-1", "bu-2"]);
  // Öteki haftalar sonra ayrıca atanabilir; hiçbir taslak kaybolmaz.
  assert.deepEqual(atanan(durum, ata(ata(gelecek, CURRENT_WEEK), addDays(GELECEK, 7))), ["bu-1", "bu-2", "son-1", "son-2", "son-3", "uzak"]);
  assert.equal(gelecek.tasks.length, durum.tasks.length);
});

test("atama yalnızca taslak işaretini kaldırır; öğrenci görevleri kendi haftasında görür", () => {
  const durum = ile(...BU, ...SONRAKI);
  const sonra = ata(durum, GELECEK);
  assert.deepEqual(sonra.tasks.map((t) => ({ ...t, draft: undefined })), durum.tasks.map((t) => ({ ...t, draft: undefined })));
  assert.equal(tasksInWeek(durum, "elif", GELECEK).length, 0);
  assert.equal(tasksInWeek(sonra, "elif", GELECEK).length, 3);
  assert.deepEqual(tasksInWeek(sonra, "elif", CURRENT_WEEK), tasksInWeek(durum, "elif", CURRENT_WEEK));
});

test("günü geçmiş taslak atanmaz: öğrencinin yapma fırsatı olmadığı görev yüzdeyi düşürmez", () => {
  const dun = taslak("dun", addDays(DEMO_TODAY, -1));
  const durum = ile(dun, ...BU);
  const sonra = ata(durum, CURRENT_WEEK);
  assert.deepEqual(atanan(durum, sonra), ["bu-1", "bu-2"]);
  assert.equal(sonra.tasks.find((t) => t.id === "dun").draft, true, "taslak silinmez, yerinde kalır");
  assert.equal(weekCompletionSoFar(sonra, "elif"), weekCompletionSoFar(initialState, "elif"));
  // Koç gününü ileri alınca atanabilir.
  const { date, subject, type, title, topic, description, targetQuestions, targetMinutes } = { ...dun, date: DEMO_TODAY };
  const tasinmis = reducer(sonra, { type: "task/coachEdit", id: "dun", edit: { date, subject, type, title, topic, description, targetQuestions, targetMinutes } });
  assert.deepEqual(atanan(tasinmis, ata(tasinmis, CURRENT_WEEK)), ["dun"]);
});

test("seçim bekleyen, plandan kaldırılmış ve başka öğrencinin taslağı atanmaz", () => {
  const durum = ile(...SONRAKI, taslak("secim", GELECEK, { review: ["Ders okunamadı"] }), taslak("kalkmis", GELECEK, { removedAt: "2026-12-08T09:00:00.000Z" }), taslak("baskasi", GELECEK, { studentId: BASKASI }));
  assert.deepEqual(atanan(durum, ata(durum, GELECEK)), ["son-1", "son-2", "son-3"]);
});

test("atanacak taslak yoksa hiçbir şey değişmez, denetim kaydı da yazılmaz", () => {
  for (const durum of [ile(...BU), ile(taslak("secim", GELECEK, { review: ["Gün okunamadı"] })), initialState]) assert.equal(ata(durum, GELECEK), durum);
  const gecmis = ile(taslak("dun", CURRENT_WEEK));
  assert.equal(ata(gecmis, CURRENT_WEEK), gecmis);
});

test("koçluk bittiyse ya da plan izni yoksa hiçbiri atanmaz", () => {
  const durum = ile(...SONRAKI);
  assert.notEqual(ata(durum, GELECEK), durum, "karşı örnek: izin varken atanır");
  for (const yama of [{ status: "ended" }, { status: "pending_guardian" }, { scopes: { "plans.manage": "off" } }]) {
    const kapali = iliskiyiDegistir(durum, "rel-elif-burak", yama);
    assert.equal(ata(kapali, GELECEK), kapali, JSON.stringify(yama));
  }
});

test("pencerenin yazdığı sayılar, atananın kendisidir", () => {
  const durum = ile(...BU, ...SONRAKI, taslak("dun", CURRENT_WEEK), taslak("dun-secim", CURRENT_WEEK, { review: ["Ders okunamadı"] }), taslak("secim", addDays(CURRENT_WEEK, 5), { review: ["Ders okunamadı"] }), taslak("kalkmis", DEMO_TODAY, { removedAt: "2026-12-08T09:00:00.000Z" }), taslak("baskasi", DEMO_TODAY, { studentId: BASKASI }));
  const kimlik = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((t) => t.id).sort()]));
  assert.deepEqual(kimlik(weekDrafts(durum.tasks, "elif", CURRENT_WEEK)), { ready: ["bu-1", "bu-2"], review: ["dun-secim", "secim"], past: ["dun"], elsewhere: ["son-1", "son-2", "son-3"] });
  for (const hafta of [CURRENT_WEEK, GELECEK]) assert.deepEqual(atanan(durum, ata(durum, hafta)), kimlik(weekDrafts(durum.tasks, "elif", hafta)).ready);
  // Gün sınırı: pazar günü pazarın taslağı atanır, pazartesi olunca artık geçmiştir.
  assert.equal(weekDrafts([BU[1]], "elif", CURRENT_WEEK, addDays(CURRENT_WEEK, 6)).ready.length, 1);
  assert.equal(weekDrafts([BU[1]], "elif", CURRENT_WEEK, GELECEK).past.length, 1);
});
