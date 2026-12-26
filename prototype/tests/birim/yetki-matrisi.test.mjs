/**
 * Yetki matrisi: rol × ilişki durumu × paylaşım ayarı × eylem (src/state/access.ts).
 *
 * Beklentiler burada elle yazılmıştır; uygulamadaki kural tablosundan türetilmez. Kural değişirse önce bu dosya
 * bilerek değiştirilir. Kaynak: veri modeli ve ürün belgelerindeki yetki kuralları (ilişki bitince koçun erişimi
 * hemen kapanır; öğrenci eski yazışmasını yalnızca okur; veli ve kurum yöneticisi tek tek kayıt görmez).
 */
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { paylasim, PAYLASIMLAR, src } from "./_ortak.mjs";

const { access, can, relationshipOf, scopeState, withScope } = await src("state/access.ts");

const EYLEMLER = [
  "profile.read",
  "messages.read",
  "messages.write",
  "plans.manage",
  "progress.read",
  "exams.read",
  "exams.write",
  "history.past_exams",
  "reflections.read",
  "notes.share",
  "export.tasks",
  "calendar.read",
  "calendar.write",
  "relationship.end",
];
const HEPSI = EYLEMLER;
const haric = (...x) => EYLEMLER.filter((e) => !x.includes(e));

let denenen = 0;
let tutan = 0;
after(() => console.log(`Yetki matrisi: ${tutan}/${denenen} geçti`));

const OGRENCI = { role: "student", id: "ogr" };
const KOC = { role: "coach", id: "koc" };
const VELI = { role: "guardian", id: "veli" };
const KURUM = { role: "org_admin", id: "yonetici" };

const iliski = (status, scopes, ek = {}) => ({ id: `r-${status}`, studentId: "ogr", coachId: "koc", orgId: "kurum", status, since: "2026-09-01", billing: "org_pays", scopes, ...ek });
const durum = (...relationships) => ({ relationships });

/** Bir senaryoda her eylemi dener: `evet` listesindekiler açık, ötekilerin hepsi kapalı olmalı. */
function dene(ad, state, kim, evet, { coachId = "koc", studentId = "ogr" } = {}) {
  const hatalar = [];
  for (const e of evet) assert.ok(EYLEMLER.includes(e), `beklenti listesinde bilinmeyen eylem: ${e}`);
  for (const eylem of EYLEMLER) {
    denenen++;
    const beklenen = evet.includes(eylem);
    const gelen = can(state, kim, eylem, studentId, kim.role === "student" ? coachId : undefined);
    if (gelen === beklenen) tutan++;
    else hatalar.push(`${eylem}: ${beklenen ? "açık olmalıydı, kapalı" : "kapalı olmalıydı, AÇIK"}`);
  }
  assert.deepEqual(hatalar, [], `${ad} — ${hatalar.join("; ")}`);
}

/* ---------------- Koç ---------------- */

/** Etkin ilişkide hiçbir paylaşıma bağlı olmayan işler. */
const KOC_TABAN = ["notes.share", "calendar.read", "calendar.write", "relationship.end"];

test("koç, ilişki etkin ve bütün paylaşımlar açık: hepsini yapabilir", () => {
  dene("etkin/hepsi açık", durum(iliski("active", paylasim("on"))), KOC, HEPSI);
});

test("koç, ilişki etkin ama paylaşımlar kapalı ya da veli onayı bekliyor: yalnızca paylaşıma bağlı olmayan işler", () => {
  for (const deger of ["off", "pending_guardian"]) dene(`etkin/hepsi ${deger}`, durum(iliski("active", paylasim(deger))), KOC, KOC_TABAN);
});

/** Tek başına açılan paylaşımın koça kazandırdığı işler. */
const YALNIZ = {
  "profile.basic": ["profile.read"],
  "plans.manage": ["plans.manage", "export.tasks"],
  "progress.read": ["progress.read"],
  "exams.read": ["exams.read"],
  "exams.write": ["exams.write"],
  // Önceki denemeler, deneme paylaşımı da açık değilse hiçbir şey göstermez.
  "history.past_exams": [],
  "reflections.read": ["reflections.read"],
  messages: ["messages.read", "messages.write"],
  "ai_insights.use": [],
};

test("koç, yalnızca bir paylaşım açık: yalnızca o paylaşımın işleri açılır", () => {
  assert.deepEqual(Object.keys(YALNIZ).sort(), [...PAYLASIMLAR].sort());
  for (const [k, kazanilan] of Object.entries(YALNIZ)) dene(`yalnız ${k}`, durum(iliski("active", paylasim("off", { [k]: "on" }))), KOC, [...KOC_TABAN, ...kazanilan]);
  dene("deneme + önceki denemeler", durum(iliski("active", paylasim("off", { "exams.read": "on", "history.past_exams": "on" }))), KOC, [...KOC_TABAN, "exams.read", "history.past_exams"]);
});

/** Tek başına kapatılan paylaşımın koçtan aldığı işler. */
const KAPANINCA = {
  "profile.basic": ["profile.read"],
  "plans.manage": ["plans.manage", "export.tasks"],
  "progress.read": ["progress.read"],
  "exams.read": ["exams.read", "history.past_exams"],
  "exams.write": ["exams.write"],
  "history.past_exams": ["history.past_exams"],
  "reflections.read": ["reflections.read"],
  messages: ["messages.read", "messages.write"],
  "ai_insights.use": [],
};

test("koç, bir paylaşım kapatılınca ya da veli onayı bekleyince: yalnızca ona bağlı işler kapanır", () => {
  assert.deepEqual(Object.keys(KAPANINCA).sort(), [...PAYLASIMLAR].sort());
  for (const deger of ["off", "pending_guardian"])
    for (const [k, kapanan] of Object.entries(KAPANINCA)) dene(`${k} ${deger}`, durum(iliski("active", paylasim("on", { [k]: deger }))), KOC, haric(...kapanan));
});

test("koç, ilişki etkin değilken paylaşımlar açık görünse de hiçbir şey göremez ve yapamaz", () => {
  for (const s of ["pending_guardian", "pending_seat", "ended"])
    for (const deger of ["on", "off", "pending_guardian"]) dene(`${s}/hepsi ${deger}`, durum(iliski(s, paylasim(deger))), KOC, []);
  dene("ilişki yok", durum(), KOC, []);
});

test("koç, başka koçun öğrencisinde ya da başka koç adına hiçbir şey yapamaz", () => {
  const baska = durum(iliski("active", paylasim("on"), { coachId: "baska" }));
  dene("başka koçun ilişkisi", baska, KOC, []);
  const kendi = durum(iliski("active", paylasim("on")));
  dene("başka öğrenci", kendi, KOC, [], { studentId: "baska-ogrenci" });
  for (const e of EYLEMLER) {
    denenen++;
    const r = access(kendi, KOC, e, "ogr", "baska");
    assert.deepEqual(r, { ok: false, reason: "role" }, `${e}: başka koç kimliğiyle soruldu`);
    tutan++;
  }
});

/* ---------------- Öğrenci ---------------- */

/** Öğrencinin kendi verisi: ilişkiden de paylaşımdan da bağımsız. */
const KENDI = ["profile.read", "plans.manage", "progress.read", "exams.read", "exams.write", "history.past_exams", "reflections.read", "export.tasks", "calendar.read"];

test("öğrenci kendi verisini her durumda görür; koç notu yazamaz", () => {
  dene("ilişki yok", durum(), OGRENCI, KENDI);
  // Onay bekleyen koçluğundan vazgeçebilir; bitmiş olanı yeniden bitiremez.
  for (const [s, ek] of [["pending_guardian", ["relationship.end"]], ["pending_seat", ["relationship.end"]], ["ended", []]])
    for (const deger of ["on", "off", "pending_guardian"]) dene(`${s}/hepsi ${deger}`, durum(iliski(s, paylasim(deger))), OGRENCI, [...KENDI, "messages.read", ...ek]);
});

test("öğrenci yalnızca etkin ilişkide ve mesaj paylaşımı açıkken yazar; okumak hep açıktır", () => {
  dene("etkin/mesaj açık", durum(iliski("active", paylasim("off", { messages: "on" }))), OGRENCI, [...KENDI, "messages.read", "messages.write", "relationship.end"]);
  dene("etkin/mesaj kapalı", durum(iliski("active", paylasim("on", { messages: "off" }))), OGRENCI, [...KENDI, "messages.read", "relationship.end"]);
  dene("etkin/mesaj veli onayında", durum(iliski("active", paylasim("on", { messages: "pending_guardian" }))), OGRENCI, [...KENDI, "messages.read", "relationship.end"]);
});

test("öğrenci başka öğrencinin hiçbir verisine ulaşamaz", () => {
  const s = durum(iliski("active", paylasim("on"), { studentId: "baska-ogrenci" }));
  dene("başka öğrenci", s, OGRENCI, [], { studentId: "baska-ogrenci" });
});

test("öğrenci için koç yazılmadan mesaj sorulursa izin verilmez", () => {
  const s = durum(iliski("active", paylasim("on")));
  for (const e of ["messages.read", "messages.write"]) {
    denenen++;
    assert.deepEqual(access(s, OGRENCI, e, "ogr"), { ok: false, reason: "none" });
    tutan++;
  }
});

/* ---------------- Veli ve kurum yöneticisi ---------------- */

test("veli ve kurum yöneticisi bu yoldan hiçbir öğrenci kaydına ulaşamaz", () => {
  for (const kim of [VELI, KURUM])
    for (const s of ["active", "pending_guardian", "pending_seat", "ended"])
      for (const deger of ["on", "off", "pending_guardian"]) dene(`${kim.role}/${s}/${deger}`, durum(iliski(s, paylasim(deger))), kim, []);
});

/* ---------------- Tabloda olmayan her şey yasak ---------------- */

test("tabloda yazmayan eylem ve rol yasaktır (nesneden gelen adlar dahil)", () => {
  const s = durum(iliski("active", paylasim("on")));
  const uydurma = ["constructor", "toString", "__proto__", "hasOwnProperty", "", "messages", "admin", "messages.delete"];
  for (const kim of [OGRENCI, KOC, VELI, KURUM])
    for (const e of uydurma) {
      denenen++;
      assert.deepEqual(access(s, kim, e, "ogr", kim.role === "student" ? "koc" : undefined), { ok: false, reason: "role" }, `${kim.role} · "${e}"`);
      tutan++;
    }
  for (const rol of ["constructor", "__proto__", "admin", ""])
    for (const e of EYLEMLER) {
      denenen++;
      assert.deepEqual(access(s, { role: rol, id: "ogr" }, e, "ogr"), { ok: false, reason: "role" }, `rol "${rol}" · ${e}`);
      tutan++;
    }
});

test("paylaşım değeri eksik ya da tanınmıyorsa kapalı sayılır", () => {
  for (const deger of [undefined, null, "ON", "true", true, 1]) {
    const s = durum(iliski("active", { ...paylasim("on"), messages: deger, "progress.read": deger }));
    dene(`değer ${String(deger)}`, s, KOC, haric("messages.read", "messages.write", "progress.read"));
  }
});

/* ---------------- Nedenler ---------------- */

test("izin yoksa nedeni doğru söylenir", () => {
  const bekle = (state, kim, eylem, reason, coachId) => {
    denenen++;
    assert.deepEqual(access(state, kim, eylem, "ogr", coachId), { ok: reason === null, reason }, `${kim.role} · ${eylem}`);
    tutan++;
  };
  bekle(durum(iliski("active", paylasim("on"))), KOC, "messages.read", null);
  bekle(durum(), KOC, "messages.read", "none");
  bekle(durum(iliski("pending_guardian", paylasim("on"))), KOC, "messages.read", "pending");
  bekle(durum(iliski("pending_seat", paylasim("on"))), KOC, "messages.write", "pending");
  bekle(durum(iliski("ended", paylasim("on"))), KOC, "messages.read", "ended");
  bekle(durum(iliski("active", paylasim("off"))), KOC, "progress.read", "scope_off");
  bekle(durum(iliski("active", paylasim("pending_guardian"))), KOC, "progress.read", "scope_pending");
  bekle(durum(iliski("active", paylasim("on"))), VELI, "messages.read", "role");
  bekle(durum(iliski("active", paylasim("on"))), KURUM, "exams.read", "role");
  bekle(durum(iliski("pending_guardian", paylasim("on"))), OGRENCI, "messages.write", "pending", "koc");
  bekle(durum(iliski("ended", paylasim("on"))), OGRENCI, "messages.write", "ended", "koc");
  bekle(durum(iliski("ended", paylasim("on"))), OGRENCI, "messages.read", null, "koc");
});

/* ---------------- Aynı koçla birden çok ilişki ---------------- */

test("aynı koçla eski ve yeni ilişki varsa süren ilişki geçerlidir; sıra fark etmez", () => {
  const eski = iliski("ended", paylasim("on"), { id: "eski", since: "2026-01-01" });
  const yeni = iliski("active", paylasim("off", { messages: "on" }), { id: "yeni", since: "2026-10-01" });
  for (const s of [durum(eski, yeni), durum(yeni, eski)]) {
    assert.equal(relationshipOf(s, "ogr", "koc").id, "yeni");
    dene("eski bitmiş, yeni etkin", s, KOC, [...KOC_TABAN, "messages.read", "messages.write"]);
  }
  // Bitmiş ilişkinin tarihi daha yeni yazılmış olsa bile süren ilişki geçerlidir.
  const sonBiten = { ...eski, since: "2026-12-01" };
  for (const s of [durum(sonBiten, yeni), durum(yeni, sonBiten)]) assert.equal(relationshipOf(s, "ogr", "koc").id, "yeni");
  // Hepsi bitmişse en son başlayan gösterilir.
  const onceki = iliski("ended", paylasim("on"), { id: "onceki", since: "2025-01-01" });
  for (const s of [durum(eski, onceki), durum(onceki, eski)]) assert.equal(relationshipOf(s, "ogr", "koc").id, "eski");
  assert.equal(relationshipOf(durum(), "ogr", "koc"), undefined);
});

test("daraltmak hiçbir zaman yeni izin vermez", () => {
  for (let maske = 0; maske < 2 ** PAYLASIMLAR.length; maske++) {
    const acik = Object.fromEntries(PAYLASIMLAR.map((k, i) => [k, maske & (1 << i) ? "on" : "off"]));
    const once = durum(iliski("active", acik));
    for (const k of PAYLASIMLAR) {
      if (acik[k] !== "on") continue;
      const sonra = durum(iliski("active", { ...acik, [k]: "off" }));
      for (const e of EYLEMLER) if (can(sonra, KOC, e, "ogr")) assert.ok(can(once, KOC, e, "ogr"), `${k} kapanınca ${e} açıldı`);
    }
  }
});

/* ---------------- Ayar yardımcıları ---------------- */

test("ayarı okumak ve değiştirmek kaynak ilişkiyi değiştirmez", () => {
  const r = iliski("active", paylasim("off"));
  const once = JSON.stringify(r);
  const r2 = withScope(r, "messages", "on");
  assert.equal(scopeState(r2, "messages"), "on");
  assert.equal(scopeState(r, "messages"), "off");
  assert.equal(JSON.stringify(r), once);
  assert.deepEqual({ ...r2, scopes: null }, { ...r, scopes: null });
});
