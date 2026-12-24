/**
 * Kurum raporunda gizlenen bir grup, görünen rakamlardan hesaplanamaz.
 *
 * Saldırı denemesi: ekranda yayımlanan bütün gruplar (kurum geneli, sınıflar, alanlar, sınıf × alan) bir doğrusal
 * denklem sistemi olarak kurulur; bilinmeyenler hücrelerin toplamlarıdır. Bir grubun toplamı bütün çözümlerde aynıysa
 * o grup açığa çıkmıştır. Çözümlerin serbest yönleri (boş uzay) burada bağımsız olarak hesaplanır; uygulamadaki
 * gizleme kodu kullanılmaz.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./_ortak.mjs";

const { initialState } = await src("state/reducer.ts");
const { orgMetrics, orgReport, GRADE_ORDER, FIELD_ORDER } = await src("state/org-report.ts");
const { hashSeed, rng } = await src("data/roster.ts");

const SIFIRA_YAKIN = 1e-7;

/** A·x = 0 denkleminin çözüm yönleri (tam indirgenmiş satır biçiminden). */
function bosUzay(satirlar, sutun) {
  const a = satirlar.map((s) => [...s]);
  const pivotlar = [];
  for (let c = 0, r = 0; c < sutun && r < a.length; c++) {
    let p = r;
    for (let i = r + 1; i < a.length; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    if (Math.abs(a[p][c]) < SIFIRA_YAKIN) continue;
    [a[r], a[p]] = [a[p], a[r]];
    const bol = a[r][c];
    a[r] = a[r].map((x) => x / bol);
    for (let i = 0; i < a.length; i++) if (i !== r && a[i][c]) { const k = a[i][c]; a[i] = a[i].map((x, j) => x - k * a[r][j]); }
    pivotlar.push(c);
    r++;
  }
  return Array.from({ length: sutun }, (_, c) => c)
    .filter((c) => !pivotlar.includes(c))
    .map((serbest) => {
      const v = Array(sutun).fill(0);
      v[serbest] = 1;
      pivotlar.forEach((c, r) => (v[c] = -a[r][serbest]));
      return v;
    });
}

/** Rapordaki gruplar, hücreler üzerinden: hangi hücreleri kapsadığı ve yayımlanıp yayımlanmadığı. */
function coz(liste, rapor) {
  const hucreler = rapor.byBoth.map((g) => ({ g, n: liste.filter((m) => m.grade === g.grade && m.field === g.field).length }));
  const kapsam = (g) => hucreler.map((h) => ((g.grade === null || h.g.grade === g.grade) && (g.field === null || h.g.field === g.field) ? 1 : 0));
  const gruplar = [rapor.total, ...rapor.byGrade, ...rapor.byField, ...rapor.byBoth].map((g) => ({ g, kapsam: kapsam(g), n: kapsam(g).reduce((s, x, i) => s + x * hucreler[i].n, 0) }));
  const yonler = bosUzay(gruplar.filter((x) => x.g.stats).map((x) => x.kapsam), hucreler.length);
  const belli = (vektor) => yonler.every((y) => Math.abs(y.reduce((s, x, i) => s + x * vektor[i], 0)) < SIFIRA_YAKIN);
  return { hucreler, gruplar, belli };
}

/** Görünen rakamlardan hesaplanabilen gizli gruplar ve `min` kişiden küçük birleşimler. */
function aciklar(liste, rapor, min) {
  const { hucreler, gruplar, belli } = coz(liste, rapor);
  const cikan = gruplar.filter((x) => !x.g.stats && belli(x.kapsam)).map((x) => `gizli ${x.g.key} (${x.n})`);
  const kucuk = hucreler.map((h, i) => ({ i, n: h.n })).filter((h) => h.n < min);
  const gez = (bas, vektor, n, ad) => {
    for (let k = bas; k < kucuk.length; k++) {
      if (n + kucuk[k].n >= min) continue;
      const v = vektor.map((x, i) => (i === kucuk[k].i ? 1 : x));
      const yeniAd = [...ad, hucreler[kucuk[k].i].g.key];
      if (belli(v)) cikan.push(`${yeniAd.join(" + ")} (${n + kucuk[k].n})`);
      gez(k + 1, v, n + kucuk[k].n, yeniAd);
    }
  };
  gez(0, hucreler.map(() => 0), 0, []);
  return cikan;
}

const MIN = initialState.orgSettings.reportMinGroup;
const ornek = (donem) => orgMetrics(initialState.orgStudents, donem);
const yalnizKucukGizli = (rapor, liste, min) => {
  const { gruplar } = coz(liste, rapor);
  const acik = new Map(gruplar.map((x) => [x.g.key, x.n >= min ? { n: x.n } : null]));
  const cevir = (g) => ({ ...g, stats: acik.get(g.key) });
  return { total: cevir(rapor.total), byGrade: rapor.byGrade.map(cevir), byField: rapor.byField.map(cevir), byBoth: rapor.byBoth.map(cevir) };
};

test("denemenin kendisi çalışıyor: yalnızca küçük gruplar gizlenseydi bunlar çıkarılabilirdi", () => {
  const liste = ornek("week");
  const eski = aciklar(liste, yalnizKucukGizli(orgReport(liste, MIN), liste, MIN), MIN);
  assert.ok(eski.length > 0);
  assert.ok(eski.some((x) => x.includes("+")), "birleşik küçük gruplar da aranmalı");
});

for (const donem of ["week", "month"]) {
  test(`örnek kurumda gizli hiçbir grup hesaplanamaz (${donem})`, () => {
    const liste = ornek(donem);
    assert.deepEqual(aciklar(liste, orgReport(liste, MIN), MIN), []);
  });
}

test("gizleme raporu boşaltmaz: örnek kurumda sınıf ve alan toplamları ile en büyük gruplar görünür", () => {
  const rapor = orgReport(ornek("week"), MIN);
  assert.ok(rapor.total.stats && rapor.byGrade.every((g) => g.stats) && rapor.byField.every((g) => g.stats));
  assert.deepEqual(rapor.byBoth.filter((g) => g.stats).map((g) => g.key), ["11|SAY", "12|SAY", "12|EA", "Mezun|SAY"]);
});

test("görünen grubun sayıları doğrudur; gizli grupta hiçbir sayı yoktur", () => {
  const liste = ornek("week");
  const rapor = orgReport(liste, MIN);
  const { gruplar } = coz(liste, rapor);
  for (const { g, n } of gruplar) {
    assert.deepEqual(Object.keys(g).sort(), ["field", "grade", "key", "stats"]);
    if (!g.stats) continue;
    const xs = liste.filter((m) => (g.grade === null || m.grade === g.grade) && (g.field === null || m.field === g.field));
    assert.equal(g.stats.n, n);
    assert.ok(n >= MIN);
    assert.ok(Math.abs(g.stats.completion - xs.reduce((s, x) => s + x.completion, 0) / n) < 1e-9);
    assert.equal(g.stats.active, xs.filter((x) => x.active).length / n);
    assert.equal(g.stats.exam, xs.filter((x) => x.examTaken).length / n);
    assert.ok(Math.abs(g.stats.tyt - xs.reduce((s, x) => s + x.tytChange, 0) / n) < 1e-9);
  }
});

test("400 rastgele kurumda gizli hiçbir grup hesaplanamaz ve gereksiz gizleme yapılmaz", () => {
  const r = rng(hashSeed("rapor-gizleme"));
  let gizli = 0;
  let acik = 0;
  for (let k = 0; k < 400; k++) {
    const min = 3 + Math.floor(r() * 4);
    const enCok = [4, 8, 20][Math.floor(r() * 3)];
    const liste = [];
    for (const grade of GRADE_ORDER.slice(0, 1 + Math.floor(r() * GRADE_ORDER.length)))
      for (const field of FIELD_ORDER.slice(0, 1 + Math.floor(r() * FIELD_ORDER.length))) {
        const n = r() < 0.2 ? 0 : 1 + Math.floor(r() * enCok);
        for (let i = 0; i < n; i++) liste.push({ grade, field, completion: r(), active: r() < 0.5, examTaken: r() < 0.5, tytChange: r() });
      }
    const rapor = orgReport(liste, min);
    if (liste.length < min) {
      assert.ok([rapor.total, ...rapor.byGrade, ...rapor.byField, ...rapor.byBoth].every((g) => !g.stats), "çok küçük kurumda hiçbir grup görünmez");
      continue;
    }
    assert.ok(rapor.total.stats, "kurum geneli görünür");
    assert.deepEqual(aciklar(liste, rapor, min), [], `tablo ${k}`);
    // Gereksiz gizleme yok: gizli kalan büyük bir grup tek başına açılsaydı küçük bir grup hesaplanabilirdi.
    const { gruplar } = coz(liste, rapor);
    for (const { g, n } of gruplar) {
      if (g.stats) { acik++; continue; }
      gizli++;
      if (n < min) continue;
      const acilmis = (x) => (x.key === g.key ? { ...x, stats: { n } } : x);
      const deneme = { total: rapor.total, byGrade: rapor.byGrade.map(acilmis), byField: rapor.byField.map(acilmis), byBoth: rapor.byBoth.map(acilmis) };
      assert.ok(aciklar(liste, deneme, min).some((x) => x.includes("(")), `tablo ${k}: ${g.key} gereksiz gizli`);
    }
  }
  assert.ok(gizli > 500 && acik > 500, `gizli ${gizli}, açık ${acik}`);
});
