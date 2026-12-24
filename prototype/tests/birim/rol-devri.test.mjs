/**
 * Koçluktan ayrılan üyenin öğrencileri koçsuz kalamaz: rol değişikliği de çıkarma da, öğrencileri devralacak etkin bir
 * koç verilmeden uygulanmaz. Ekran düğmeyi kapatmayı unutsa bile kural geçerlidir.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { auditOf, coachInvites } = await src("state/selectors.ts");
const { rng, hashSeed } = await src("data/roster.ts");

const KURUM = "kavsak";
const suren = (s, koc) => s.orgStudents.filter((o) => o.coachId === koc && o.status !== "ended");
const uye = (s, id) => s.members.find((m) => m.id === id);
const AYRILMA = {
  "rol değişikliği": (ek) => ({ type: "member/role", id: "burak", role: "admin", ...ek }),
  "kurumdan çıkarma": (ek) => ({ type: "member/remove", id: "burak", ...ek }),
};

test("sentetik veride denemeler için uygun üyeler var", () => {
  assert.equal(suren(initialState, "burak").length, 24);
  assert.equal(uye(initialState, "esra").status, "suspended");
  assert.equal(uye(initialState, "gokhan").role, "admin");
});

for (const [ad, islem] of Object.entries(AYRILMA)) {
  test(`${ad}: 24 öğrencili koçta devir hedefi yoksa hiçbir şey değişmez`, () => {
    assert.equal(reducer(initialState, islem({})), initialState);
  });

  test(`${ad}: devir hedefi etkin bir başka koç olmalı`, () => {
    for (const transferTo of ["burak", "esra", "gokhan", "yok", "", "constructor"]) assert.equal(reducer(initialState, islem({ transferTo })), initialState, `hedef: "${transferTo}"`);
  });

  test(`${ad}: hedef verilince öğrenciler devredilir ve iki olay yazılır`, () => {
    const devredilen = suren(initialState, "burak").map((o) => o.id);
    const once = suren(initialState, "pinar").length;
    const s = reducer(initialState, islem({ transferTo: "pinar" }));
    assert.equal(suren(s, "burak").length, 0);
    assert.equal(suren(s, "pinar").length, once + 24);
    assert.ok(devredilen.every((id) => s.orgStudents.find((o) => o.id === id).coachId === "pinar"));
    const digerleri = (x) => x.orgStudents.filter((o) => !devredilen.includes(o.id));
    assert.deepEqual(digerleri(s), digerleri(initialState), "başka öğrenci etkilenmemeli");
    const yeni = auditOf(s, KURUM).slice(0, auditOf(s, KURUM).length - auditOf(initialState, KURUM).length);
    assert.equal(yeni.length, 2);
    assert.equal(yeni[1].action, "İlişki devredildi");
    assert.equal(yeni[1].target, "24 öğrenci · Burak Aydın → Pınar Ekinci");
    if (ad === "rol değişikliği") {
      assert.equal(uye(s, "burak").role, "admin");
      assert.equal(yeni[0].action, "Rol değiştirildi");
      assert.equal(yeni[0].target, "Burak Aydın · Koç → Yönetici");
    } else {
      assert.equal(uye(s, "burak"), undefined);
      assert.equal(yeni[0].action, "Üye kurumdan çıkarıldı");
    }
  });
}

test("sona ermiş ilişki devredilmez ve ayrılmayı engellemez", () => {
  const biten = { ...initialState, orgStudents: initialState.orgStudents.map((o) => (o.coachId === "burak" ? { ...o, status: "ended" } : o)) };
  const s = reducer(biten, AYRILMA["rol değişikliği"]({}));
  assert.equal(uye(s, "burak").role, "admin");
  assert.deepEqual(s.orgStudents, biten.orgStudents);
  assert.equal(s.audit.length, biten.audit.length + 1);
});

test("öğrencisi olmayan üyenin rolü devirsiz değişir ve devirsiz çıkarılır", () => {
  assert.equal(uye(reducer(initialState, { type: "member/role", id: "gokhan", role: "staff" }), "gokhan").role, "staff");
  assert.equal(uye(reducer(initialState, { type: "member/role", id: "gokhan", role: "coach" }), "gokhan").role, "coach");
  assert.equal(uye(reducer(initialState, { type: "member/remove", id: "gokhan" }), "gokhan"), undefined);
});

test("sahip bu işlemlerle çıkarılamaz, rolü değişmez ve kimse sahip yapılamaz", () => {
  for (const islem of [
    { type: "member/remove", id: "derya" },
    { type: "member/role", id: "derya", role: "admin" },
    { type: "member/role", id: "gokhan", role: "owner" },
    { type: "member/role", id: "gokhan", role: "admin" },
    { type: "member/role", id: "yok", role: "coach" },
    { type: "member/remove", id: "yok" },
  ])
    assert.equal(reducer(initialState, islem), initialState, JSON.stringify(islem));
});

test("öğrenci yalnızca etkin bir koça atanır", () => {
  const ogrenci = suren(initialState, "tolga")[0];
  for (const coachId of ["gokhan", "esra", "yok", "tolga"]) assert.equal(reducer(initialState, { type: "orgStudent/reassign", id: ogrenci.id, coachId }), initialState, coachId);
  assert.equal(reducer(initialState, { type: "orgStudent/reassign", id: "yok", coachId: "pinar" }), initialState);
  assert.equal(reducer(initialState, { type: "orgStudent/reassign", id: ogrenci.id, coachId: "pinar" }).orgStudents.find((o) => o.id === ogrenci.id).coachId, "pinar");
});

test("ayrılan koçun bekleyen öğrenci davetleri devralan koça geçer; devralan yoksa koç sonra atanır", () => {
  const davet = (s, id) => s.orgInvitations.find((i) => i.id === id);
  assert.equal(davet(initialState, "oinv-1").coachId, "pinar");
  for (const [ad, islem] of [["rol değişikliği", { type: "member/role", id: "pinar", role: "admin", transferTo: "hande" }], ["çıkarma", { type: "member/remove", id: "pinar", transferTo: "hande" }]]) {
    const s = reducer(initialState, islem);
    assert.equal(davet(s, "oinv-1").coachId, "hande", ad);
    for (const i of initialState.orgInvitations) if (i.coachId !== "pinar") assert.equal(davet(s, i.id), i, `${ad}: ${i.id} değişmemeli`);
  }
  const ogrencisiz = { ...initialState, orgStudents: initialState.orgStudents.filter((o) => o.coachId !== "pinar") };
  assert.equal(davet(reducer(ogrencisiz, { type: "member/remove", id: "pinar" }), "oinv-1").coachId, null);
  assert.equal(davet(reducer(initialState, { type: "member/remove", id: "pinar" }), "oinv-1").coachId, "pinar", "uygulanmayan işlem daveti de değiştirmez");
  // Koçun kendi panelinden gönderdiği, henüz sonuçlanmamış davetler de onunla birlikte devrolur.
  const kendi = (s) => s.coachInvitations.map((i) => [i.status, i.coachId]);
  const acik = initialState.coachInvitations.filter((i) => i.status === "pending" || i.status === "expired").length;
  assert.ok(acik > 0 && acik < initialState.coachInvitations.length, "örnekte açık ve sonuçlanmış davet olmalı");
  const burakli = reducer(initialState, { type: "member/remove", id: "burak", transferTo: "hande" });
  assert.equal(kendi(burakli).filter(([, k]) => k === "hande").length, acik);
  assert.ok(kendi(burakli).every(([status, k]) => (status === "pending" || status === "expired") === (k === "hande")));
  assert.deepEqual(kendi(reducer(initialState, { type: "member/remove", id: "pinar", transferTo: "hande" })), kendi(initialState), "başka koçun ayrılması bu davetleri etkilemez");
  // Devredilen davet eski koçun listesinde kalmaz: davet edilenin adı ve e-postası artık devralan koçundur.
  assert.equal(coachInvites(initialState, "burak").length, initialState.coachInvitations.length);
  assert.equal(coachInvites(burakli, "burak").length, initialState.coachInvitations.length - acik);
  assert.ok(coachInvites(burakli, "burak").every((i) => i.status !== "pending" && i.status !== "expired"));
  assert.equal(coachInvites(burakli, "hande").length, acik);
});

// Askıya alma bilerek dışarıdadır: acil bir önlem olduğu için devir istemez; öğrenciler koç atanana dek "koçsuz" listesindedir.
test("rastgele 3.000 işlemden sonra da rol değişikliği ve çıkarma hiçbir öğrenciyi koçsuz bırakmaz", () => {
  const r = rng(hashSeed("rol-devri"));
  const sec = (xs) => xs[Math.floor(r() * xs.length)];
  const kimler = [...initialState.members.map((m) => m.id), "yok"];
  const koclu = new Set(initialState.orgStudents.filter((o) => o.coachId !== null).map((o) => o.id));
  let uygulanan = 0;
  for (let tur = 0; tur < 60; tur++) {
    let s = initialState;
    for (let i = 0; i < 50; i++) {
      const transferTo = r() < 0.6 ? sec(kimler) : undefined;
      const islem = sec([
        { type: "member/role", id: sec(kimler), role: sec(["admin", "coach", "staff", "owner"]), transferTo },
        { type: "member/remove", id: sec(kimler), transferTo },
        { type: "member/suspend", id: sec(kimler), suspended: r() < 0.5 },
        { type: "orgStudent/reassign", id: sec(s.orgStudents).id, coachId: sec(kimler) },
      ]);
      const yeni = reducer(s, islem);
      if (yeni !== s) uygulanan++;
      s = yeni;
      for (const o of s.orgStudents) {
        if (o.status === "ended" || !koclu.has(o.id)) continue;
        assert.equal(uye(s, o.coachId)?.role, "coach", `${JSON.stringify(islem)} sonrası ${o.id} → ${o.coachId}`);
      }
      for (const i of s.orgInvitations) if (i.coachId) assert.equal(uye(s, i.coachId)?.role, "coach", `${JSON.stringify(islem)} sonrası ${i.id} daveti → ${i.coachId}`);
      assert.ok(s.members.some((m) => m.role === "owner"), "kurum sahipsiz kalmamalı");
    }
  }
  assert.ok(uygulanan > 500, `yalnızca ${uygulanan} işlem uygulandı`);
});
