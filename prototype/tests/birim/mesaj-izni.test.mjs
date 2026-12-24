/**
 * Mesajlaşma yalnızca etkin ilişkide ve öğrenci açtığında çalışır.
 * Koç, ilişki başlamadan ya da bittikten sonra yazışmayı okuyamaz. Öğrenci biten ilişkinin yazışmasını okuyabilir, yazamaz.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { threadViews, unreadThreads } = await src("state/threads.ts");
const { unreadCount } = await src("state/selectors.ts");
const { can, DEMO_COACH, DEMO_STUDENT } = await src("state/access.ts");

const ILISKI = "rel-elif-burak";
const SOHBET = "th-elif";
const DURUMLAR = ["active", "pending_guardian", "pending_seat", "ended"];
const AYARLAR = ["on", "off", "pending_guardian"];
const kur = (status, messages) => iliskiyiDegistir(initialState, ILISKI, { status, scopes: { messages } });
const sohbet = (durum, id = SOHBET) => durum.threads.find((t) => t.id === id);
const mesajEkle = (durum, from, id = SOHBET) => ({
  ...durum,
  threads: durum.threads.map((t) => (t.id === id ? { ...t, messages: [...t.messages, { id: `ek-${from}`, threadId: id, from, text: "sentetik", at: "2027-01-01T00:00:00.000Z" }] } : t)),
});

test("mesaj yalnızca etkin ilişkide ve mesajlaşma açıkken kaydedilir (24 durum)", () => {
  let kaydedilen = 0;
  for (const status of DURUMLAR)
    for (const ayar of AYARLAR)
      for (const from of ["student", "coach"]) {
        const once = kur(status, ayar);
        const sonra = reducer(once, { type: "message/send", threadId: SOHBET, from, text: "Merhaba" });
        const eklenen = sohbet(sonra).messages.length - sohbet(once).messages.length;
        const beklenen = status === "active" && ayar === "on" ? 1 : 0;
        assert.equal(eklenen, beklenen, `${status}/${ayar}/${from}`);
        if (!beklenen) assert.equal(sonra, once, `${status}/${ayar}/${from}: reddedilen işlem hiçbir şeyi değiştirmez`);
        kaydedilen += eklenen;
      }
  assert.equal(kaydedilen, 2);
});

test("okundu bilgisi: öğrenci her durumda, koç yalnızca okuyabildiğinde yazar", () => {
  for (const status of DURUMLAR)
    for (const ayar of AYARLAR)
      for (const by of ["student", "coach"]) {
        const once = mesajEkle(kur(status, ayar), by === "coach" ? "student" : "coach");
        const sonra = reducer(once, { type: "thread/read", threadId: SOHBET, by });
        const okundu = sohbet(sonra).readAt[by] === "2027-01-01T00:00:00.000Z";
        assert.equal(okundu, by === "student" || (status === "active" && ayar === "on"), `${status}/${ayar}/${by}`);
      }
});

test("koç, izni olmayan sohbetin içeriğini, zamanını ve okunmamış sayısını almaz", () => {
  for (const status of DURUMLAR)
    for (const ayar of AYARLAR) {
      if (status === "active" && ayar === "on") continue;
      const durum = kur(status, ayar);
      const v = threadViews(durum, DEMO_COACH).find((x) => x.thread.id === SOHBET);
      assert.ok(v, "sohbet listede kalır");
      assert.deepEqual(v.thread.messages, []);
      assert.deepEqual(v.thread.readAt, { student: "", coach: "" });
      assert.equal(v.unread, 0);
      assert.equal(v.last, undefined);
      assert.equal(v.read.ok, false);
      assert.equal(v.write.ok, false);
      // Gizli içerik değişince koçun gördüğü hiç değişmez.
      assert.deepEqual(threadViews(mesajEkle(durum, "student"), DEMO_COACH), threadViews(durum, DEMO_COACH), `${status}/${ayar}`);
    }
  const acik = threadViews(mesajEkle(kur("active", "on"), "student"), DEMO_COACH).find((x) => x.thread.id === SOHBET);
  assert.equal(acik.last.text, "sentetik", "karşı örnek: izin açıkken yeni mesaj görünmeli");
  assert.ok(acik.unread >= 1);
});

test("öğrenci biten ilişkinin yazışmasını okur ama yazamaz", () => {
  const v = threadViews(initialState, DEMO_STUDENT).find((x) => x.thread.id === "th-elif-mine");
  assert.ok(v.thread.messages.length > 0);
  assert.equal(v.read.ok, true);
  assert.deepEqual(v.write, { ok: false, reason: "ended" });
});

test("öğrenci mesajlaşmayı kapatınca kendi yazışmasını görmeye devam eder", () => {
  const v = threadViews(kur("active", "off"), DEMO_STUDENT).find((x) => x.thread.id === SOHBET);
  assert.deepEqual(v.thread.messages, sohbet(initialState).messages);
  assert.deepEqual(v.write, { ok: false, reason: "scope_off" });
});

test("herkes yalnızca kendi sohbetlerini görür", () => {
  assert.ok(threadViews(initialState, DEMO_STUDENT).every((v) => v.thread.studentId === "elif"));
  assert.ok(threadViews(initialState, DEMO_COACH).every((v) => v.thread.coachId === "burak"));
  assert.deepEqual(threadViews(initialState, { role: "guardian", id: "ayse" }), []);
  assert.deepEqual(threadViews(initialState, { role: "org_admin", id: "derya" }), []);
  // Kimlik tutsa bile rol tutmuyorsa liste boştur.
  for (const role of ["guardian", "org_admin"]) for (const id of ["burak", "elif"]) assert.deepEqual(threadViews(initialState, { role, id }), [], `${role}/${id}`);
});

test("menüdeki okunmamış sayısı veli onayı bekleyen öğrenciyi saymaz", () => {
  const bekleyen = initialState.relationships.filter((r) => r.coachId === "burak" && r.status === "pending_guardian").map((r) => r.studentId);
  const gizliOkunmamis = initialState.threads.filter((t) => t.coachId === "burak" && bekleyen.includes(t.studentId) && unreadCount(t, "coach") > 0);
  const eklenmis = gizliOkunmamis.length ? initialState : mesajEkle(initialState, "student", initialState.threads.find((t) => bekleyen.includes(t.studentId)).id);
  const hepsi = eklenmis.threads.filter((t) => t.coachId === "burak" && unreadCount(t, "coach") > 0);
  const bekleyenler = hepsi.filter((t) => bekleyen.includes(t.studentId));
  assert.ok(bekleyenler.length > 0, "karşı örnek: bekleyen öğrencinin okunmamış mesajı bulunmalı");
  assert.equal(unreadThreads(eklenmis, DEMO_COACH), hepsi.length - bekleyenler.length);
});

/*
 * Sohbet açıkken ekran, okunmamış mesaj kaldığı sürece "okundu" gönderir. Okundu bilgisinden sonra hâlâ okunmamış
 * mesaj kalırsa bu hiç bitmez ve sayfa boşta bile çalışır.
 */
test("koç yanıtlayınca mesajı en sonda durur ve sohbet okunmuş kalır (bütün örnek sohbetler)", () => {
  const acik = initialState.threads.filter((t) => t.coachId === "burak" && can(initialState, DEMO_COACH, "messages.write", t.studentId));
  assert.ok(acik.length > 10);
  for (const { id } of acik) {
    const okundu = reducer(initialState, { type: "thread/read", threadId: id, by: "coach" });
    const t = sohbet(reducer(okundu, { type: "message/send", threadId: id, from: "coach", text: "Yanıt" }), id);
    const zaman = t.messages.map((m) => Date.parse(m.at));
    assert.ok(zaman.at(-1) > Math.max(...zaman.slice(0, -1)), `${id}: yeni mesaj eskilerin önünde`);
    assert.equal(unreadCount(t, "coach"), 0, `${id}: koçta okunmamış kaldı`);
    assert.ok(unreadCount(t, "student") > 0, `${id}: öğrenciye okunmamış görünmeli`);
  }
});

test("mesajlar sırasız gelse de okundu bilgisi sohbeti okunmuş yapar", () => {
  const sirasiz = { ...initialState, threads: initialState.threads.map((t) => ({ ...t, messages: [...t.messages].reverse() })) };
  for (const by of ["student", "coach"]) assert.equal(unreadCount(sohbet(reducer(sirasiz, { type: "thread/read", threadId: SOHBET, by })), by), 0, by);
});

test("oturum saat başını geçince yeni mesaj eskisinin önüne düşmez ve okunmamış sayılır", () => {
  const gercek = Date.now;
  const saat = 3_600_000;
  const sinir = Math.ceil(gercek() / saat) * saat;
  const yaz = (durum, from, text) => reducer(durum, { type: "message/send", threadId: SOHBET, from, text });
  try {
    Date.now = () => sinir - 5_000;
    const ilk = reducer(yaz(initialState, "student", "Saat başından önce"), { type: "thread/read", threadId: SOHBET, by: "coach" });
    assert.equal(unreadCount(sohbet(ilk), "coach"), 0);
    Date.now = () => sinir + 5_000;
    const sonra = yaz(ilk, "student", "Saat başından sonra");
    const zamanlar = sohbet(sonra).messages.map((m) => m.at);
    assert.ok(zamanlar.at(-1) > zamanlar.at(-2), zamanlar.slice(-2).join(" → "));
    assert.equal(unreadCount(sohbet(sonra), "coach"), 1);
  } finally {
    Date.now = gercek;
  }
});

test("aynı koçla yeniden başlayan ilişkide eski kayıt değil yeni kayıt geçerlidir", () => {
  const biten = kur("ended", "on");
  const eski = biten.relationships.find((r) => r.id === ILISKI);
  const yeni = { ...eski, id: "rel-yeni", status: "active", since: "2026-12-07" };
  for (const relationships of [[...biten.relationships, yeni], [yeni, ...biten.relationships]]) {
    const durum = { ...biten, relationships };
    const sonra = reducer(durum, { type: "message/send", threadId: SOHBET, from: "coach", text: "Yeniden merhaba" });
    assert.equal(sohbet(sonra).messages.length, sohbet(durum).messages.length + 1);
    assert.equal(threadViews(durum, DEMO_COACH).find((x) => x.thread.id === SOHBET).write.ok, true);
  }
});
