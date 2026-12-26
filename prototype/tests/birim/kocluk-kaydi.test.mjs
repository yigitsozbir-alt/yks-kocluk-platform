/**
 * Her koç görevi ve koç notu, onu yazan koçluğa aittir. Kimliği ekranlar değil, veri katmanı yazar.
 * Önceki bir koçluğun görevi ve notu, koçu aynı kişi olsa bile yeni koçlukta görünmez, değişmez, atanmaz.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ayni, iliskiyiDegistir, paylasim, src, yeniKocluk } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { coachNotes, coachTasks, CURRENT_WEEK, riskFlags, studentTasks } = await src("state/selectors.ts");
const { activeCoaching, coachingOf, DEMO_COACH, relationshipOf } = await src("state/access.ts");
const { FULL_ROSTER } = await src("data/roster.ts");
const { addDays, DEMO_TODAY } = await src("lib/dates.ts");

const ILISKI = "rel-elif-burak";
const YENI = "rel-elif-burak-yeni";
const GELECEK = addDays(CURRENT_WEEK, 7);
const gorev = (id, yama = {}) => ({ id, studentId: "elif", date: DEMO_TODAY, subject: "mat", type: "soru", topic: "Türev", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "coach", ...yama });
const not = (id, yama = {}) => ({ id, studentId: "elif", weekStart: CURRENT_WEEK, text: "Kısa bir not", visibility: "shared", ...yama });
const ile = (durum, ...gorevler) => ({ ...durum, tasks: [...durum.tasks, ...gorevler] });
const bul = (durum, id) => durum.tasks.find((t) => t.id === id);
const duzenle = ({ date, subject, type, title, topic, description, targetQuestions, targetMinutes }, yama = {}) => ({ date, subject, type, title, topic, description, targetQuestions, targetMinutes, ...yama });

/** Koçun yeni görev ekleyebildiği bütün yollar. */
const EKLEME = {
  "tek görev": (durum, t) => reducer(durum, { type: "task/upsert", task: t }),
  "toplu ekleme": (durum, t) => reducer(durum, { type: "task/addMany", tasks: [t] }),
  dosya: (durum, t) => reducer(durum, { type: "task/import", studentId: t.studentId, removeIds: [], tasks: [t], kind: "xlsx", assigned: 1 }),
};
const notEkle = (durum, n) => reducer(durum, { type: "note/add", note: n });

/** Elif'in koçluğu bitti; aynı koçla bugün yeni bir koçluk başladı. */
const YENIDEN = yeniKocluk(initialState);

test("koçun her yoldan eklediği görev ve not, süren koçluğun kimliğini alır", () => {
  for (const [ad, ekle] of Object.entries(EKLEME)) {
    assert.equal(bul(ekle(initialState, gorev("yeni")), "yeni")?.relationshipId, ILISKI, ad);
    assert.equal(bul(ekle(YENIDEN, gorev("yeni")), "yeni")?.relationshipId, YENI, `${ad}: yeni koçluk`);
  }
  assert.equal(notEkle(initialState, not("yeni")).notes[0].relationshipId, ILISKI);
  assert.equal(notEkle(YENIDEN, not("yeni")).notes[0].relationshipId, YENI);
});

test("örnek verideki her koç görevinin ve notunun koçluğu yazılıdır; öğrencinin kendi görevinde yoktur", () => {
  const buyuk = reducer(initialState, { type: "coach/scale", scale: "large" });
  const iliski = new Map(buyuk.relationships.map((r) => [r.id, r]));
  const say = { coach: 0, self: 0 };
  for (const t of buyuk.tasks) {
    say[t.source]++;
    if (t.source === "self") assert.equal(t.relationshipId, undefined, t.id);
    else assert.equal(iliski.get(t.relationshipId)?.studentId, t.studentId, t.id);
  }
  assert.ok(say.coach > 500 && say.self > 50, JSON.stringify(say));
  for (const n of buyuk.notes) assert.equal(n.relationshipId, ILISKI, n.id);
});

test("öğrencinin eklediği göreve koçluk kimliği yazılmaz", () => {
  const kendi = gorev("kendi", { source: "self" });
  assert.equal(bul(reducer(initialState, { type: "task/upsert", task: kendi }), "kendi"), kendi);
  assert.equal(bul(reducer(initialState, { type: "task/addMany", tasks: [kendi] }), "kendi"), kendi);
});

test("başka bir koçluğun kimliğini taşıyan kayıt eklenemez; toplu işlemin hiçbiri uygulanmaz", () => {
  for (const [ad, ekle] of Object.entries(EKLEME)) {
    ayni(ekle(initialState, gorev("yabanci", { relationshipId: "rel-elif-mine" })), initialState, ad);
    ayni(ekle(YENIDEN, gorev("eski", { relationshipId: ILISKI })), YENIDEN, `${ad}: önceki koçluk`);
  }
  ayni(notEkle(YENIDEN, not("eski", { relationshipId: ILISKI })), YENIDEN);
  const karisik = [gorev("a"), gorev("b", { relationshipId: ILISKI })];
  ayni(reducer(YENIDEN, { type: "task/addMany", tasks: karisik }), YENIDEN);
  ayni(reducer(YENIDEN, { type: "task/import", studentId: "elif", removeIds: [], tasks: karisik, kind: "csv", assigned: 2 }), YENIDEN);
});

/** Bir koç görevini değiştiren bütün yollar. */
const DEGISTIRME = {
  düzenleme: (t) => ({ type: "task/coachEdit", id: t.id, edit: duzenle(t, { topic: "Değişti" }) }),
  silme: (t) => ({ type: "task/coachDelete", id: t.id }),
  kaldırma: (t) => ({ type: "task/coachRemove", id: t.id, at: "2026-12-08T11:30:00.000Z" }),
};

test("önceki koçluğun görevi düzenlenmez, silinmez, kaldırılmaz, geri alınmaz ve dosyayla değiştirilmez", () => {
  // Biri kimlikli, biri kimliksiz eski kayıt; ikisi de eski koçluğun dönemindendir.
  const eskiler = [gorev("kimlikli", { relationshipId: ILISKI }), gorev("kimliksiz", { date: addDays(DEMO_TODAY, -1) })];
  const kalkmis = gorev("kalkmis", { relationshipId: ILISKI, status: "atlandi", removedAt: "2026-12-08T09:00:00.000Z" });
  const once = ile(YENIDEN, ...eskiler, kalkmis);
  for (const t of eskiler) for (const [ad, islem] of Object.entries(DEGISTIRME)) ayni(reducer(once, islem(t)), once, `${t.id}: ${ad}`);
  ayni(reducer(once, { type: "task/coachRestore", id: "kalkmis" }), once);
  const dosya = reducer(once, { type: "task/import", studentId: "elif", removeIds: ["kimlikli", "kimliksiz"], tasks: [gorev("dosyadan")], kind: "xlsx", assigned: 1 });
  for (const t of eskiler) assert.equal(bul(dosya, t.id), t, t.id);
  assert.equal(dosya.tasks.length, once.tasks.length + 1);
  // Karşı örnek: bu koçluğun görevinde hepsi çalışır.
  const benim = ile(YENIDEN, gorev("benim", { relationshipId: YENI }), gorev("benim-kalkmis", { relationshipId: YENI, removedAt: "2026-12-08T09:00:00.000Z" }));
  for (const [ad, islem] of Object.entries(DEGISTIRME)) assert.notEqual(reducer(benim, islem(bul(benim, "benim"))), benim, ad);
  assert.equal(bul(reducer(benim, { type: "task/coachRestore", id: "benim-kalkmis" }), "benim-kalkmis").removedAt, undefined);
  assert.equal(bul(reducer(benim, { type: "task/import", studentId: "elif", removeIds: ["benim"], tasks: [gorev("dosyadan")], kind: "xlsx", assigned: 1 }), "benim"), undefined);
});

test("önceki koçluktan kalan taslak yeni koçlukta atanmaz ve silinmez", () => {
  const kalan = gorev("kalan", { date: GELECEK, draft: true, relationshipId: ILISKI });
  const once = ile(YENIDEN, kalan, gorev("yeni-taslak", { date: GELECEK, draft: true, relationshipId: YENI }));
  const sonra = reducer(once, { type: "task/assignDrafts", studentId: "elif", week: GELECEK });
  assert.equal(bul(sonra, "kalan"), kalan);
  assert.equal(bul(sonra, "yeni-taslak").draft, false, "karşı örnek");
  const yalniz = ile(YENIDEN, kalan);
  ayni(reducer(yalniz, { type: "task/assignDrafts", studentId: "elif", week: GELECEK }), yalniz);
});

test("önceki koçluğun notu düzeltilmez ve öğrenciyle paylaşılmaz", () => {
  for (const n of YENIDEN.notes) ayni(reducer(YENIDEN, { type: "note/edit", id: n.id, text: "Değişti", visibility: "shared" }), YENIDEN, n.id);
  // Kimliği yazılı olmayan eski not, yazıldığı günün koçluğuna sayılır.
  const kimliksiz = { ...YENIDEN, notes: YENIDEN.notes.map((n) => ({ ...n, relationshipId: undefined })) };
  ayni(reducer(kimliksiz, { type: "note/edit", id: "n4", text: "Değişti", visibility: "shared" }), kimliksiz);
  assert.notEqual(reducer(initialState, { type: "note/edit", id: "n4", text: "Değişti", visibility: "shared" }), initialState, "karşı örnek");
});

test("koç yalnızca bu koçluğun görevlerini ve öğrencinin bu dönemde eklediklerini görür", () => {
  const eskiGorevler = initialState.tasks.filter((t) => t.studentId === "elif" && t.source === "coach");
  assert.ok(eskiGorevler.length >= 25);
  const durum = ile(YENIDEN, gorev("yeni", { relationshipId: YENI }), gorev("oncesi", { source: "self", date: addDays(DEMO_TODAY, -1) }), gorev("ilk-gun", { source: "self", date: DEMO_TODAY }));
  const gorulen = new Set(coachTasks(durum, DEMO_COACH, "elif").map((t) => t.id));
  for (const t of eskiGorevler) assert.ok(!gorulen.has(t.id), t.id);
  assert.deepEqual(["yeni", "oncesi", "ilk-gun"].map((id) => gorulen.has(id)), [true, false, true], "koçluğun ilk günü dahildir, öncesi değildir");
  // Eski koçluğun görevleri tümüyle değişse de koçun gördüğü değişmez.
  const degisik = { ...durum, tasks: durum.tasks.map((t) => (t.relationshipId === ILISKI ? { ...t, status: "tamamlandi", topic: "Gizli", note: "gizli" } : t)) };
  assert.deepEqual(coachTasks(degisik, DEMO_COACH, "elif"), coachTasks(durum, DEMO_COACH, "elif"));
  const kisi = FULL_ROSTER.find((s) => s.id === "elif");
  assert.deepEqual(riskFlags(degisik, DEMO_COACH, kisi), riskFlags(durum, DEMO_COACH, kisi));
});

test("koçun gördüğü görevler istenen izne bağlıdır; koçluk sürmüyorsa boştur", () => {
  const izin = (yama) => iliskiyiDegistir(initialState, ILISKI, yama);
  const say = (durum, izinAdi) => coachTasks(durum, DEMO_COACH, "elif", izinAdi).length;
  assert.ok(say(initialState) > 0 && say(initialState, "progress.read") > 0, "karşı örnek");
  assert.equal(say(izin({ scopes: { "plans.manage": "off" } })), 0);
  assert.ok(say(izin({ scopes: { "plans.manage": "off" } }), "progress.read") > 0);
  assert.equal(say(izin({ scopes: { "progress.read": "off" } }), "progress.read"), 0);
  for (const status of ["ended", "pending_guardian", "pending_seat"]) for (const i of ["plans.manage", "progress.read"]) assert.equal(say(izin({ status, scopes: paylasim("on") }), i), 0, `${status} ${i}`);
});

test("bugünkü koçluklarda koç, öğrencinin bütün görevlerini görmeyi sürdürür", () => {
  const buyuk = reducer(initialState, { type: "coach/scale", scale: "large" });
  let sayi = 0;
  for (const r of buyuk.relationships.filter((x) => x.coachId === "burak" && x.status === "active")) {
    assert.deepEqual(coachTasks(buyuk, DEMO_COACH, r.studentId, "progress.read"), studentTasks(buyuk, r.studentId, { includeDrafts: true }), r.studentId);
    sayi++;
  }
  assert.ok(sayi > 50, `${sayi} öğrenci`);
});

test("koçun not listesinde yalnızca bu koçluğun notları vardır, yeniden eskiye", () => {
  assert.deepEqual(coachNotes(initialState, DEMO_COACH, "elif").map((n) => n.id), ["n4", "n1", "n2", "n3"]);
  assert.deepEqual(coachNotes(YENIDEN, DEMO_COACH, "elif"), []);
  const sonra = notEkle(YENIDEN, not("yeni"));
  assert.deepEqual(coachNotes(sonra, DEMO_COACH, "elif").map((n) => n.id), ["yeni"]);
  assert.deepEqual(coachNotes(iliskiyiDegistir(initialState, ILISKI, { status: "ended" }), DEMO_COACH, "elif"), []);
});

test("kimliği yazılı olmayan kayıt, kendi gününe kadar en son başlamış koçluğa sayılır", () => {
  const iliski = (id, since, status = "active", yama = {}) => ({ id, studentId: "elif", coachId: id, status, since, scopes: paylasim("on"), ...yama });
  const durum = {
    relationships: [
      iliski("ilk", "2026-06-15", "ended"),
      iliski("orta", "2026-09-02", "ended"),
      iliski("reddedilen", "2026-10-01", "ended", { endedBy: "guardian", neverStarted: true }),
      iliski("vazgecilen", "2026-10-03", "ended", { endedBy: "student", neverStarted: true }),
      iliski("onay", "2026-10-05", "pending_guardian"),
      iliski("koltuk", "2026-10-06", "pending_seat"),
      iliski("son", "2026-11-01"),
      { ...iliski("baska", "2026-11-20"), studentId: "mert" },
    ],
  };
  const kimin = (date, yama = {}) => coachingOf(durum, { studentId: "elif", date, ...yama })?.id;
  assert.deepEqual(["2026-06-14", "2026-06-15", "2026-09-01", "2026-09-02", "2026-10-31", "2026-11-01", "2026-12-20"].map((g) => kimin(g)), [undefined, "ilk", "ilk", "orta", "orta", "son", "son"]);
  // Yazılı kimlik tarihten önce gelir: biten koçluğun koçu gelecek haftaya da görev atamış olabilir.
  assert.equal(kimin("2026-12-20", { relationshipId: "orta" }), "orta");
  assert.equal(kimin("2026-12-20", { relationshipId: "yok" }), undefined);
  // Not, haftasına değil yazıldığı güne göre sayılır (gün Türkiye saatiyledir).
  const notun = (createdAt) => coachingOf(durum, { studentId: "elif", weekStart: "2026-01-05", createdAt })?.id;
  assert.deepEqual([notun("2026-10-31T20:59:00.000Z"), notun("2026-10-31T21:00:00.000Z")], ["orta", "son"]);
});

test("aynı gün başlayan iki koçluktan sonra yazılanı geçerlidir", () => {
  const iliski = (id, coachId, status = "active") => ({ id, studentId: "elif", coachId, status, since: DEMO_TODAY, scopes: paylasim("on") });
  const iki = { relationships: [iliski("ilk", "a"), iliski("ikinci", "b")] };
  assert.equal(activeCoaching(iki, "elif").id, "ikinci");
  assert.equal(coachingOf(iki, { studentId: "elif", date: DEMO_TODAY }).id, "ikinci");
  // Aynı koçla aynı gün yeniden başlandı: koçun ilişkisi yenisidir.
  const ayniKoc = { relationships: [iliski("ilk", "a"), iliski("ikinci", "a")] };
  assert.equal(relationshipOf(ayniKoc, "elif", "a").id, "ikinci");
  assert.equal(relationshipOf({ relationships: [iliski("ilk", "a", "ended"), iliski("ikinci", "a")] }, "elif", "a").id, "ikinci");
});
