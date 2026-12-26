/**
 * Koçluğun bitişi: koçun gerekçeli bitirmesi, öğrencinin bitirmesi ve "Koçumu değiştir" aynı sonucu verir.
 * Biten koçluğun bütün görevleri (geçmiş, bu hafta ve gelecek) kilitlenir: işaretlenmez, değişmez, silinmez.
 * Hiçbir kayıt silinmez; öğrencinin kendi görevleri ve süren koçluklar etkilenmez. Kurumun listesindeki satır da biter.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ayni, iliskiyiDegistir, paylasim, src, yeniKocluk } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { CURRENT_WEEK, coachNotes, coachTasks } = await src("state/selectors.ts");
const { can, DEMO_COACH, DEMO_STUDENT, taskLocked } = await src("state/access.ts");
const { addDays, DEMO_TODAY, isoDay } = await src("lib/dates.ts");
const bitisModulu = () => src("state/relationship-end.ts");

const ILISKI = "rel-elif-burak";
const iliski = (durum, id = ILISKI) => durum.relationships.find((r) => r.id === id);
const bul = (durum, id) => durum.tasks.find((t) => t.id === id);
const kocBitir = (durum, yama = {}) => reducer(durum, { type: "relationship/coachEnd", relationshipId: ILISKI, reason: "tamamlandi", ...yama });
const ogrenciBitir = (durum, id = ILISKI) => reducer(durum, { type: "relationship/end", relationshipId: id });
const kocDegistir = (durum, minor = false) =>
  reducer(durum, { type: "coachChange/auto", relationshipId: ILISKI, toCoachId: "volkan", toCoachName: "Örnek Koç", studentFirstName: "Elif", minor, reason: "diger", note: "Bir neden" });

/** Koçluğun bittiği bütün yollar. */
const BITIS = {
  "koç bitirir": (s) => kocBitir(s),
  "öğrenci bitirir": (s) => ogrenciBitir(s),
  "öğrenci koçunu değiştirir": (s) => kocDegistir(s),
  "öğrenci koçunu değiştirir, veli onayı beklenir": (s) => kocDegistir(s, true),
};

/* ---------------- Bitiş kaydı ---------------- */

test("koç bitirince kayda tarih, bitiren, gerekçe ve not yazılır; paylaşımlar ve başlangıç değişmez", () => {
  const eski = iliski(initialState);
  const yeni = iliski(kocBitir(initialState, { reason: "diger", note: "  Yeni dönemde başka bir programla devam etmen daha doğru.  " }));
  assert.equal(isoDay(new Date(yeni.endedAt)), DEMO_TODAY);
  assert.deepEqual({ ...yeni, endedAt: null }, { ...eski, status: "ended", endedAt: null, endedBy: "coach", endReason: "diger", endNote: "Yeni dönemde başka bir programla devam etmen daha doğru." });
  assert.ok(!("endNote" in iliski(kocBitir(initialState, { note: "   " }))), "boş not yazılmaz");
});

test("öğrenci bitirince ya da koçunu değiştirince tarih ve bitiren yazılır, gerekçe yazılmaz", () => {
  for (const [ad, durum] of [["bitirir", ogrenciBitir(initialState)], ["değiştirir", kocDegistir(initialState)]]) {
    const r = iliski(durum);
    assert.deepEqual([r.status, r.endedBy, isoDay(new Date(r.endedAt))], ["ended", "student", DEMO_TODAY], ad);
    assert.ok(!("endReason" in r) && !("endNote" in r), ad);
  }
});

test("veli onaylamazsa koçluk başlamadan biter ve bunu velinin yaptığı yazılır", () => {
  const degisti = kocDegistir(initialState, true);
  const yeni = degisti.relationships.find((r) => r.coachId === "volkan");
  const onay = degisti.approvals.find((a) => a.relationshipId === yeni.id);
  const ret = iliski(reducer(degisti, { type: "approval/resolve", id: onay.id, approve: false }), yeni.id);
  assert.deepEqual([ret.status, ret.endedBy, ret.neverStarted, isoDay(new Date(ret.endedAt))], ["ended", "guardian", true, DEMO_TODAY]);
  const evet = iliski(reducer(degisti, { type: "approval/resolve", id: onay.id, approve: true }), yeni.id);
  assert.deepEqual([evet.status, evet.endedBy, evet.endedAt], ["active", undefined, undefined], "karşı örnek");
});

test("başlamadan vazgeçilen koçluk, süren koçluğun kimliği yazılı olmayan kayıtlarına el koymaz", () => {
  // Kimliği yazılı olmayan eski kayıtlar: görevlerin ve notların koçluğu gününden bulunur.
  const eski = { ...initialState, tasks: initialState.tasks.map(({ relationshipId: _, ...t }) => t), notes: initialState.notes.map(({ relationshipId: _, ...n }) => n) };
  const gorulen = (durum) => [coachTasks(durum, DEMO_COACH, "elif").length, coachNotes(durum, DEMO_COACH, "elif").length, durum.tasks.filter((t) => taskLocked(durum, t)).length];
  const iste = (durum, coachId) => reducer(durum, { type: "relationship/autoAssign", studentId: "elif", studentFirstName: "Elif", coachId, coachName: "Örnek Koç", minor: true });
  const beklenen = gorulen(eski);
  assert.ok(beklenen[0] > 0 && beklenen[1] > 0 && beklenen[2] === 0, `karşı örnek: ${beklenen}`);
  const bekleyen = iste(eski, "volkan");
  const yeni = bekleyen.relationships.at(-1);
  assert.equal(yeni.status, "pending_guardian");
  const degisen = reducer(bekleyen, { type: "coachChange/auto", relationshipId: yeni.id, toCoachId: "mine", toCoachName: "Örnek Koç", studentFirstName: "Elif", minor: true, reason: "ders" });
  for (const [ad, durum] of [["istek", bekleyen], ["vazgeçme", ogrenciBitir(bekleyen, yeni.id)], ["başka koç isteme", degisen]]) {
    assert.deepEqual(gorulen(durum), beklenen, ad);
    assert.equal(iliski(durum, yeni.id).neverStarted, ad === "istek" ? undefined : true, ad);
  }
  // Süren koçluk bitince kayda "başlamadı" yazılmaz ve görevleri kilitlenir.
  const biten = ogrenciBitir(eski);
  assert.ok(!("neverStarted" in iliski(biten)) && gorulen(biten)[2] > 0);
});

test("gerekçe zorunludur ve yalnızca listedekiler geçer; açıklama ve uzunluk denetlenir", async () => {
  const { END_NOTE_MAX, END_REASONS, endInputErrors } = await bitisModulu();
  assert.deepEqual(END_REASONS.map((r) => r.label), ["Birlikte karar verdik", "Çalışma dönemi tamamlandı", "Programım artık uygun değil", "Uzun süredir görüşemedik", "Başka bir neden"]);
  assert.equal(END_NOTE_MAX, 300);
  const RED = [
    ["gerekçesiz", {}, ["reason"]],
    ["boş gerekçe", { reason: "" }, ["reason"]],
    ["nesneden gelen ad", { reason: "constructor" }, ["reason"]],
    ["listede olmayan", { reason: "para" }, ["reason"]],
    ["başka neden, açıklamasız", { reason: "diger" }, ["note"]],
    ["başka neden, yalnızca boşluk", { reason: "diger", note: "  \n " }, ["note"]],
    ["uzun not", { reason: "birlikte", note: "a".repeat(END_NOTE_MAX + 1) }, ["note"]],
    ["ikisi de hatalı", { reason: null, note: "a".repeat(END_NOTE_MAX + 1) }, ["reason", "note"]],
  ];
  for (const [ad, girdi, alanlar] of RED) {
    assert.deepEqual(Object.keys(endInputErrors(girdi)), alanlar, ad);
    ayni(reducer(initialState, { type: "relationship/coachEnd", relationshipId: ILISKI, ...girdi }), initialState, ad);
  }
  const KABUL = [...END_REASONS.filter((r) => r.value !== "diger").map((r) => ({ reason: r.value })), { reason: "diger", note: "a" }, { reason: "program", note: ` ${"a".repeat(END_NOTE_MAX)} ` }];
  for (const girdi of KABUL) {
    assert.deepEqual(endInputErrors(girdi), {}, JSON.stringify(girdi).slice(0, 60));
    assert.equal(iliski(reducer(initialState, { type: "relationship/coachEnd", relationshipId: ILISKI, ...girdi })).endReason, girdi.reason);
  }
});

test("koçluk bir kez biter: ikinci basış, bilinmeyen kayıt ve sonradan gelen bitiş hiçbir şeyi değiştirmez", () => {
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const once = bitir(initialState);
    ayni(kocBitir(once, { reason: "diger", note: "ikinci" }), once, `${ad}, sonra koç`);
    ayni(ogrenciBitir(once), once, `${ad}, sonra öğrenci`);
    ayni(kocDegistir(once), once, `${ad}, sonra koç değiştirme`);
  }
  ayni(ogrenciBitir(initialState, "yok"), initialState);
  ayni(reducer(initialState, { type: "relationship/coachEnd", relationshipId: "yok", reason: "birlikte" }), initialState);
  ayni(ogrenciBitir(initialState, "rel-elif-mine"), initialState, "yıllar önce biten koçluk");
});

test("koç yalnızca kendi süren koçluğunu bitirir; onay bekleyeni öğrenci bitirebilir, koç bitiremez", () => {
  const baskasinin = { ...initialState, relationships: [...initialState.relationships, { ...iliski(initialState), id: "rel-elif-selin", coachId: "selin" }] };
  ayni(reducer(baskasinin, { type: "relationship/coachEnd", relationshipId: "rel-elif-selin", reason: "birlikte" }), baskasinin);
  for (const status of ["pending_guardian", "pending_seat"]) {
    const bekleyen = iliskiyiDegistir(initialState, ILISKI, { status });
    ayni(kocBitir(bekleyen), bekleyen, status);
    assert.equal(iliski(ogrenciBitir(bekleyen)).status, "ended", status);
  }
  // Paylaşımların kapalı olması koçun koçluğu bitirmesini engellemez.
  assert.equal(iliski(kocBitir(iliskiyiDegistir(initialState, ILISKI, { scopes: paylasim("off") }))).status, "ended");
});

test("koçluk yeniden başladıysa koç yenisini bitirir; eski kayıt olduğu gibi kalır", () => {
  const durum = yeniKocluk(initialState);
  ayni(kocBitir(durum), durum, "biten eski kayıt yeniden bitmez");
  ayni(ogrenciBitir(durum), durum, "öğrenci de biteni yeniden bitiremez");
  const sonra = reducer(durum, { type: "relationship/coachEnd", relationshipId: "rel-elif-burak-yeni", reason: "birlikte" });
  assert.deepEqual([iliski(sonra, "rel-elif-burak-yeni").status, iliski(sonra)], ["ended", iliski(durum)]);
});

test("bitişle birlikte bekleyen paylaşım onayı ve koç değiştirme isteği düşer; başka koçluğunki kalır", () => {
  let once = reducer(initialState, { type: "scope/set", relationshipId: ILISKI, scope: "reflections.read", value: "on", requiresGuardian: true, actor: "Elif Aksoy (öğrenci)" });
  once = reducer(once, { type: "coachChange/request", relationshipId: ILISKI, reason: "ders" });
  const baskasi = { ...once.approvals.find((a) => a.status === "pending"), id: "ap-baska", relationshipId: "rel-mert-burak" };
  once = { ...once, approvals: [...once.approvals, baskasi] };
  const bekleyen = (s) => [s.approvals.filter((a) => a.status === "pending" && a.relationshipId === ILISKI).length, s.coachChanges.filter((c) => c.relationshipId === ILISKI && c.status === "pending").length];
  assert.deepEqual(bekleyen(once), [2, 1], "karşı örnek");
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const sonra = bitir(once);
    assert.deepEqual(bekleyen(sonra), [0, 0], ad);
    assert.equal(sonra.coachChanges.find((c) => c.route === "org").status, "withdrawn", ad);
    assert.ok(sonra.approvals.includes(baskasi), ad);
  }
});

/* ---------------- Erişim ---------------- */

const EYLEMLER = ["profile.read", "messages.read", "messages.write", "plans.manage", "progress.read", "exams.read", "exams.write", "history.past_exams", "reflections.read", "notes.share", "export.tasks", "calendar.read", "calendar.write", "relationship.end"];

test("koçluk hangi yoldan biterse bitsin koçun bütün hakları aynı anda kapanır; öğrenci kendi verisini görür", () => {
  const acik = iliskiyiDegistir(initialState, ILISKI, { scopes: paylasim("on") });
  const haklar = (s) => EYLEMLER.filter((e) => can(s, DEMO_COACH, e, "elif"));
  assert.deepEqual(haklar(acik), EYLEMLER, "karşı örnek: koçluk sürerken hepsi açık");
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const sonra = bitir(acik);
    assert.deepEqual(haklar(sonra), [], ad);
    for (const e of ["plans.manage", "progress.read", "exams.read", "exams.write"]) assert.ok(can(sonra, DEMO_STUDENT, e, "elif"), `${ad}: ${e}`);
    assert.ok(can(sonra, DEMO_STUDENT, "messages.read", "elif", "burak") && !can(sonra, DEMO_STUDENT, "messages.write", "elif", "burak"), `${ad}: yazışma okunur, yazılmaz`);
  }
});

test("bitiş hiçbir görevi, denemeyi, notu, mesajı ve gün sonu notunu silmez ya da değiştirmez", () => {
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const sonra = bitir(initialState);
    for (const alan of ["tasks", "exams", "deletedExams", "notes", "threads", "reflections"]) assert.equal(sonra[alan], initialState[alan], `${ad}: ${alan}`);
  }
});

/* ---------------- Kurumun listesi ---------------- */

const satir = (durum) => durum.orgStudents.find((s) => s.id === "elif");
/** Kullanılan koltuk: etkin ve ücretini kurumun ödediği ilişkiler. */
const koltuk = (durum) => durum.orgStudents.filter((s) => s.status === "active" && s.billing === "org_pays").length;
const kocAta = (durum, coachId = "pinar") => reducer(durum, { type: "orgStudent/reassign", id: "elif", coachId });

test("koçluk hangi yoldan biterse bitsin kurumun listesindeki satır da biter ve bir koltuk boşalır", () => {
  assert.deepEqual([satir(initialState).status, koltuk(initialState)], ["active", 90], "karşı örnek");
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const sonra = bitir(initialState);
    assert.deepEqual(satir(sonra), { ...satir(initialState), status: "ended" }, ad);
    assert.equal(koltuk(sonra), 89, ad);
    // Başka satır değişmez; boşalan koltuk, koltuk bekleyen öğrenciyi kendiliğinden etkinleştirmez.
    for (const [i, s] of initialState.orgStudents.entries()) if (s.id !== "elif") assert.equal(sonra.orgStudents[i], s, `${ad}: ${s.id}`);
  }
});

test("velinin reddettiği kurum koçluğunun satırı da biter", () => {
  const onay = { ...initialState.approvals[0], id: "ap-baslama", kind: "relationship_activation", status: "pending", relationshipId: ILISKI, scope: undefined };
  const bekleyen = { ...iliskiyiDegistir(initialState, ILISKI, { status: "pending_guardian" }), approvals: [onay], orgStudents: initialState.orgStudents.map((s) => (s.id === "elif" ? { ...s, status: "pending_guardian" } : s)) };
  const sonra = reducer(bekleyen, { type: "approval/resolve", id: "ap-baslama", approve: false });
  assert.deepEqual([iliski(sonra).status, satir(sonra).status], ["ended", "ended"]);
});

test("yalnızca o koçluğun satırı biter: bağımsız koçlukta ve satır başka koça geçmişse liste değişmez", () => {
  const bagimsiz = iliskiyiDegistir(initialState, ILISKI, { orgId: "burak-solo" });
  const gecmis = kocAta(initialState);
  assert.equal(satir(gecmis).coachId, "pinar", "karşı örnek");
  for (const [ad, bitir] of Object.entries(BITIS)) {
    assert.equal(bitir(bagimsiz).orgStudents, bagimsiz.orgStudents, `${ad}: bağımsız koçluk`);
    assert.deepEqual(bitir(gecmis).orgStudents, gecmis.orgStudents, `${ad}: başka koça geçmiş satır`);
  }
});

test("koçun kurumdaki her öğrencisinde bitiş doğru satırı bulur", () => {
  const surenler = initialState.relationships.filter((r) => r.coachId === "burak" && r.status === "active" && r.orgId === iliski(initialState).orgId);
  assert.ok(surenler.length > 20, `${surenler.length} koçluk`);
  for (const r of surenler) {
    const sonra = reducer(initialState, { type: "relationship/coachEnd", relationshipId: r.id, reason: "birlikte" });
    assert.deepEqual(sonra.orgStudents.filter((s, i) => s !== initialState.orgStudents[i]).map((s) => [s.id, s.status]), [[r.studentId, "ended"]], r.id);
  }
});

test("kurum biten satıra koç atayamaz; koç kurumdan çıkınca biten satır devredilmez", () => {
  assert.equal(satir(kocAta(initialState)).coachId, "pinar", "karşı örnek");
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const sonra = bitir(initialState);
    ayni(kocAta(sonra), sonra, ad);
    const cikti = reducer(sonra, { type: "member/remove", id: "burak", transferTo: "pinar" });
    assert.equal(satir(cikti), satir(sonra), ad);
    assert.ok(cikti.orgStudents.every((s) => s.id === "elif" || s.coachId !== "burak"), `${ad}: süren satırlar devredilir`);
  }
});

/* ---------------- Kilit ---------------- */

const GECEN = addDays(CURRENT_WEEK, -7);
const GELECEK = addDays(CURRENT_WEEK, 7);
const gorev = (id, date, yama = {}) => ({ id, studentId: "elif", date, subject: "mat", type: "soru", topic: "Türev", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "coach", ...yama });
const KAYIT = { status: "kismen", result: { d: 12, y: 3, b: 5 }, actualMinutes: 35, note: "Son sorulara vakit kalmadı." };
const GUNLER = { "geçen hafta": addDays(GECEN, 2), dün: addDays(DEMO_TODAY, -1), bugün: DEMO_TODAY, yarın: addDays(DEMO_TODAY, 1), "gelecek hafta": addDays(GELECEK, 1), "bir ay sonra": addDays(DEMO_TODAY, 30) };
/** Her gün için dört görev: kaydı olmayan ve olan; koçluğu yazılı ve (eski kayıt) yazılı olmayan. */
const KOCUN = Object.entries(GUNLER).flatMap(([ad, gun]) => [
  gorev(`${ad}/boş`, gun, { relationshipId: ILISKI }),
  gorev(`${ad}/kayıtlı`, gun, { relationshipId: ILISKI, ...KAYIT }),
  gorev(`${ad}/boş/kimliksiz`, gun),
  gorev(`${ad}/kayıtlı/kimliksiz`, gun, KAYIT),
]);
const gorevli = (durum, ...gorevler) => ({ ...durum, tasks: [...durum.tasks, ...gorevler] });
/** Öğrencinin bir görevi değiştirebildiği bütün yollar. "Geri al" görevin eski hâlini "task/upsert" ile yazar. */
const OGRENCI = {
  tamamlandı: (t) => ({ type: "task/patch", id: t.id, patch: { status: "tamamlandi" } }),
  atlandı: (t) => ({ type: "task/patch", id: t.id, patch: { status: "atlandi" } }),
  "işareti kaldırma": (t) => ({ type: "task/patch", id: t.id, patch: { status: "bekliyor", result: undefined, actualMinutes: undefined, note: undefined } }),
  sonuç: (t) => ({ type: "task/patch", id: t.id, patch: { result: { d: 1, y: 1, b: 18 } } }),
  süre: (t) => ({ type: "task/patch", id: t.id, patch: { actualMinutes: 10 } }),
  not: (t) => ({ type: "task/patch", id: t.id, patch: { note: "Sonradan yazıldı" } }),
  "geri al": (t) => ({ type: "task/upsert", task: { ...t, status: t.status === "bekliyor" ? "tamamlandi" : "bekliyor", result: undefined, note: undefined } }),
  silme: (t) => ({ type: "task/delete", id: t.id }),
};

test("biten koçluğun görevi hangi haftada olursa olsun işaretlenmez, boşaltılmaz ve “Geri al” ile de değişmez", () => {
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const sonra = bitir(gorevli(initialState, ...KOCUN));
    // Koçluğu yazılı olmayan eski görev, gününe kadar en son başlamış koçluğa sayılır: bugün yeni bir koçluk başladıysa ona.
    const yeniBasladi = sonra.relationships.some((r) => r.studentId === "elif" && r.status === "active");
    const denenecek = yeniBasladi ? KOCUN.filter((t) => t.relationshipId) : KOCUN;
    for (const t of denenecek) for (const [is, islem] of Object.entries(OGRENCI)) ayni(reducer(sonra, islem(t)), sonra, `${ad} / ${t.id} / ${is}`);
    assert.equal(denenecek.length, yeniBasladi ? 12 : 24, ad);
    // Örnek verideki 25 koç görevi de aynı kurala uyar.
    for (const t of initialState.tasks.filter((x) => x.studentId === "elif" && x.source === "coach")) ayni(reducer(sonra, OGRENCI.tamamlandı(t)), sonra, `${ad} / ${t.id}`);
  }
});

test("koçluk sürerken aynı görevler her haftada işaretlenir", () => {
  const durum = gorevli(initialState, ...KOCUN);
  for (const t of KOCUN)
    for (const [is, islem] of Object.entries(OGRENCI)) {
      if (is === "silme") ayni(reducer(durum, islem(t)), durum, "öğrenci koçun görevini hiç silemez");
      else assert.notDeepEqual(bul(reducer(durum, islem(t)), t.id), t, `${t.id} / ${is}`);
    }
});

test("koç, bittikten sonra görevlerin hiçbirine dokunamaz; yeni görev, dosya ve taslak da eklenemez", () => {
  const { date, subject, type, topic, targetQuestions, targetMinutes } = gorev("x", DEMO_TODAY);
  const edit = { date, subject, type, title: undefined, topic, description: "Değişti", targetQuestions, targetMinutes };
  const kalkmis = gorev("kalkmis", DEMO_TODAY, { relationshipId: ILISKI, ...KAYIT, removedAt: "2026-12-08T09:00:00.000Z" });
  const taslak = gorev("taslak", GELECEK, { relationshipId: ILISKI, draft: true });
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const sonra = bitir(gorevli(initialState, ...KOCUN, kalkmis, taslak));
    for (const t of KOCUN) for (const islem of [{ type: "task/coachEdit", id: t.id, edit }, { type: "task/coachDelete", id: t.id }, { type: "task/coachRemove", id: t.id, at: "2026-12-08T11:00:00.000Z" }]) ayni(reducer(sonra, islem), sonra, `${ad} / ${t.id} / ${islem.type}`);
    for (const islem of [
      { type: "task/coachRestore", id: "kalkmis" },
      { type: "task/assignDrafts", studentId: "elif", week: GELECEK },
      { type: "task/upsert", task: gorev("yeni", DEMO_TODAY) },
      { type: "task/addMany", tasks: [gorev("yeni", DEMO_TODAY)] },
      { type: "task/import", studentId: "elif", removeIds: KOCUN.map((t) => t.id), tasks: [gorev("yeni", DEMO_TODAY)], kind: "xlsx", assigned: 1 },
    ])
      ayni(reducer(sonra, islem), sonra, `${ad} / ${islem.type}`);
  }
});

test("aynı koçla yeniden başlamak eski görevlerin kilidini açmaz; yeni görevler işaretlenir", () => {
  const durum = gorevli(yeniKocluk(initialState), gorev("eski", addDays(DEMO_TODAY, 3), { relationshipId: ILISKI }), gorev("yeni", addDays(DEMO_TODAY, 3), { relationshipId: "rel-elif-burak-yeni" }));
  for (const [is, islem] of Object.entries(OGRENCI)) ayni(reducer(durum, islem(bul(durum, "eski"))), durum, is);
  assert.equal(bul(reducer(durum, OGRENCI.tamamlandı(bul(durum, "yeni"))), "yeni").status, "tamamlandi");
});

test("öğrenci, koçluk bitse de kendi görevini ekler, işaretler, düzenler ve siler", () => {
  for (const [ad, bitir] of Object.entries(BITIS)) {
    const once = bitir(initialState);
    const kendi = gorev("kendi", DEMO_TODAY, { source: "self" });
    let s = reducer(once, { type: "task/upsert", task: kendi });
    assert.equal(bul(s, "kendi"), kendi, ad);
    s = reducer(s, OGRENCI.tamamlandı(kendi));
    assert.equal(bul(s, "kendi").status, "tamamlandi", ad);
    s = reducer(s, { type: "task/upsert", task: { ...kendi, topic: "Limit" } });
    assert.equal(bul(s, "kendi").topic, "Limit", ad);
    assert.equal(bul(reducer(s, OGRENCI.silme(kendi)), "kendi"), undefined, ad);
    // Örnek öğrencinin bu haftaki kendi görevi de açıktır.
    const ornek = once.tasks.find((t) => t.studentId === "elif" && t.source === "self" && t.status === "bekliyor");
    assert.equal(bul(reducer(once, OGRENCI.tamamlandı(ornek)), ornek.id).status, "tamamlandi", ad);
  }
});
