/**
 * Kurumun denetim kaydı yalnızca kurumun kendi olaylarını gösterir. Aynı koçun bağımsız (kurum dışı) öğrencisinde
 * yapılan işlem, o ilişkinin sahibine yazılır. Kayıtta teknik anahtar değil, okunur ad bulunur.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PAYLASIMLAR, iliskiyiDegistir, paylasim, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { CURRENT_WEEK, auditOf } = await src("state/selectors.ts");
const { SCOPE_META } = await src("data/scopes.ts");
const { DEMO_TODAY } = await src("lib/dates.ts");

const KURUM = "kavsak";
const BAGIMSIZ = "burak-solo";
const ILISKI = "rel-elif-burak";
const taslak = { ...initialState.tasks.find((t) => t.studentId === "elif" && t.source === "coach"), id: "taslak-1", status: "bekliyor", draft: true, date: DEMO_TODAY, review: undefined, removedAt: undefined };

/** Elif'in koçu aynı, ama ilişki `orgId` hesabına ait; planda atanmayı bekleyen bir taslak var. */
const kur = (orgId, yama = {}) => {
  const s = iliskiyiDegistir(initialState, ILISKI, { orgId, ...yama });
  return { ...s, tasks: [...s.tasks, taslak] };
};

const ISLEMLER = {
  "paylaşımı kapatma": { type: "scope/set", relationshipId: ILISKI, scope: "progress.read", value: "off", requiresGuardian: true, actor: "Elif Aksoy (öğrenci)" },
  "paylaşımı açma isteği": { type: "scope/set", relationshipId: ILISKI, scope: "reflections.read", value: "on", requiresGuardian: true, actor: "Elif Aksoy (öğrenci)" },
  "taslakları atama": { type: "task/assignDrafts", studentId: "elif", week: CURRENT_WEEK },
  "dosyadan program": { type: "task/import", studentId: "elif", removeIds: [], tasks: [{ ...taslak, id: "dosyadan-1", draft: false }], kind: "xlsx", assigned: 1 },
  "veli onayı": { type: "approval/resolve", id: "ap-1", approve: true },
  "koçun koçluğu bitirmesi": { type: "relationship/coachEnd", relationshipId: ILISKI, reason: "tamamlandi" },
  "öğrencinin koçluğu bitirmesi": { type: "relationship/end", relationshipId: ILISKI },
  "koç değiştirme": { type: "coachChange/auto", relationshipId: ILISKI, toCoachId: "volkan", toCoachName: "Örnek Koç", studentFirstName: "Elif", minor: false, reason: "ders" },
};

for (const [ad, islem] of Object.entries(ISLEMLER)) {
  test(`${ad}: kurum ilişkisinde kurumun kaydına bir olay eklenir`, () => {
    const once = kur(KURUM);
    const sonra = reducer(once, islem);
    assert.equal(auditOf(sonra, KURUM).length, auditOf(once, KURUM).length + 1);
    assert.equal(sonra.audit.length, once.audit.length + 1);
  });

  test(`${ad}: bağımsız ilişkide olay koçun kendi kaydına yazılır, kurumun kaydı değişmez`, () => {
    const once = kur(BAGIMSIZ);
    const sonra = reducer(once, islem);
    assert.deepEqual(auditOf(sonra, KURUM), auditOf(once, KURUM));
    assert.equal(auditOf(sonra, BAGIMSIZ).length, auditOf(once, BAGIMSIZ).length + 1, "olay kaybolmamalı");
    assert.equal(sonra.audit.length, once.audit.length + 1);
  });
}

test("koçluğun bitişi kimin bitirdiğiyle yazılır", () => {
  const olay = (islem) => {
    const { id, at, ...gerisi } = reducer(kur(KURUM), islem).audit[0];
    assert.ok(id && at);
    return gerisi;
  };
  const ortak = { orgId: KURUM, category: "iliski", result: "basarili" };
  assert.deepEqual(olay(ISLEMLER["koçun koçluğu bitirmesi"]), { ...ortak, actor: "Burak Aydın", action: "İlişki koç tarafından bitirildi", target: "Elif Aksoy" });
  for (const ad of ["öğrencinin koçluğu bitirmesi", "koç değiştirme"]) assert.deepEqual(olay(ISLEMLER[ad]), { ...ortak, actor: "Elif Aksoy", action: "İlişki öğrenci tarafından bitirildi", target: "Burak Aydın" }, ad);
});

test("bitiş nedeni ve notu yalnızca koçluk kaydında durur; kurumun gördüğü hiçbir veri bunlara göre değişmez", async () => {
  const { END_REASONS } = await src("state/relationship-end.ts");
  const bitir = (girdi) => reducer(kur(KURUM), { ...ISLEMLER["koçun koçluğu bitirmesi"], ...girdi });
  /** Koçluk kaydı dışındaki bütün durum. Olay zamanı saate bağlıdır, karşılaştırılmaz. */
  const gerisi = ({ relationships: _, audit, ...s }) => ({ ...s, audit: audit.map(({ at: _at, ...e }) => e) });
  const temel = gerisi(bitir({}));
  const girdiler = [...END_REASONS.map((r) => ({ reason: r.value, note: "Çok özel bir açıklama" })), { reason: "program" }];
  for (const girdi of girdiler) {
    const sonra = bitir(girdi);
    const kayit = sonra.relationships.find((r) => r.id === ILISKI);
    assert.deepEqual([kayit.endReason, kayit.endNote], [girdi.reason, girdi.note], "karşı örnek: neden kayda yazıldı");
    assert.deepEqual(gerisi(sonra), temel, girdi.reason);
  }
  assert.equal(girdiler.length, 6);
});

test("velinin reddi tek olay yazar: koçluğun bitişi ayrıca yazılmaz", () => {
  const onay = { ...initialState.approvals[0], id: "ap-baslama", kind: "relationship_activation", status: "pending", relationshipId: ILISKI, scope: undefined };
  const once = { ...kur(KURUM, { status: "pending_guardian" }), approvals: [onay] };
  const sonra = reducer(once, { type: "approval/resolve", id: "ap-baslama", approve: false });
  assert.equal(sonra.relationships.find((r) => r.id === ILISKI).status, "ended", "karşı örnek");
  assert.deepEqual(sonra.audit.slice(0, -once.audit.length).map((e) => e.action), ["Veli onayı reddedildi"]);
});

test("ilişkisi belli olmayan onayın olayı hiçbir hesabın kaydına yazılmaz", () => {
  const iliskisiz = { ...initialState, approvals: [{ ...initialState.approvals[0], id: "ap-iliskisiz", status: "pending", relationshipId: undefined, scope: undefined }] };
  const sonra = reducer(iliskisiz, { type: "approval/resolve", id: "ap-iliskisiz", approve: true });
  assert.equal(sonra.approvals[0].status, "approved");
  assert.deepEqual(sonra.audit, iliskisiz.audit);
});

test("kurumun listesindeki başlangıç günü, koçun ve öğrencinin gördüğü günle aynıdır", () => {
  const kocluklar = initialState.relationships.filter((r) => r.orgId === "kavsak");
  assert.ok(kocluklar.length > 20 && new Set(kocluklar.map((r) => r.since)).size > 3, `${kocluklar.length} koçluk`);
  for (const r of kocluklar) {
    const { coachId, since, status } = initialState.orgStudents.find((s) => s.id === r.studentId);
    assert.deepEqual({ coachId, since, status }, { coachId: r.coachId, since: r.since, status: r.status }, r.studentId);
  }
});

test("kurumun kendi işlemleri kurumun kaydına yazılır", () => {
  const davet = { id: "inv-1", email: "deneme@example.com", displayName: "Deneme Kişi", kind: "member", role: "staff", status: "pending", sentAt: "2026-12-09T09:00:00.000Z", expiresAt: "2026-12-16T09:00:00.000Z", invitedBy: "Derya Şen" };
  const ogrenci = initialState.orgStudents.find((s) => s.coachId === "tolga" && s.status === "active");
  for (const islem of [
    { type: "invitation/add", invitation: davet },
    { type: "orgInvitation/add", invitation: { ...davet, id: "inv-2", kind: "student" } },
    { type: "orgStudent/reassign", id: ogrenci.id, coachId: "pinar" },
    { type: "orgSettings/patch", patch: { weeklyDigest: false } },
    { type: "retention/setCoachNoteDays", days: 180, actor: "Derya Şen" },
    { type: "retention/purge", ids: ["ret-1"], actor: "Derya Şen" },
  ]) {
    const sonra = reducer(initialState, islem);
    assert.equal(auditOf(sonra, KURUM).length, auditOf(initialState, KURUM).length + 1, islem.type);
  }
});

test("kayıtta paylaşımların teknik anahtarı değil adı yazar", () => {
  // Nokta içeren anahtarlar her yerde aranır; "messages" ayrıca tek başına hedef olamaz.
  const ham = (metin) => PAYLASIMLAR.some((k) => (k.includes(".") ? metin.includes(k) : metin === k || metin.startsWith(`${k} ·`)));
  for (const e of initialState.audit) assert.ok(!ham(e.target), `örnek kayıt ${e.id}: ${e.target}`);
  const acik = kur(KURUM, { scopes: paylasim("on") });
  const kapali = kur(KURUM, { scopes: paylasim("off") });
  let denenen = 0;
  for (const scope of PAYLASIMLAR.filter((k) => !SCOPE_META[k].required && !SCOPE_META[k].unavailable)) {
    for (const [durum, value] of [[acik, "off"], [kapali, "on"]]) {
      const sonra = reducer(durum, { type: "scope/set", relationshipId: ILISKI, scope, value, requiresGuardian: true, actor: "Elif Aksoy (öğrenci)" });
      assert.ok(sonra.audit[0].target.includes(SCOPE_META[scope].label), `${scope} ${value}: ${sonra.audit[0].target}`);
      assert.ok(!ham(sonra.audit[0].target), sonra.audit[0].target);
      if (value === "on") {
        const onay = sonra.approvals.find((a) => a.status === "pending" && a.scope === scope && a.id !== "ap-1");
        assert.ok(!ham(onay.title) && !ham(onay.detail), `${onay.title} / ${onay.detail}`);
      }
      denenen++;
    }
  }
  assert.equal(denenen, 14);
});

test("kurum ayarı değişince kayıtta yalnızca değişen ayarların adı yazar", () => {
  const ayar = initialState.orgSettings;
  const farkli = (v) => (typeof v === "string" ? `${v} 2` : typeof v === "boolean" ? !v : typeof v === "number" ? v + 1 : Array.isArray(v) ? v.slice(1) : {});
  for (const anahtar of Object.keys(ayar)) {
    const sonra = reducer(initialState, { type: "orgSettings/patch", patch: { ...ayar, [anahtar]: farkli(ayar[anahtar]) } });
    const hedef = sonra.audit[0].target;
    assert.equal(sonra.audit.length, initialState.audit.length + 1, anahtar);
    assert.ok(hedef && !hedef.includes(anahtar) && !hedef.includes(","), `${anahtar}: ${hedef}`);
  }
  assert.equal(reducer(initialState, { type: "orgSettings/patch", patch: { ...ayar } }), initialState, "değişiklik yoksa kayıt da yok");
});

test("atanacak taslak yoksa olay da yazılmaz", () => {
  const bos = { ...initialState, tasks: initialState.tasks.filter((t) => !(t.studentId === "elif" && t.draft)) };
  assert.equal(reducer(bos, ISLEMLER["taslakları atama"]), bos);
  // Seçim bekleyen taslak atanmaz; yalnızca o varsa da olay yazılmaz.
  const secimBekleyen = { ...bos, tasks: [...bos.tasks, { ...taslak, review: ["Ders"] }] };
  assert.equal(reducer(secimBekleyen, ISLEMLER["taslakları atama"]), secimBekleyen);
});

test("her olayın bir sahibi ve benzersiz kimliği var", () => {
  let s = kur(KURUM);
  for (const islem of Object.values(ISLEMLER)) s = reducer(s, islem);
  s = reducer(s, { type: "member/role", id: "burak", role: "admin", transferTo: "pinar" });
  assert.ok(s.audit.every((e) => typeof e.orgId === "string" && e.orgId));
  assert.equal(new Set(s.audit.map((e) => e.id)).size, s.audit.length);
});
