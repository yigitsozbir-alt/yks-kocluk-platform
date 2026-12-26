/**
 * Koç geçmiş haftaları görür ama değiştiremez: oraya görev ekleyemez, oradakini düzenleyemez, silemez, plandan
 * kaldıramaz, geri alamaz ve dosyayla değiştiremez. İçinde bulunulan haftanın geçmiş günleri bu kurala girmez.
 * Koçun sayıları (yüzde, işaretler, haftalık eğilim) yalnızca görebildiği görevlerden ve haftalardan gelir.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ayni, iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { CURRENT_WEEK, completionRatio, countedTasks, doneCount, pastWeeks, riskFlags, studyMinutes, tasksInWeek, weekProgress } = await src("state/selectors.ts");
const { addDays, DEMO_TODAY } = await src("lib/dates.ts");
const { DEMO_COACH } = await src("state/access.ts");
const { buildRow } = await src("state/coach-rows.ts");
const { ELIF_TASKS, ELIF_WEEK_HISTORY } = await src("data/elif.ts");
const { FULL_ROSTER } = await src("data/roster.ts");
const { taskRecord } = await src("data/task-labels.ts");
const guard = await src("state/task-guard.ts");

const ILISKI = "rel-elif-burak";
const gun = (n) => addDays(CURRENT_WEEK, n);
const GECMIS = { "geçen pazar": gun(-1), "geçen pazartesi": gun(-7), "dört hafta önce": gun(-28) };
const ACIK = { "bu haftanın pazartesisi (geçmiş gün)": gun(0), bugün: DEMO_TODAY, "gelecek pazar": gun(13) };
const gorev = (id, date, yama = {}) => ({ id, studentId: "elif", date, subject: "mat", type: "soru", topic: "Türev", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "coach", relationshipId: ILISKI, ...yama });
const ile = (...gorevler) => ({ ...initialState, tasks: [...initialState.tasks, ...gorevler] });
const bul = (durum, id) => durum.tasks.find((t) => t.id === id);
const duzelt = ({ date, subject, type, title, topic, description, targetQuestions, targetMinutes }, yama) => ({ date, subject, type, title, topic, description, targetQuestions, targetMinutes, ...yama });
const elif = FULL_ROSTER.find((s) => s.id === "elif");

/** Koçun bir güne görev koyabildiği bütün yollar. */
const EKLEME = {
  "tek görev": (d, t) => reducer(d, { type: "task/upsert", task: t }),
  "tek taslak": (d, t) => reducer(d, { type: "task/upsert", task: { ...t, draft: true } }),
  toplu: (d, t) => reducer(d, { type: "task/addMany", tasks: [t] }),
  dosya: (d, t) => reducer(d, { type: "task/import", studentId: "elif", removeIds: [], tasks: [t], kind: "xlsx", assigned: 1 }),
};

test("koç geçmiş haftaya hiçbir yoldan görev koyamaz; bu haftaya ve gelecek haftaya koyar", () => {
  for (const [ad, ekle] of Object.entries(EKLEME)) {
    for (const [g, date] of Object.entries(GECMIS)) ayni(ekle(initialState, gorev("yeni", date)), initialState, `${ad} / ${g}`);
    for (const [g, date] of Object.entries(ACIK)) assert.equal(bul(ekle(initialState, gorev("yeni", date)), "yeni")?.date, date, `${ad} / ${g}`);
  }
});

test("içinde geçmiş haftaya düşen tek görev olan toplu işlem ve dosya bütünüyle reddedilir", () => {
  const karisik = [gorev("a", DEMO_TODAY), gorev("b", gun(-1))];
  ayni(reducer(initialState, { type: "task/addMany", tasks: karisik }), initialState);
  ayni(reducer(initialState, { type: "task/import", studentId: "elif", removeIds: [], tasks: karisik, kind: "csv", assigned: 2 }), initialState);
});

const KAYITLI = { status: "kismen", result: { d: 12, y: 3, b: 5 }, actualMinutes: 35, note: "Vakit kalmadı." };
/** Koçun var olan görev üzerindeki bütün işlemleri ve her biri için uygun görev. */
const ISLEM = {
  düzenleme: { gorev: {}, islem: (t) => ({ type: "task/coachEdit", id: t.id, edit: duzelt(t, { topic: "Limit" }) }) },
  "aynı hafta içinde taşıma": { gorev: {}, islem: (t) => ({ type: "task/coachEdit", id: t.id, edit: duzelt(t, { date: addDays(t.date, new Date(`${t.date}T12:00:00Z`).getUTCDay() === 0 ? -1 : 1) }) }) },
  "bugüne taşıma": { gorev: { topic: "Taşınacak" }, islem: (t) => ({ type: "task/coachEdit", id: t.id, edit: duzelt(t, { date: addDays(DEMO_TODAY, 1), topic: "Taşındı" }) }) },
  silme: { gorev: {}, islem: (t) => ({ type: "task/coachDelete", id: t.id }) },
  "taslağı silme": { gorev: { draft: true }, islem: (t) => ({ type: "task/coachDelete", id: t.id }) },
  "plandan kaldırma": { gorev: KAYITLI, islem: (t) => ({ type: "task/coachRemove", id: t.id, at: "2026-12-08T11:00:00.000Z" }) },
  "plana geri alma": { gorev: { ...KAYITLI, removedAt: "2026-12-08T09:00:00.000Z" }, islem: (t) => ({ type: "task/coachRestore", id: t.id }) },
  "dosyayla değiştirme": { gorev: {}, islem: (t) => ({ type: "task/import", studentId: "elif", removeIds: [t.id], tasks: [gorev("dosyadan", DEMO_TODAY)], kind: "xlsx", assigned: 1 }) },
};

test("geçmiş haftadaki görev koçun hiçbir işlemiyle değişmez; bu hafta ve gelecek hafta aynı işlemler uygulanır", () => {
  for (const [ad, { gorev: yama, islem }] of Object.entries(ISLEM)) {
    for (const [g, date] of Object.entries(GECMIS)) {
      const t = gorev("g", date, yama);
      const sonra = reducer(ile(t), islem(t));
      assert.equal(bul(sonra, "g"), t, `${ad} / ${g}`);
    }
    for (const [g, date] of Object.entries(ACIK)) {
      const t = gorev("g", date, yama);
      assert.notDeepEqual(bul(reducer(ile(t), islem(t)), "g"), t, `${ad} / ${g}`);
    }
  }
});

test("koç bu haftanın ya da gelecek haftanın görevini geçmiş haftaya taşıyamaz", () => {
  for (const kaynak of [gun(0), DEMO_TODAY, gun(8)])
    for (const [g, date] of Object.entries(GECMIS)) {
      const once = ile(gorev("g", kaynak));
      ayni(reducer(once, { type: "task/coachEdit", id: "g", edit: duzelt(bul(once, "g"), { date }) }), once, `${kaynak} → ${g}`);
    }
});

test("hafta pazartesiden pazara kadardır: pazar günü o hafta açıktır, pazartesi olunca koç için kapanır", () => {
  const { coachCanPlan, coachCanEdit } = guard;
  for (let i = 0; i < 7; i++) {
    for (const bugun of [gun(0), DEMO_TODAY, gun(6)]) assert.equal(coachCanPlan(gun(i), bugun), true, `${gun(i)} / ${bugun}`);
    assert.equal(coachCanPlan(gun(i), gun(7)), false, `${gun(i)} yeni haftada`);
    assert.deepEqual([coachCanEdit(gorev("g", gun(i)), gun(6)), coachCanEdit(gorev("g", gun(i)), gun(7))], [true, false], gun(i));
  }
  assert.equal(coachCanPlan(gun(-1), gun(0)), false);
  assert.equal(coachCanPlan(gun(40), DEMO_TODAY), true, "ileri tarih açıktır");
});

test("ekran nedeni kaydetmeden önce bilir: geçmiş görevde genel, geçmiş tarihte gün alanında", () => {
  const { coachEditConflicts, LOCK_TEXT } = guard;
  const eski = gorev("g", gun(-1), KAYITLI);
  assert.deepEqual(coachEditConflicts(eski, duzelt(eski, {})), [{ field: "task", message: LOCK_TEXT.pastWeek }]);
  const yeni = gorev("g", DEMO_TODAY);
  assert.deepEqual(coachEditConflicts(yeni, duzelt(yeni, { date: gun(-1) })), [{ field: "date", message: LOCK_TEXT.pastTarget }]);
  assert.deepEqual(coachEditConflicts(yeni, duzelt(yeni, { date: gun(0) })), []);
  assert.deepEqual([...guard.importRemovableIds([gorev("eski", gun(-1)), gorev("yeni", gun(0))], "elif", ["eski", "yeni"])], ["yeni"]);
});

/* ---------------- Örnek hafta ---------------- */

const GECEN = ELIF_TASKS.filter((t) => t.date < CURRENT_WEEK);

test("örnek öğrencinin geçen haftası, haftalık özetteki yüzde ve süreyle aynı sonucu verir", () => {
  assert.deepEqual([GECEN.length, doneCount(GECEN), GECEN.filter((t) => t.status === "kismen").length, GECEN.filter((t) => t.status === "atlandi").length], [25, 21, 1, 3]);
  assert.ok(GECEN.every((t) => t.date >= gun(-7) && !t.draft && !t.removedAt));
  const ozet = ELIF_WEEK_HISTORY.at(-1);
  assert.deepEqual({ weekStart: gun(-7), completion: completionRatio(GECEN), minutes: studyMinutes(GECEN) }, ozet);
  for (const t of GECEN.filter((x) => x.result)) assert.equal(t.result.d + t.result.y + t.result.b, t.targetQuestions, t.topic);
  assert.equal(new Set(ELIF_TASKS.map((t) => t.id)).size, ELIF_TASKS.length, "kimlikler tektir");
});

test("öğrencinin girdiği kayıt tek satırda: net, çalışma süresi ve not olduğu", () => {
  const kayit = (yama) => taskRecord(gorev("g", gun(-1), yama));
  assert.equal(kayit({ status: "kismen", result: { d: 14, y: 6, b: 10 }, actualMinutes: 60, note: "Süre yetmedi." }), "Net 12,50; 1 sa çalıştı; not var");
  assert.equal(kayit({ status: "tamamlandi", actualMinutes: 85 }), "1 sa 25 dk çalıştı");
  assert.equal(kayit({ status: "atlandi", note: "Hastaydım." }), "Not var");
  assert.equal(kayit({}), "");
});

test("geçen haftanın eklenmesi bu haftanın görevlerini, yüzdesini ve koçun uyarılarını değiştirmez", () => {
  const eskisiz = { ...initialState, tasks: initialState.tasks.filter((t) => t.studentId !== "elif" || t.date >= CURRENT_WEEK) };
  assert.equal(tasksInWeek(initialState, "elif", CURRENT_WEEK).length, 30);
  assert.deepEqual(buildRow(initialState, elif), buildRow(eskisiz, elif));
  assert.deepEqual(riskFlags(initialState, DEMO_COACH, elif), riskFlags(eskisiz, DEMO_COACH, elif));
});

/* ---------------- Koçun sayıları ---------------- */

test("başka bir koçluğun görevleri koçun yüzdesini ve uyarılarını değiştirmez", () => {
  const once = buildRow(initialState, elif);
  const yabanci = Array.from({ length: 20 }, (_, i) => gorev(`y${i}`, i % 2 ? CURRENT_WEEK : DEMO_TODAY, { relationshipId: "rel-elif-mine", status: "atlandi" }));
  assert.deepEqual(buildRow(ile(...yabanci), elif), once);
  const benim = yabanci.map((t) => ({ ...t, relationshipId: ILISKI }));
  const sonra = buildRow(ile(...benim), elif);
  assert.ok(sonra.completion < once.completion && sonra.flags.length > once.flags.length, "karşı örnek");
});

test("koç ekranları görevleri ve notları yalnızca koçun görebildikleri arasından okur", () => {
  const KAYNAK = fileURLToPath(new URL("../../src/", import.meta.url));
  // Deponun bütün görevleri ya da notları: doğrudan alan, depoyu bütünüyle alan seçici, öğrencinin not seçicisi.
  const HEPSI = /\bstate\s*\.\s*(?:tasks|notes)\b|\b(?:studentTasks|removedTasks|tasksOnDay|tasksInWeek|weekCompletionSoFar)\(\s*state\b|\bsharedNotes\(|\{[^}]*\b(?:tasks|notes)\b[^}]*\}\s*=\s*(?:state|useStore\(\)\.state)\b/g;
  const okunan = (kod) => kod.match(HEPSI) ?? [];
  for (const kotu of ["const t = state.tasks.filter(f);", "state.notes[0]", "tasksInWeek(state, id, w)", "removedTasks( state, id, w)", "sharedNotes(state, id)", "const { tasks } = state;"]) assert.equal(okunan(kotu).length, 1, kotu);
  const dosyalar = [...fs.readdirSync(join(KAYNAK, "components/coach")).map((f) => `components/coach/${f}`), "state/coach-rows.ts"];
  assert.ok(["student-detail", "coach-home", "program-file"].every((ad) => dosyalar.includes(`components/coach/${ad}.tsx`)), dosyalar.join(", "));
  assert.deepEqual(dosyalar.flatMap((f) => okunan(fs.readFileSync(join(KAYNAK, f), "utf8")).map((k) => `${f}: ${k}`)), []);
});

test("haftalık eğilimde yalnızca koçluğun sürdüğü haftalar vardır", () => {
  const haftalar = ELIF_WEEK_HISTORY.map((w) => w.completion);
  const kur = (since) => buildRow(iliskiyiDegistir(initialState, ILISKI, { since }), elif).history;
  assert.deepEqual(kur("2026-09-02"), haftalar);
  assert.deepEqual(kur("2026-11-16"), haftalar.slice(3), "pazartesi başladı");
  assert.deepEqual(kur("2026-11-22"), haftalar.slice(3), "pazar başladı: o hafta da görünür");
  assert.deepEqual(kur("2026-11-23"), haftalar.slice(4));
  assert.deepEqual(kur(DEMO_TODAY), []);
});

test("geçen haftanın görevi sonradan işaretlenince yüzdesi planda, haftalık özette ve koçun grafiğinde birlikte değişir", () => {
  const planda = (durum) => weekProgress(countedTasks(durum, tasksInWeek(durum, "elif", gun(-7)))).ratio;
  const ozetler = (durum) => [pastWeeks(durum, "elif", ELIF_WEEK_HISTORY).at(-1).completion, buildRow(durum, elif).history.at(-1)];
  assert.deepEqual([planda(initialState), ...ozetler(initialState)], [0.86, 0.86, 0.86]);
  const atlanan = GECEN.find((t) => t.status === "atlandi" && t.source === "coach");
  const sonra = reducer(initialState, { type: "task/patch", id: atlanan.id, patch: { status: "tamamlandi" } });
  assert.deepEqual([planda(sonra), ...ozetler(sonra)], [0.9, 0.9, 0.9]);
  // Öteki haftaların görevi yoktur; özetleri olduğu gibi kalır.
  assert.deepEqual(pastWeeks(sonra, "elif", ELIF_WEEK_HISTORY).slice(0, -1), ELIF_WEEK_HISTORY.slice(0, -1));
});

test("geçen hafta biten koçluğun bekleyen görevleri o haftanın yüzdesine girmez", () => {
  const cuma = Array.from({ length: 10 }, (_, i) => gorev(`y${i}`, gun(-3)));
  const yuzde = (durum) => pastWeeks(durum, "elif", ELIF_WEEK_HISTORY).at(-1).completion;
  const bitti = (date) => iliskiyiDegistir(ile(...cuma), ILISKI, { status: "ended", endedAt: `${date}T10:00:00+03:00`, endedBy: "coach" });
  assert.equal(yuzde(bitti(gun(-4))), 0.86, "perşembe bitti");
  assert.equal(yuzde(bitti(gun(-3))), 0.86, "aynı gün bitti");
  assert.ok(yuzde(bitti(gun(-2))) < 0.7, "karşı örnek: ertesi gün bitti");
  assert.ok(yuzde(ile(...cuma)) < 0.7, "karşı örnek: koçluk sürüyor");
});

test("koçun haftalık grafiğine başka bir koçluğun görevi girmez", () => {
  const yabanci = Array.from({ length: 10 }, (_, i) => gorev(`y${i}`, gun(-3), { relationshipId: "rel-elif-mine", status: "atlandi" }));
  assert.equal(buildRow(ile(...yabanci), elif).history.at(-1), 0.86);
  assert.ok(buildRow(ile(...yabanci.map((t) => ({ ...t, relationshipId: ILISKI }))), elif).history.at(-1) < 0.7, "karşı örnek");
});
