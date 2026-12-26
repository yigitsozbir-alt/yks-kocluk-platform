/**
 * Koçluk bittikten sonra öğrencinin gördükleri: kilitli görev sayıları bozmaz, "koçun" yalnızca süren koçluğun koçudur,
 * bitiş duyurusu kapatılabilir. Kilidin kendisi kocluk-bitisi.test.mjs'dedir.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ayni, iliskiyiDegistir, src, yeniKocluk } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { CURRENT_WEEK, countedTasks, doneCount, plannedMinutes, studentTasks, studyMinutes, tasksInWeek, weekProgress } = await src("state/selectors.ts");
const { activeCoaching } = await src("state/access.ts");
const { endReasonLabel, endedByText } = await src("state/relationship-end.ts");
const { addDays, DEMO_TODAY } = await src("lib/dates.ts");

const ILISKI = "rel-elif-burak";
const kocBitir = (durum) => reducer(durum, { type: "relationship/coachEnd", relationshipId: ILISKI, reason: "tamamlandi" });
const ogrenciBitir = (durum) => reducer(durum, { type: "relationship/end", relationshipId: ILISKI });
const degistir = (durum) =>
  reducer(durum, { type: "coachChange/auto", relationshipId: ILISKI, toCoachId: "volkan", toCoachName: "Örnek Koç", studentFirstName: "Elif", minor: false, reason: "diger", note: "Bir neden" });
const gorev = (id, date, yama = {}) => ({ id, studentId: "elif", date, subject: "mat", type: "soru", topic: "Türev", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "coach", relationshipId: ILISKI, ...yama });
const kimlikler = (liste) => liste.map((t) => t.id);

/* ---------------- Sayılara giren görevler ---------------- */

const DUN = addDays(DEMO_TODAY, -1);
const LISTE = [
  gorev("dün/boş", DUN),
  gorev("bugün/boş", DEMO_TODAY),
  gorev("yarın/boş", addDays(DEMO_TODAY, 1)),
  gorev("gelecek/boş", addDays(CURRENT_WEEK, 9)),
  gorev("bugün/tamam", DEMO_TODAY, { status: "tamamlandi", actualMinutes: 40 }),
  gorev("yarın/kısmen", addDays(DEMO_TODAY, 1), { status: "kismen", actualMinutes: 15 }),
  gorev("bugün/atlandı", DEMO_TODAY, { status: "atlandi" }),
  // Girdiği duran ama hâlâ bekleyen görevler (işareti kaldırılmış ya da yalnızca not yazılmış): kilitlenince artık yapılamaz.
  gorev("bugün/not", DEMO_TODAY, { note: "Yarın bakacağım" }),
  gorev("bugün/sonuç", DEMO_TODAY, { result: { d: 15, y: 3, b: 2 } }),
  gorev("yarın/süre", addDays(DEMO_TODAY, 1), { actualMinutes: 25 }),
  gorev("bugün/kendi", DEMO_TODAY, { source: "self", relationshipId: undefined }),
  gorev("yarın/kendi", addDays(DEMO_TODAY, 1), { source: "self", relationshipId: undefined }),
];

test("koçluk bitince yalnızca bitiş gününe ve sonrasına kalan bekleyen koç görevleri sayılardan çıkar", () => {
  assert.deepEqual(kimlikler(countedTasks(initialState, LISTE)), kimlikler(LISTE), "koçluk sürerken hepsi sayılır");
  for (const [ad, sonra] of [["koç", kocBitir(initialState)], ["öğrenci", ogrenciBitir(initialState)], ["değiştirme", degistir(initialState)]])
    assert.deepEqual(kimlikler(countedTasks(sonra, LISTE)), ["dün/boş", "bugün/tamam", "yarın/kısmen", "bugün/atlandı", "bugün/kendi", "yarın/kendi"], ad);
});

test("sınır bitiş günüdür: bir gün önceki görev sayılır, o günkü sayılmaz", () => {
  for (const [gun, beklenen] of [[DUN, ["yarın/kendi"]], [DEMO_TODAY, ["dün/boş", "yarın/kendi"]], [addDays(DEMO_TODAY, 1), ["dün/boş", "bugün/boş", "yarın/kendi"]]]) {
    const durum = iliskiyiDegistir(initialState, ILISKI, { status: "ended", endedBy: "coach", endedAt: `${gun}T09:30:00.000Z` });
    assert.deepEqual(kimlikler(countedTasks(durum, LISTE.filter((t) => t.id.endsWith("/boş") || t.id === "yarın/kendi"))), beklenen, gun);
  }
});

test("bitiş günü yazılı olmayan eski koçlukta sayılar değişmez", () => {
  const durum = iliskiyiDegistir(initialState, ILISKI, { status: "ended" });
  assert.deepEqual(kimlikler(countedTasks(durum, LISTE)), kimlikler(LISTE));
});

test("aynı koçla yeniden başlayınca yeni koçluğun görevleri sayılır, eskisinin kalanları sayılmaz", () => {
  const bitmis = kocBitir(initialState);
  const yeni = yeniKocluk(initialState).relationships.at(-1);
  const durum = { ...bitmis, relationships: [...bitmis.relationships, yeni] };
  assert.deepEqual(kimlikler(countedTasks(durum, [gorev("eski", DEMO_TODAY), gorev("yeni", DEMO_TODAY, { relationshipId: yeni.id })])), ["yeni"]);
});

/** Örnek öğrencinin haftası: görev sayısı, tamamlanan, bugüne kadarki yüzde, çalışılan ve planlanan süre. */
const ozet = (durum, hafta, gorevler = tasksInWeek(durum, "elif", hafta)) => {
  const p = weekProgress(gorevler);
  return [p.total, doneCount(gorevler), p.ratio === null ? null : Math.round(p.ratio * 100), studyMinutes(gorevler), plannedMinutes(gorevler)];
};

test("örnek öğrencide koçluk bitince görev kaybolmaz; yapılan işler ve geçen hafta aynı sayılır", () => {
  const GECEN = addDays(CURRENT_WEEK, -7);
  const sonra = kocBitir(initialState);
  assert.deepEqual(kimlikler(studentTasks(sonra, "elif")), kimlikler(studentTasks(initialState, "elif")));
  const say = (durum, hafta) => ozet(durum, hafta, countedTasks(durum, tasksInWeek(durum, "elif", hafta)));
  assert.deepEqual(say(sonra, GECEN), ozet(initialState, GECEN), "geçen hafta");
  // Bu hafta 30 görev var: 6 tamamlandı, 1 kısmen, 23 bekliyor. Bekleyenlerin 19'u koçundu, 4'ü öğrencinin kendi görevi.
  const [once, simdi] = [ozet(initialState, CURRENT_WEEK), say(sonra, CURRENT_WEEK)];
  assert.deepEqual([once.slice(0, 3), simdi.slice(0, 3)], [[30, 6, 93], [11, 6, 93]]);
  assert.equal(simdi[3], once[3], "çalışılan süre");
  assert.ok(simdi[4] < once[4], "kilitli görevin süresi plandan sayılmaz");
});

/* ---------------- "Koçun" kim? ---------------- */

test("öğrencinin koçu, süren koçluğun koçudur; bitince ya da onay beklerken yoktur", () => {
  assert.equal(activeCoaching(initialState, "elif").coachId, "burak");
  assert.equal(activeCoaching(kocBitir(initialState), "elif"), undefined);
  assert.equal(activeCoaching(degistir(initialState), "elif").coachId, "volkan");
  for (const status of ["pending_guardian", "pending_seat"]) assert.equal(activeCoaching(iliskiyiDegistir(initialState, ILISKI, { status }), "elif"), undefined, status);
  assert.equal(activeCoaching(yeniKocluk(initialState), "elif").id, "rel-elif-burak-yeni");
  assert.equal(activeCoaching(initialState, "boyle-biri-yok"), undefined);
});

/* ---------------- Duyuru ve metinler ---------------- */

test("bitiş duyurusu kapatılınca yalnızca o koçluğunki kapanır; başka hiçbir şey değişmez", () => {
  const bitmis = kocBitir(initialState);
  const kapat = (durum, relationshipId) => reducer(durum, { type: "student/dismissEndNotice", relationshipId });
  const bir = kapat(bitmis, ILISKI);
  assert.deepEqual([bitmis.dismissedEndNotices, bir.dismissedEndNotices, kapat(bir, "baska").dismissedEndNotices], [[], [ILISKI], [ILISKI, "baska"]]);
  ayni(kapat(bir, ILISKI), bir, "ikinci kapatma");
  for (const alan of Object.keys(bitmis)) if (!["dismissedEndNotices", "seq"].includes(alan)) assert.equal(bir[alan], bitmis[alan], alan);
});

test("öğrencinin okuduğu cümle koçluğu kimin bitirdiğini söyler; eski kayıtta uydurulmaz", () => {
  const cumle = (endedBy, yama) => endedByText({ endedBy, ...yama }, "Örnek Koç");
  assert.deepEqual([cumle("coach"), cumle("student"), cumle("guardian"), cumle(undefined)], ["Örnek Koç koçluğu sona erdirdi", "Koçluğu sen sona erdirdin", "Velin onay vermedi; koçluk başlamadı", undefined]);
  assert.equal(cumle("student", { neverStarted: true }), "Sen vazgeçtin; koçluk başlamadı");
  assert.equal(endReasonLabel({ endReason: "program" }), "Programım artık uygun değil");
  assert.equal(endReasonLabel({}), undefined);
});
