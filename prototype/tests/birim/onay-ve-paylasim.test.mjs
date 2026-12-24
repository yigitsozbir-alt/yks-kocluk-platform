/**
 * Paylaşım değişikliği ve veli onayı yalnızca anlamlı olduğu durumda uygulanır; koçun gördüğü ve girebildiği denemeler
 * aynı güne bağlıdır; öğrenciye "koçun görüyor" diyen metin koçun gerçekten görebilmesine bağlıdır.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, paylasim, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { DEMO_COACH, DEMO_STUDENT, coachAccess, examsFrom } = await src("state/access.ts");
const { visibleExams } = await src("state/selectors.ts");
const { DEMO_TODAY } = await src("lib/dates.ts");

const ILISKI = "rel-elif-burak";
const kur = (yama) => iliskiyiDegistir(initialState, ILISKI, yama);
const ayarla = (scope, value) => ({ type: "scope/set", relationshipId: ILISKI, scope, value, requiresGuardian: true, actor: "Elif Aksoy (öğrenci)" });
const gunOnce = (gun) => new Date(Date.parse(`${gun}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const deneme = (yama) => ({ id: "ex-yeni", studentId: "elif", type: "TYT", name: "Sentetik", date: "2026-12-05", enteredBy: "coach", sections: {}, ...yama });

test("biten ilişkide paylaşım değiştirilemez", () => {
  const bitmis = kur({ status: "ended" });
  for (const value of ["on", "off"]) assert.equal(reducer(bitmis, ayarla("reflections.read", value)), bitmis);
  assert.notEqual(reducer(initialState, ayarla("reflections.read", "on")), initialState, "karşı örnek: etkin ilişkide değişir");
});

test("zorunlu ve kullanıma kapalı paylaşımlar değiştirilemez", () => {
  for (const [scope, value] of [["profile.basic", "off"], ["ai_insights.use", "on"]]) assert.equal(reducer(initialState, ayarla(scope, value)), initialState, scope);
});

test("değişiklik getirmeyen paylaşım isteği ikinci kez onaya gitmez ve kayda yazılmaz", () => {
  const kapali = kur({ scopes: paylasim("off") });
  assert.equal(reducer(kapali, ayarla("messages", "off")), kapali);
  const istendi = reducer(kapali, ayarla("messages", "on"));
  assert.equal(reducer(istendi, ayarla("messages", "on")), istendi, "bekleyen istek yinelenmez");
  const acik = kur({ scopes: paylasim("on") });
  assert.equal(reducer(acik, ayarla("messages", "on")), acik, "açık paylaşım yeniden onaya düşmez");
});

test("veli onayı bir kez sonuçlanır", () => {
  const onayli = reducer(initialState, { type: "approval/resolve", id: "ap-1", approve: true });
  assert.equal(onayli.relationships.find((r) => r.id === ILISKI).scopes["exams.write"], "on");
  assert.equal(reducer(onayli, { type: "approval/resolve", id: "ap-1", approve: false }), onayli);
  const geriCekildi = reducer(initialState, ayarla("exams.write", "off"));
  assert.equal(geriCekildi.approvals.find((a) => a.id === "ap-1").status, "withdrawn", "veli reddetmedi; geçmişte öyle görünmez");
  const reddedildi = reducer(initialState, { type: "approval/resolve", id: "ap-1", approve: false });
  assert.equal(reddedildi.approvals.find((a) => a.id === "ap-1").status, "declined", "karşı örnek: velinin reddi");
  assert.match(geriCekildi.audit[0].action, /geri çekildi/, "hiç açılmamış izin için kayda “daraltıldı” yazılmaz");
  assert.equal(reducer(geriCekildi, { type: "approval/resolve", id: "ap-1", approve: true }), geriCekildi, "geri çekilen istek sonradan onaylanamaz");
});

test("veli koçluğu reddedince o koçluğun öteki bekleyen istekleri de kalkar", () => {
  const degis = { type: "coachChange/auto", relationshipId: ILISKI, toCoachId: "volkan", toCoachName: "Örnek", studentFirstName: "Elif", minor: true, reason: "diger", note: "" };
  const degisti = reducer(initialState, degis);
  const yeni = degisti.relationships.find((r) => r.coachId === "volkan" && r.status === "pending_guardian");
  assert.ok(yeni, "yeni koçluk veli onayını bekler");
  const istendi = reducer(degisti, { ...ayarla("reflections.read", "on"), relationshipId: yeni.id });
  const bekleyen = (s) => s.approvals.filter((a) => a.status === "pending" && a.relationshipId === yeni.id);
  assert.equal(bekleyen(istendi).length, 2, "koçluğun kendisi ve paylaşım isteği");
  const etkinlestirme = bekleyen(istendi).find((a) => a.kind === "relationship_activation").id;
  const reddedildi = reducer(istendi, { type: "approval/resolve", id: etkinlestirme, approve: false });
  assert.equal(reddedildi.relationships.find((r) => r.id === yeni.id).status, "ended");
  assert.deepEqual(bekleyen(reddedildi), []);
  assert.equal(reddedildi.approvals.find((a) => a.id === etkinlestirme).status, "declined", "velinin yanıtı geçmişte kalır");
  const onaylandi = reducer(istendi, { type: "approval/resolve", id: etkinlestirme, approve: true });
  assert.equal(bekleyen(onaylandi).length, 1, "karşı örnek: koçluk başlayınca paylaşım isteği beklemeyi sürdürür");
});

test("koçluk velinin onayladığı gün başlar: koç, onay beklenirken girilen denemeyi görmez", () => {
  const izinler = { ...paylasim("on"), "history.past_exams": "off" };
  const istek = { id: "ap-yeni", kind: "relationship_activation", relationshipId: ILISKI, title: "Koçluk", detail: "", requestedAt: "2026-12-01T09:00:00+03:00", status: "pending" };
  const bekleyen = { ...kur({ status: "pending_guardian", since: "2026-12-01", scopes: izinler }), approvals: [istek], exams: [deneme({ enteredBy: "self", date: "2026-12-04" })] };
  const onayli = reducer(bekleyen, { type: "approval/resolve", id: istek.id, approve: true });
  const iliski = onayli.relationships.find((r) => r.id === ILISKI);
  assert.deepEqual([iliski.status, iliski.since], ["active", DEMO_TODAY]);
  assert.deepEqual(visibleExams(onayli, DEMO_COACH, "elif"), []);
  assert.equal(visibleExams(kur({ scopes: izinler, since: "2026-12-01" }), DEMO_COACH, "elif").length > 0, true, "karşı örnek: koçluk sürerken girilen deneme görünür");
  const ret = reducer(bekleyen, { type: "approval/resolve", id: istek.id, approve: false }).relationships.find((r) => r.id === ILISKI);
  assert.deepEqual([ret.status, ret.since], ["ended", "2026-12-01"]);
});

test("koç değiştirme, zaten süren bir ilişkinin yanına aynı koçla ikincisini açmaz", () => {
  // Öğrencinin iki koçu var: biri ilerlemesini göremiyor, öteki başka bir koç.
  const kapali = kur({ scopes: { "progress.read": "off", messages: "off" } });
  const oteki = { ...kapali.relationships.find((r) => r.id === ILISKI), id: "rel-oteki", coachId: "mine", scopes: paylasim("on") };
  const durum = { ...kapali, relationships: [...kapali.relationships.filter((r) => r.coachId !== "mine"), oteki] };
  const degistirme = (toCoachId) => ({ type: "coachChange/auto", relationshipId: "rel-oteki", toCoachId, toCoachName: "Örnek", studentFirstName: "Elif", minor: false, reason: "diger", note: "" });
  assert.equal(reducer(durum, degistirme("burak")), durum);
  const sonra = reducer(durum, degistirme("selin"));
  assert.equal(sonra.relationships.filter((r) => r.studentId === "elif" && r.status !== "ended").length, 2, "karşı örnek: başka koça geçilir");
});

test("koç, görebildiği en eski günden önceki denemeyi giremez; öğrenci girer", () => {
  const izinli = { ...paylasim("on"), "history.past_exams": "off" };
  const durum = kur({ scopes: izinli });
  const since = durum.relationships.find((r) => r.id === ILISKI).since;
  assert.equal(examsFrom(durum, DEMO_COACH, "elif"), since);
  const ekle = (s, yama) => reducer(s, { type: "exam/add", exam: deneme(yama) });
  assert.equal(ekle(durum, { date: gunOnce(since) }), durum);
  assert.equal(ekle(durum, { date: since }).exams.length, durum.exams.length + 1);
  assert.equal(ekle(durum, { date: gunOnce(since), enteredBy: "self" }).exams.length, durum.exams.length + 1);
  const gecmisAcik = kur({ scopes: paylasim("on") });
  assert.equal(examsFrom(gecmisAcik, DEMO_COACH, "elif"), null);
  assert.equal(ekle(gecmisAcik, { date: gunOnce(since) }).exams.length, gecmisAcik.exams.length + 1);
});

test("koçun girebildiği her deneme koçun listesinde görünür", () => {
  for (const gecmis of ["on", "off"]) {
    const durum = kur({ scopes: { ...paylasim("on"), "history.past_exams": gecmis } });
    const since = durum.relationships.find((r) => r.id === ILISKI).since;
    for (const date of [gunOnce(since), since, "2026-12-05"]) {
      const sonra = reducer(durum, { type: "exam/add", exam: deneme({ date }) });
      if (sonra !== durum) assert.ok(visibleExams(sonra, DEMO_COACH, "elif").some((e) => e.id === "ex-yeni"), `${gecmis} ${date}`);
    }
  }
});

test("öğrencinin kendisi için deneme sınırı yoktur", () => {
  assert.equal(examsFrom(initialState, DEMO_STUDENT, "elif"), null);
});

test("“koçun görüyor” yalnızca koç gerçekten görebiliyorsa söylenir", () => {
  const bak = (yama) => coachAccess(kur(yama), "elif", "reflections.read");
  assert.equal(bak({ scopes: { "reflections.read": "on" } }).ok, true);
  assert.deepEqual(bak({ scopes: { "reflections.read": "off" } }), { ok: false, reason: "scope_off" });
  assert.deepEqual(bak({ scopes: { "reflections.read": "pending_guardian" } }), { ok: false, reason: "scope_pending" });
  assert.equal(bak({ status: "ended", scopes: { "reflections.read": "on" } }).ok, false, "koçluk bittiyse koç göremez");
  assert.equal(bak({ status: "pending_guardian", scopes: { "reflections.read": "on" } }).ok, false, "koçluk başlamadan koç göremez");
  assert.equal(coachAccess({ relationships: [] }, "elif", "reflections.read").ok, false);
});

test("öğrencinin birden çok koçluğu varsa açık olan, yoksa onay bekleyen geçerlidir; sıra fark etmez", () => {
  const ornek = initialState.relationships.find((r) => r.id === ILISKI);
  const koc = (coachId, status, deger) => ({ ...ornek, id: `rel-${coachId}`, coachId, status, scopes: { ...ornek.scopes, "reflections.read": deger } });
  const biten = koc("mine", "ended", "on");
  const kapali = koc("selin", "active", "off");
  const bekleyen = koc("volkan", "active", "pending_guardian");
  const acik = koc("burak", "active", "on");
  const sor = (relationships) => coachAccess({ relationships }, "elif", "reflections.read");
  for (const sirala of [(xs) => xs, (xs) => [...xs].reverse()]) {
    assert.equal(sor(sirala([biten, kapali, bekleyen, acik])).ok, true);
    assert.deepEqual(sor(sirala([biten, kapali, bekleyen])), { ok: false, reason: "scope_pending" });
  }
});
