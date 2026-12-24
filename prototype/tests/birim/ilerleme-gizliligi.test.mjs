/**
 * Öğrencinin kapattığı bilgi koç ekranlarına ulaşmaz.
 *
 * Yöntem: kapalı bilgiyi değiştir, koçun gördüğü sonuç hiç değişmesin. Böylece yalnızca bilinen alanlar değil,
 * sonradan eklenecek alanlar da denetlenir. Her denetimin yanında aynı değişikliğin izin açıkken göründüğünü
 * gösteren bir karşı örnek vardır; o olmasaydı test boş bir listeyle de geçerdi.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, paylasim, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { buildRow, coachRows } = await src("state/coach-rows.ts");
const { riskFlags, visibleExams } = await src("state/selectors.ts");
const { weekExportTasks } = await src("state/week-export.ts");
const { can, DEMO_COACH, DEMO_STUDENT } = await src("state/access.ts");
const { FULL_ROSTER } = await src("data/roster.ts");
const { STATUS_LABEL } = await src("data/task-labels.ts");
const { addDays, DEMO_TODAY } = await src("lib/dates.ts");

const buyuk = reducer(initialState, { type: "coach/scale", scale: "large" });
const burak = (durum) => durum.relationships.filter((r) => r.coachId === "burak" && r.status === "active");
const kisi = (id) => FULL_ROSTER.find((s) => s.id === id);
const iliskiId = (durum, id) => burak(durum).find((r) => r.studentId === id).id;
const ayar = (durum, id, anahtar, deger) => iliskiyiDegistir(durum, iliskiId(durum, id), { scopes: { ...burak(durum).find((r) => r.studentId === id).scopes, [anahtar]: deger } });

/** Öğrencinin ilerlemesini baştan sona değiştirir: durum, sonuç, süre ve not. Görevlerin kendisi (gün, ders, konu) aynı kalır. */
function ilerlemeyiDegistir(durum, id) {
  const sira = { bekliyor: "tamamlandi", tamamlandi: "atlandi", kismen: "atlandi", atlandi: "tamamlandi" };
  return {
    ...durum,
    tasks: durum.tasks.map((t) => (t.studentId === id && !t.draft ? { ...t, status: sira[t.status], actualMinutes: 77, note: "değişti", result: { d: 3, y: 2, b: 1 } } : t)),
  };
}
const etkinligiDegistir = (s) => ({ ...s, lastActivity: "2026-11-01T09:00:00.000Z", weekHistory: s.weekHistory.map((w) => ({ ...w, completion: 0.01, minutes: 1 })) });

test("ilerleme kapalıyken dikkat işaretleri ilerlemeden türemez", () => {
  const acikTurler = new Set();
  for (const r of burak(buyuk)) {
    const s = kisi(r.studentId);
    for (const f of riskFlags(buyuk, DEMO_COACH, s)) acikTurler.add(f.kind);
    const kapali = ayar(buyuk, r.studentId, "progress.read", "off");
    const turler = riskFlags(kapali, DEMO_COACH, s).map((f) => f.kind);
    assert.deepEqual(turler.filter((k) => k !== "netDrop"), [], `${r.studentId}: ${turler}`);
  }
  assert.deepEqual([...acikTurler].sort(), ["idle", "lowCompletion", "netDrop", "skipStreak"], "karşı örnek: izinler açıkken dört işaret türü de görülmeli");
});

test("denemeler kapalıyken net düşüşü işareti üretilmez", () => {
  for (const r of burak(buyuk)) {
    const kapali = ayar(buyuk, r.studentId, "exams.read", "off");
    assert.ok(!riskFlags(kapali, DEMO_COACH, kisi(r.studentId)).some((f) => f.kind === "netDrop"), r.studentId);
  }
});

test("ilerleme kapalıyken koçun satırı ilerlemeye göre değişmez", () => {
  let degisen = 0;
  for (const r of burak(buyuk)) {
    const id = r.studentId;
    const s = kisi(id);
    const kapali = ayar(buyuk, id, "progress.read", "off");
    assert.deepEqual(buildRow(ilerlemeyiDegistir(kapali, id), etkinligiDegistir(s)), buildRow(kapali, s), id);
    const acik = ayar(buyuk, id, "progress.read", "on");
    try {
      assert.deepEqual(buildRow(ilerlemeyiDegistir(acik, id), etkinligiDegistir(s)), buildRow(acik, s));
    } catch {
      degisen++;
    }
  }
  assert.equal(degisen, burak(buyuk).length, "karşı örnek: izin açıkken aynı değişiklik satırda görünmeli");
});

test("denemeler kapalıyken koçun satırı deneme sonuçlarına göre değişmez", () => {
  const denemeyiDegistir = (durum, id) => ({ ...durum, exams: durum.exams.filter((e) => e.studentId !== id) });
  let degisen = 0;
  for (const r of burak(buyuk)) {
    const id = r.studentId;
    const kapali = ayar(buyuk, id, "exams.read", "off");
    assert.deepEqual(buildRow(denemeyiDegistir(kapali, id), kisi(id)), buildRow(kapali, kisi(id)), id);
    const acik = ayar(buyuk, id, "exams.read", "on");
    if (JSON.stringify(buildRow(denemeyiDegistir(acik, id), kisi(id))) !== JSON.stringify(buildRow(acik, kisi(id)))) degisen++;
  }
  assert.ok(degisen > 50, `karşı örnek: izin açıkken deneme sonuçları satırda görünmeli (${degisen})`);
});

test("mesajlaşma kapalıyken koçun satırı mesajlara göre değişmez", () => {
  const mesajEkle = (durum, id) => ({
    ...durum,
    threads: durum.threads.map((t) => (t.studentId === id && t.coachId === "burak" ? { ...t, messages: [...t.messages, { id: "yeni", threadId: t.id, from: "student", text: "gizli", at: "2027-01-01T00:00:00.000Z" }] } : t)),
  });
  let degisen = 0;
  for (const r of burak(buyuk)) {
    const id = r.studentId;
    for (const deger of ["off", "pending_guardian"]) {
      const kapali = ayar(buyuk, id, "messages", deger);
      assert.deepEqual(buildRow(mesajEkle(kapali, id), kisi(id)), buildRow(kapali, kisi(id)), id);
    }
    if (buildRow(mesajEkle(buyuk, id), kisi(id)).unread > buildRow(buyuk, kisi(id)).unread) degisen++;
  }
  assert.ok(degisen > 50, `karşı örnek: izin açıkken yeni mesaj satırda görünmeli (${degisen})`);
});

test("veli onayı bekleyen öğrencinin satırında görev, deneme, mesaj ve etkinlik bilgisi yoktur", () => {
  const bekleyen = buyuk.relationships.filter((r) => r.coachId === "burak" && r.status === "pending_guardian");
  assert.ok(bekleyen.length >= 2, "bekleyen örnek öğrenci bulunmalı");
  for (const r of bekleyen) {
    const id = r.studentId;
    // Bütün paylaşımlar "açık" yazsa bile ilişki başlamadan hiçbir şey görünmez.
    const durum = iliskiyiDegistir(buyuk, r.id, { scopes: paylasim("on") });
    const degisik = {
      ...ilerlemeyiDegistir(durum, id),
      exams: durum.exams.filter((e) => e.studentId !== id),
      threads: durum.threads.map((t) => (t.studentId === id ? { ...t, messages: [] } : t)),
    };
    assert.deepEqual(buildRow(degisik, etkinligiDegistir(kisi(id))), buildRow(durum, kisi(id)), id);
  }
});

/** Adı dışında her şeyi başka olan aynı öğrenci. */
const profiliDegistir = (s) => ({ ...etkinligiDegistir(s), grade: s.grade === "11" ? "Mezun" : "11", field: s.field === "DİL" ? "SAY" : "DİL", targetYear: s.targetYear + 1, targets: ["Başka hedef"], minor: !s.minor });

test("koçluk başlamadan ve bittikten sonra koç, adı dışında öğrenciye ait hiçbir bilgi görmez", () => {
  const profilsiz = (satir) => ({ ...satir, rel: null });
  for (const r of buyuk.relationships.filter((x) => x.coachId === "burak")) {
    const id = r.studentId;
    for (const status of ["pending_guardian", "pending_seat", "ended"]) {
      const durum = iliskiyiDegistir(buyuk, r.id, { status, scopes: paylasim("on") });
      const satir = buildRow(durum, kisi(id));
      assert.deepEqual(buildRow(durum, profiliDegistir(kisi(id))), satir, `${id} ${status}`);
      assert.deepEqual(satir.s, { id, name: kisi(id).name }, `${id} ${status}`);
      assert.equal(satir.profile, null, `${id} ${status}`);
      assert.deepEqual(profilsiz(satir), profilsiz(buildRow({ ...durum, tasks: [], exams: [], threads: [], notes: [] }, kisi(id))), `${id} ${status}: görev, deneme, mesaj ya da not satıra yansıyor`);
    }
    const etkin = iliskiyiDegistir(buyuk, r.id, { status: "active", scopes: paylasim("on") });
    assert.equal(buildRow(etkin, kisi(id)).profile.grade, kisi(id).grade, `karşı örnek: ${id} etkinken profil görünmeli`);
    assert.notDeepEqual(buildRow(etkin, profiliDegistir(kisi(id))), buildRow(etkin, kisi(id)));
  }
});

test("biten ilişki koçun satırında ilişki olarak yer almaz; öğrenci sayfası açılmaz", () => {
  assert.equal(buildRow(initialState, kisi("elif")).rel?.status, "active", "karşı örnek");
  const bitmis = reducer(initialState, { type: "relationship/end", relationshipId: iliskiId(initialState, "elif") });
  assert.equal(buildRow(bitmis, kisi("elif")).rel, undefined);
});

test("koçun listesinde kapalı bilgiye bağlı sıralama değeri boştur", () => {
  const id = "elif";
  const satir = (anahtar, deger) => coachRows(ayar(initialState, id, anahtar, deger)).find((r) => r.s.id === id);
  assert.equal(satir("progress.read", "off").activityAt, null);
  assert.equal(satir("progress.read", "off").completion, null);
  assert.deepEqual(satir("progress.read", "off").history, []);
  assert.equal(typeof satir("progress.read", "on").activityAt, "string");
  assert.equal(typeof satir("progress.read", "on").completion, "number");
  assert.ok(satir("progress.read", "on").history.length > 0);
  assert.equal(satir("messages", "off").unread, 0);
  assert.equal(satir("messages", "off").thread, undefined);
});

test("koçun satırındaki izinler ortak yetki denetimiyle aynıdır", () => {
  const ALANLAR = { canExams: "exams.read", canProgress: "progress.read", canPlan: "plans.manage", canMessage: "messages.write" };
  const gorulen = new Set();
  for (const status of ["active", "pending_guardian"])
    for (const deger of ["on", "off"]) {
      const durum = iliskiyiDegistir(initialState, "rel-elif-burak", { status, scopes: paylasim(deger) });
      const satir = coachRows(durum).find((r) => r.s.id === "elif");
      for (const [alan, eylem] of Object.entries(ALANLAR)) {
        assert.equal(satir[alan], can(durum, DEMO_COACH, eylem, "elif"), `${status}/${deger}/${alan}`);
        gorulen.add(`${alan}:${satir[alan]}`);
      }
      assert.equal(satir.msg === "closed", status === "active" && deger === "off", `${status}/${deger}: mesaj durumu ${satir.msg}`);
    }
  assert.equal(gorulen.size, 8, "her izin hem açık hem kapalı görülmeli");
});

test("koçun listesinde yalnızca sürmekte olan ya da başlamayı bekleyen öğrenciler vardır", () => {
  assert.ok(coachRows(initialState).some((r) => r.s.id === "elif"));
  assert.ok(!coachRows(iliskiyiDegistir(initialState, "rel-elif-burak", { status: "ended" })).some((r) => r.s.id === "elif"));
  const kayitli = new Set(buyuk.relationships.filter((r) => r.coachId === "burak" && r.status !== "ended").map((r) => r.studentId));
  assert.deepEqual(new Set(coachRows(buyuk).map((r) => r.s.id)), kayitli);
});

/* ---------------- İlişki öncesi denemeler ---------------- */

test("önceki denemeler kapalıyken koç yalnızca ilişki başladıktan sonraki denemeleri görür", () => {
  let gizlenen = 0;
  for (const r of burak(buyuk)) {
    const id = r.studentId;
    const hepsi = visibleExams(buyuk, DEMO_STUDENT.id === id ? DEMO_STUDENT : { role: "student", id }, id);
    const kapali = visibleExams(ayar(ayar(buyuk, id, "exams.read", "on"), id, "history.past_exams", "off"), DEMO_COACH, id);
    assert.deepEqual(kapali.map((e) => e.id), hepsi.filter((e) => e.date >= r.since).map((e) => e.id), id);
    const acik = visibleExams(ayar(ayar(buyuk, id, "exams.read", "on"), id, "history.past_exams", "on"), DEMO_COACH, id);
    assert.deepEqual(acik.map((e) => e.id), hepsi.map((e) => e.id), id);
    assert.deepEqual(visibleExams(ayar(ayar(buyuk, id, "exams.read", "off"), id, "history.past_exams", "on"), DEMO_COACH, id), [], id);
    gizlenen += hepsi.length - kapali.length;
  }
  assert.ok(gizlenen > 0, "karşı örnek: ilişki öncesi denemesi olan öğrenci bulunmalı");
});

test("ilişkinin başladığı günkü deneme görünür, bir gün öncesi görünmez", () => {
  const r = initialState.relationships.find((x) => x.id === "rel-elif-burak");
  const ornek = initialState.exams.find((e) => e.studentId === "elif" && e.type === "TYT");
  const durum = { ...initialState, exams: [{ ...ornek, id: "ayni-gun", date: r.since }, { ...ornek, id: "onceki-gun", date: addDays(r.since, -1) }] };
  assert.deepEqual(visibleExams(ayar(durum, "elif", "history.past_exams", "off"), DEMO_COACH, "elif").map((e) => e.id), ["ayni-gun"]);
});

test("ilişki öncesi deneme koçun satırını ve net düşüşü işaretini etkilemez", () => {
  const r = initialState.relationships.find((x) => x.id === "rel-elif-burak");
  const ornek = initialState.exams.filter((e) => e.studentId === "elif" && e.type === "TYT").at(-1);
  const kapali = ayar(initialState, "elif", "history.past_exams", "off");
  // İlişki öncesinde çok yüksek bir net: sayılsaydı "net düşüşü" işareti çıkardı.
  const yuksek = { ...ornek, id: "eski-yuksek", date: addDays(r.since, -3), sections: Object.fromEntries(Object.keys(ornek.sections).map((k) => [k, { d: 40, y: 0, b: 0 }])) };
  const tek = (durum) => ({ ...durum, exams: [ornek] });
  const cift = (durum) => ({ ...durum, exams: [yuksek, ornek] });
  assert.deepEqual(buildRow(cift(kapali), kisi("elif")), buildRow(tek(kapali), kisi("elif")));
  const acik = ayar(initialState, "elif", "history.past_exams", "on");
  assert.ok(riskFlags(cift(acik), DEMO_COACH, kisi("elif")).some((f) => f.kind === "netDrop"), "karşı örnek: izin açıkken işaret çıkmalı");
});

/* ---------------- Excel ---------------- */

const DURUMLAR = Object.values(STATUS_LABEL);
const hafta = (id) => buyuk.tasks.filter((t) => t.studentId === id && !t.removedAt && t.date >= addDays(DEMO_TODAY, -7) && t.date <= addDays(DEMO_TODAY, 7));

test("ilerleme kapalıyken Excel satırları öğrencinin girdiklerine göre değişmez ve durum yazmaz", () => {
  let satirSayisi = 0;
  const gorulen = new Set();
  for (const r of burak(buyuk)) {
    const id = r.studentId;
    const once = hafta(id);
    const sonra = ilerlemeyiDegistir({ ...buyuk, tasks: once }, id).tasks;
    const kapali = weekExportTasks(once, { progress: false });
    satirSayisi += kapali.length;
    assert.deepEqual(weekExportTasks(sonra, { progress: false }), kapali, id);
    for (const s of kapali) assert.ok(s.status === "" || s.status === "Taslak", `${id}: ${s.status}`);
    for (const s of weekExportTasks(once, { progress: true })) gorulen.add(s.status);
  }
  assert.ok(satirSayisi > 100, `yeterli satır denetlendi (${satirSayisi})`);
  for (const d of DURUMLAR) assert.ok(gorulen.has(d), `karşı örnek: izin açıkken "${d}" dosyaya yazılmalı`);
});

test("Excel'e yalnızca koçun görevleri yazılır", () => {
  const [ornek] = hafta("elif").filter((t) => t.source === "coach");
  const gorevler = [ornek, { ...ornek, id: "kendi", source: "student", title: "Öğrencinin kendi görevi" }];
  for (const progress of [true, false]) assert.deepEqual(weekExportTasks(gorevler, { progress }).map((s) => s.title), [ornek.title]);
});

test("ilerleme kapalıyken taslak görev Excel'de yine taslak görünür", () => {
  const [ornek] = hafta("elif").filter((t) => t.source === "coach");
  const satirlar = weekExportTasks([{ ...ornek, status: "bekliyor", draft: true }], { progress: false });
  assert.deepEqual(satirlar.map((s) => s.status), ["Taslak"]);
});

test("indirilen Excel dosyası yeniden okununca Durum sütunu boştur", async () => {
  const { buildWeekXlsx } = await src("lib/tablo/index.ts");
  const { readXlsx } = await src("lib/tablo/xlsx.ts");
  const etiket = { subjects: ["Matematik"], types: ["Soru çözümü"], days: ["Pazartesi"] };
  const satirlar = async (progress) => {
    const dosya = buildWeekXlsx(weekExportTasks(hafta("elif"), { progress }), etiket, "Program");
    const okunan = await readXlsx(dosya);
    return JSON.stringify(okunan);
  };
  const kapali = await satirlar(false);
  const acik = await satirlar(true);
  assert.ok(DURUMLAR.some((d) => acik.includes(`"${d}"`)), "karşı örnek: izin açıkken durum dosyada yazmalı");
  for (const d of DURUMLAR) assert.ok(!kapali.includes(`"${d}"`), `dosyada "${d}" yazıyor`);
});
