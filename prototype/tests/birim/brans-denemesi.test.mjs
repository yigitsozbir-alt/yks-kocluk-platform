/**
 * Branş denemesi tek dersin denemesidir. Genel netlere, ortalamalara, "Net düşüşü" işaretine ve hedef kartına girmez;
 * kendi dersinde ayrı değerlendirilir. Alanı olmayan (eski) kayıt tam deneme sayılır ve hiçbir neti değişmez.
 * Türü yanlış kaydedilen deneme, silinmeden öteki türe çevrilir; çevirirken hiçbir sonuç kaybolmaz.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { DEMO_COACH, DEMO_STUDENT, canConvertExam, examsFrom } = await src("state/access.ts");
const sec = await src("state/selectors.ts");
const { coachRows } = await src("state/coach-rows.ts");
const { EXAM_SECTIONS, asBranch, asFull, branchSection, onlySubject, totalNet } = await src("data/exam-defs.ts");
const { addDays } = await src("lib/dates.ts");

const son = (d, y, b) => ({ d, y, b });
const deneme = (id, sections, yama = {}) => ({ id, studentId: "elif", type: "TYT", name: `Sentetik ${id}`, date: "2026-12-07", sections, enteredBy: "self", ...yama });
const brans = (id, sections, yama = {}) => deneme(id, sections, { coverage: "brans", ...yama });
const MAT = { mat: son(32, 3, 5) }; // 31,25 net
const ekle = (durum, ...liste) => liste.reduce((s, exam) => reducer(s, { type: "exam/add", exam }), durum);
const ELIF = { id: "elif", lastActivity: "2026-12-08T10:00:00+03:00" };

/** Genel netleri gösteren bütün ekranların okuduğu değerler. */
const genel = (s) => ({
  ogrenci: ["TYT", "AYT", "YDT", undefined].map((t) => sec.visibleExams(s, DEMO_STUDENT, "elif", t)),
  koc: ["TYT", "AYT", "YDT", undefined].map((t) => sec.visibleExams(s, DEMO_COACH, "elif", t)),
  hedefVeVeli: ["TYT", "AYT", "YDT"].map((t) => sec.examsOf(s, "elif", t)),
  ozet: sec.examSummary(sec.visibleExams(s, DEMO_STUDENT, "elif", "TYT")),
  isaretler: sec.riskFlags(s, DEMO_COACH, ELIF),
});

test("branş denemesi hiçbir genel neti, ortalamayı ve işareti değiştirmez", () => {
  const once = genel(initialState);
  const durum = ekle(initialState, brans("b1", MAT), brans("b2", { tur: son(10, 20, 10) }), brans("b3", { fiz: son(2, 8, 4) }, { type: "AYT" }));
  assert.deepEqual(genel(durum), once);
  const tyt = sec.visibleExams(durum, DEMO_STUDENT, "elif", "TYT").map((e) => totalNet(e.sections));
  assert.deepEqual([tyt.length, tyt.at(-1), once.ozet.delta, tyt.slice(-3).reduce((a, b) => a + b, 0) / 3], [7, 83.75, 3.75, 80]);
  assert.equal(once.isaretler.some((f) => f.kind === "netDrop"), false);
  // Kayıt yine de eksiksiz durur.
  assert.deepEqual(durum.exams.slice(0, initialState.exams.length), initialState.exams);
  assert.deepEqual(durum.exams.slice(-3).map((e) => e.id), ["b1", "b2", "b3"]);
});

test("koçun listesindeki satır branş denemesinden sonra aynı kalır", () => {
  const satir = (s) => coachRows(s).find((r) => r.s.id === "elif");
  assert.deepEqual([satir(initialState).lastNet, satir(initialState).delta], [83.75, 3.75]);
  assert.deepEqual(satir(ekle(initialState, brans("b1", MAT))), satir(initialState));
});

test("branş bölümü her dersi kendi içinde özetler: son net, en yüksek, son 3 ortalama", () => {
  const durum = ekle(
    initialState,
    brans("m4", { mat: son(33, 7, 0) }, { date: "2026-12-06" }), // 31,25; kayıt sırası değil tarih sırası geçerlidir
    brans("m1", { mat: son(20, 0, 20) }, { date: "2026-11-01" }), // 20
    brans("m2", { mat: son(31, 4, 5) }, { date: "2026-11-15" }), // 30
    brans("m3", { mat: son(30, 5, 5) }, { date: "2026-11-29" }), // 28,75
    brans("t1", { tur: son(35, 4, 1) }), // 34
    brans("a1", { mat: son(12, 4, 24) }, { type: "AYT" }), // 11; AYT Matematik ayrı derstir
  );
  const ozet = (tip) => sec.branchSummary(durum, DEMO_STUDENT, "elif", tip).map((g) => ({ ders: g.section.label, kayitlar: g.exams.map((e) => e.id), son: g.last, enYuksek: g.best, ortalama: g.avg3 }));
  assert.deepEqual(ozet("TYT"), [
    { ders: "Türkçe", kayitlar: ["t1"], son: 34, enYuksek: 34, ortalama: 34 },
    { ders: "Temel Matematik", kayitlar: ["m1", "m2", "m3", "m4"], son: 31.25, enYuksek: 31.25, ortalama: 30 },
  ]);
  assert.deepEqual(ozet("AYT"), [{ ders: "Matematik", kayitlar: ["a1"], son: 11, enYuksek: 11, ortalama: 11 }]);
  assert.deepEqual(ozet("YDT"), []);
  assert.deepEqual(sec.branchSummary(initialState, DEMO_STUDENT, "elif", "TYT"), []);
});

test("geçerli branş kaydı alınır: doğru + yanlış + boş soru sayısına eşittir", () => {
  for (const type of ["TYT", "AYT"]) {
    for (const s of EXAM_SECTIONS[type]) {
      for (const r of [son(s.questions, 0, 0), son(0, s.questions, 0), son(0, 0, s.questions), son(s.questions - 3, 2, 1)]) {
        const kayit = brans("b", { [s.key]: r }, { type });
        assert.equal(branchSection(kayit)?.key, s.key);
        assert.equal(ekle(initialState, kayit).exams.at(-1), kayit, `${type} ${s.label}`);
      }
    }
  }
});

const GECERSIZ = {
  "soru sayısından bir fazla": brans("b", { mat: son(38, 3, -1) }),
  "toplamı bir fazla": brans("b", { mat: son(38, 3, 0) }),
  "toplamı bir eksik": brans("b", { mat: son(32, 3, 4) }),
  "iki dersli": brans("b", { ...MAT, tur: son(30, 5, 5) }),
  "derssiz": brans("b", {}),
  "başka sınavın dersi": brans("b", { fiz: son(10, 2, 2) }),
  "bilinmeyen ders": brans("b", { toString: son(10, 2, 2) }),
  "eksi doğru": brans("b", { mat: son(-1, 1, 40) }),
  "kesirli": brans("b", { mat: son(31.5, 3.5, 5) }),
  "sayı olmayan": brans("b", { mat: son(NaN, 3, 5) }),
  "metin": brans("b", { mat: son("32", "3", "5") }),
  "sonucu boş": brans("b", { mat: undefined }),
  "YDT": brans("b", { ydl: son(60, 10, 10) }, { type: "YDT" }),
  "bilinmeyen sınav türü": brans("b", MAT, { type: "BASKA" }),
  "sonuç alanı olmayan": brans("b", undefined),
};
for (const [ad, exam] of Object.entries(GECERSIZ)) {
  test(`geçersiz branş kaydı alınmaz: ${ad}`, () => {
    assert.equal(branchSection(exam), null);
    assert.equal(ekle(initialState, exam), initialState);
  });
}

test("tam denemeye yeni kural gelmez; alanı olmayan tek dersli kayıt tam sayılır", () => {
  const eski = deneme("e1", MAT);
  for (const kayit of [eski, { ...eski, coverage: "tam" }, { ...eski, coverage: "bilinmeyen" }]) {
    const durum = ekle(initialState, kayit);
    assert.equal(sec.visibleExams(durum, DEMO_STUDENT, "elif", "TYT").at(-1), kayit, String(kayit.coverage));
    assert.deepEqual(sec.branchSummary(durum, DEMO_STUDENT, "elif", "TYT"), []);
  }
  assert.equal(sec.examSummary(sec.visibleExams(ekle(initialState, eski), DEMO_STUDENT, "elif", "TYT")).lastNet, 31.25);
  // YDT tek testtir ve tam denemedir.
  const ydt = deneme("y1", { ydl: son(60, 8, 12) }, { type: "YDT" });
  assert.equal(sec.visibleExams(ekle(initialState, ydt), DEMO_STUDENT, "elif", "YDT").at(-1), ydt);
});

test("branş kaydı silinir ve geri alınır; tam denemeler etkilenmez", () => {
  const durum = ekle(initialState, brans("b1", MAT), brans("b2", MAT));
  const kayitlar = (s) => sec.branchSummary(s, DEMO_STUDENT, "elif", "TYT").flatMap((g) => g.exams.map((e) => e.id));
  const silindi = reducer(durum, { type: "exam/delete", id: "b1" });
  assert.deepEqual(kayitlar(silindi), ["b2"]);
  assert.deepEqual(genel(silindi), genel(initialState));
  assert.deepEqual(kayitlar(reducer(silindi, { type: "exam/restore", id: "b1" })), ["b1", "b2"]);
  assert.deepEqual(kayitlar(reducer(silindi, { type: "exam/delete", id: "b2" })), []);
});

test("koçun izin ve tarih kuralı branşta da geçerlidir", () => {
  const acik = iliskiyiDegistir(initialState, "rel-elif-burak", { scopes: { "exams.write": "on" } });
  const from = examsFrom(acik, DEMO_COACH, "elif");
  assert.ok(from, "koçluğun başlangıç günü bilinmeli");
  const kocun = (date) => brans("k1", MAT, { enteredBy: "coach", date });
  assert.equal(ekle(acik, kocun(from)).exams.length, acik.exams.length + 1);
  assert.equal(ekle(acik, kocun(addDays(from, -1))), acik, "koçluktan önceki gün");
  assert.equal(ekle(initialState, kocun(from)), initialState, "deneme girme izni yok");
  // Öğrencinin koçluktan önceki branşını koç görmez; öğrenci görür.
  const eski = ekle(acik, brans("e1", MAT, { date: addDays(from, -1) }), brans("e2", MAT, { date: from }));
  const goren = (bakan) => sec.branchSummary(eski, bakan, "elif", "TYT").flatMap((g) => g.exams.map((e) => e.id));
  assert.deepEqual([goren(DEMO_COACH), goren(DEMO_STUDENT)], [["e2"], ["e1", "e2"]]);
  const kapali = iliskiyiDegistir(eski, "rel-elif-burak", { scopes: { "exams.read": "off", "history.past_exams": "off" } });
  assert.deepEqual(sec.branchSummary(kapali, DEMO_COACH, "elif", "TYT"), []);
});

test("yalnızca branşı olan öğrencinin tam denemesi yoktur, branşı görünür", () => {
  const durum = ekle({ ...initialState, exams: [] }, brans("b1", MAT));
  assert.deepEqual(sec.visibleExams(durum, DEMO_STUDENT, "elif", "TYT"), []);
  assert.deepEqual(sec.examSummary(sec.visibleExams(durum, DEMO_COACH, "elif")), { last: null, lastNet: null, delta: null });
  assert.equal(sec.branchSummary(durum, DEMO_STUDENT, "elif", "TYT").length, 1);
});

// ---------------------------------------------------------------- Türü sonradan çevirme
/** Formdan gelen tam deneme: verilmeyen dersler boştur. */
const tam = (id, type, dolu, yama = {}) => deneme(id, Object.fromEntries(EXAM_SECTIONS[type].map((s) => [s.key, dolu[s.key] ?? son(0, 0, s.questions)])), { type, ...yama });
const cevir = (durum, id, coverage, ek = {}) => reducer(durum, { type: "exam/coverage", id, coverage, by: "student", ...(coverage === "brans" ? { subject: "mat" } : {}), ...ek });

test("sonucu tek derste olan deneme tanınır; iki dersli, bomboş ve YDT tanınmaz", () => {
  assert.equal(onlySubject(tam("t", "TYT", MAT))?.key, "mat");
  assert.equal(onlySubject(tam("t", "TYT", { sos: son(0, 1, 19) }))?.key, "sos", "yalnızca yanlışı olan ders de doludur");
  assert.equal(onlySubject(tam("t", "AYT", { kim: son(1, 0, 12) }))?.key, "kim");
  assert.equal(onlySubject(deneme("eski", MAT))?.key, "mat", "yalnızca tek dersi yazılmış eski kayıt");
  assert.equal(onlySubject(tam("t", "TYT", { ...MAT, fen: son(0, 1, 19) })), null);
  assert.equal(onlySubject(tam("t", "TYT", {})), null);
  assert.equal(onlySubject(tam("t", "YDT", { ydl: son(60, 8, 12) })), null);
});

test("tam ve branş arasında çevirme sayıları, adı, günü ve kaynağı aynen korur; geri çevrilince kayıt birebir aynıdır", () => {
  for (const type of ["TYT", "AYT"]) {
    for (const s of EXAM_SECTIONS[type]) {
      const r = son(s.questions - 3, 2, 1);
      const kayit = Object.freeze(tam("c1", type, { [s.key]: Object.freeze(r) }, { publisher: "Sentetik Yayınları", enteredBy: "coach" }));
      const cevrilmis = asBranch(kayit, s.key);
      assert.deepEqual(cevrilmis, { ...kayit, coverage: "brans", sections: { [s.key]: r } }, `${type} ${s.label}`);
      const geri = asFull(cevrilmis);
      assert.deepEqual(geri, kayit);
      assert.equal("coverage" in geri, false, "tam denemede tür alanı yazılmaz");
      assert.equal(totalNet(cevrilmis.sections), totalNet(kayit.sections));
    }
  }
  // Bomboş bırakılmış ders de geri alınabilir.
  const bos = brans("b0", { mat: son(0, 0, 40) });
  assert.deepEqual(asBranch(asFull(bos), "mat"), bos);
});

test("çevrilince sonuç kaybolacaksa ya da kayıt geçersizse çevrilmez", () => {
  const iki = tam("t", "TYT", { ...MAT, tur: son(0, 1, 39) });
  assert.deepEqual([asBranch(iki, "mat"), asBranch(iki, "tur")], [null, null], "öteki derste yalnızca bir yanlış olsa bile");
  const tekDers = tam("t", "TYT", MAT);
  assert.equal(asBranch(tekDers, "tur"), null, "dolu olmayan ders seçilirse dolu dersin sonucu kaybolurdu");
  assert.equal(asBranch(tekDers, "fiz"), null, "başka sınavın dersi");
  assert.equal(asBranch(tekDers, "toString"), null, "bilinmeyen ders");
  assert.equal(asBranch(brans("b", MAT), "mat"), null, "zaten branş");
  assert.equal(asBranch(tam("y", "YDT", { ydl: son(60, 8, 12) }), "ydl"), null, "YDT'nin branşı yok");
  assert.equal(asBranch(deneme("t", { mat: son(32, 3, 4) }), "mat"), null, "toplamı eksik sonuç");
  assert.equal(asFull(tekDers), null, "zaten tam");
  for (const [ad, exam] of Object.entries(GECERSIZ)) if (exam.sections) assert.equal(asFull(exam), null, ad);
});

test("branş denemesi tam denemeye çevrilince genel netlere girer, geri çevrilince her şey eski hâline döner", () => {
  const once = genel(initialState);
  const durum = ekle(initialState, brans("b1", MAT), brans("b2", { tur: son(10, 20, 10) }));
  const tamHali = cevir(durum, "b1", "tam");
  const tyt = sec.visibleExams(tamHali, DEMO_STUDENT, "elif", "TYT").map((e) => totalNet(e.sections));
  assert.deepEqual([tyt.length, tyt.at(-1), tyt.slice(-3).reduce((a, b) => a + b, 0) / 3], [8, 31.25, 65]);
  assert.deepEqual(sec.branchSummary(tamHali, DEMO_STUDENT, "elif", "TYT").map((g) => g.section.key), ["tur"]);
  // Kaydın yeri değişmez, öteki kayıtlara dokunulmaz.
  assert.deepEqual(tamHali.exams.map((e) => e.id), durum.exams.map((e) => e.id));
  assert.ok(tamHali.exams.every((e, i) => e.id === "b1" || e === durum.exams[i]));
  const geri = cevir(tamHali, "b1", "brans");
  assert.deepEqual(geri.exams, durum.exams);
  assert.deepEqual(genel(geri), once);
});

test("tek dersi dolu eski tam deneme, silinmeden branşa çevrilir ve genel ortalamadan çıkar", () => {
  const durum = ekle(initialState, deneme("eski", MAT));
  assert.equal(sec.visibleExams(durum, DEMO_STUDENT, "elif", "TYT").length, 8, "kendiliğinden çevrilmez");
  const cevrildi = cevir(durum, "eski", "brans");
  assert.deepEqual(genel(cevrildi), genel(initialState));
  assert.equal(sec.branchSummary(cevrildi, DEMO_STUDENT, "elif", "TYT")[0].last, 31.25);
  assert.deepEqual(cevrildi.deletedExams, durum.deletedExams, "hiçbir kayıt silinmez");
});

test("olmayan, silinmiş ya da çevrilemeyen kayıtta hiçbir şey değişmez", () => {
  const durum = ekle(initialState, brans("b1", MAT), tam("t1", "TYT", MAT));
  const silinmis = reducer(durum, { type: "exam/delete", id: "b1" });
  const dolu = initialState.exams.find((e) => e.studentId === "elif" && e.type === "TYT").id;
  for (const [ad, s, id, tur, ek] of [
    ["olmayan kayıt", durum, "yok", "tam"],
    ["silinmiş kayıt", silinmis, "b1", "tam"],
    ["zaten tam", durum, "t1", "tam"],
    ["zaten branş", durum, "b1", "brans"],
    ["dört dersi dolu tam deneme", durum, dolu, "brans"],
    ["dolu olmayan ders", durum, "t1", "brans", { subject: "tur" }],
  ]) assert.equal(cevir(s, id, tur, ek), s, ad);
  assert.notEqual(cevir(durum, "t1", "brans"), durum, "aynı eylem geçerli kayıtta çalışır");
});

test("kim çevirebilir: öğrenci kendi bütün kayıtlarını; koç yalnızca kendi girdiğini, izinleri varken ve görebildiği günlerde", () => {
  const acik = iliskiyiDegistir(initialState, "rel-elif-burak", { scopes: { "exams.write": "on" } });
  const eskiyiGoren = iliskiyiDegistir(initialState, "rel-elif-burak", { scopes: { "exams.write": "on", "history.past_exams": "on" } });
  const from = examsFrom(acik, DEMO_COACH, "elif");
  assert.equal(examsFrom(eskiyiGoren, DEMO_COACH, "elif"), null, "önceki denemeleri görme izni olan koçta gün sınırı yok");
  const baska = initialState.relationships.find((r) => r.studentId !== "elif").studentId;
  const kayitlar = {
    ogrencinin: brans("k", MAT, { date: from }),
    kocun: brans("k", MAT, { date: from, enteredBy: "coach" }),
    eskiKocun: brans("k", MAT, { date: addDays(from, -1), enteredBy: "coach" }),
    baskasinin: brans("k", MAT, { studentId: baska, date: from }),
  };
  const kim = (temel, exam) => {
    const s = { ...temel, exams: [...temel.exams, exam] };
    return [["student", DEMO_STUDENT], ["coach", DEMO_COACH]].map(([by, actor]) => {
      const olur = cevir(s, "k", "tam", { by }) !== s;
      assert.equal(canConvertExam(s, actor, exam), olur, "ekranın gösterdiği ile deponun kabul ettiği aynı olmalı");
      return olur;
    });
  };
  assert.deepEqual(kim(acik, kayitlar.ogrencinin), [true, false], "öğrencinin girdiği");
  assert.deepEqual(kim(acik, kayitlar.kocun), [true, true], "koçun girdiği");
  assert.deepEqual(kim(acik, kayitlar.eskiKocun), [true, false], "koçluktan önceki gün");
  assert.deepEqual(kim(eskiyiGoren, kayitlar.eskiKocun), [true, true], "koçluktan önceki gün, önceki denemeleri görme izniyle");
  assert.deepEqual(kim(eskiyiGoren, { ...kayitlar.eskiKocun, enteredBy: "self" }), [true, false], "aynı gün, öğrencinin girdiği");
  assert.deepEqual(kim(acik, kayitlar.baskasinin)[0], false, "başka öğrencinin kaydı");
  assert.deepEqual(kim(initialState, kayitlar.kocun), [true, false], "koçun deneme girme izni yok");
  for (const [ad, ek] of [["yalnızca girme izni", {}], ["girme ve önceki denemeler izni", { "history.past_exams": "on" }]]) {
    const goremeyen = iliskiyiDegistir(initialState, "rel-elif-burak", { scopes: { "exams.write": "on", "exams.read": "off", ...ek } });
    assert.deepEqual(kim(goremeyen, kayitlar.kocun), [true, false], `denemeleri görme izni kapalı, ${ad} açık`);
  }
});
