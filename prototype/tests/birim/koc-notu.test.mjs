/**
 * Koç notu eklenir ve düzeltilir; ikisi de yalnızca etkin ilişkide ve yeterli metinle olur.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { iliskiyiDegistir, src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { sharedNotes } = await src("state/selectors.ts");

const PAYLASILAN = "n1";
const OZEL = "n4";
const not = (durum, id) => durum.notes.find((n) => n.id === id);
const duzelt = (durum, id, yama) => reducer(durum, { type: "note/edit", id, text: not(durum, id)?.text ?? "", visibility: not(durum, id)?.visibility ?? "private", ...yama });

test("notun metni düzeltilir; yazıldığı gün, hafta ve sırası değişmez", () => {
  const once = not(initialState, PAYLASILAN);
  const sonra = duzelt(initialState, PAYLASILAN, { text: "  Düzeltilmiş değerlendirme  " });
  const yeni = not(sonra, PAYLASILAN);
  assert.equal(yeni.text, "Düzeltilmiş değerlendirme");
  assert.ok(Date.parse(yeni.editedAt) > 0);
  assert.deepEqual({ ...yeni, text: once.text, editedAt: undefined }, { ...once, editedAt: undefined });
  assert.deepEqual(sonra.notes.map((n) => n.id), initialState.notes.map((n) => n.id));
  for (const n of initialState.notes) if (n.id !== PAYLASILAN) assert.equal(not(sonra, n.id), n, "öteki notlar aynı kalır");
});

test("yanlışlıkla paylaşılan not özele alınır; özel not sonradan paylaşılır", () => {
  for (const [id, visibility] of [[PAYLASILAN, "private"], [OZEL, "shared"]]) {
    const yeni = not(duzelt(initialState, id, { visibility }), id);
    assert.deepEqual(yeni, { ...not(initialState, id), visibility }, "yalnızca görünürlük değişir; metin düzeltilmiş sayılmaz");
  }
});

test("değişiklik yoksa, not çok kısaysa ya da not yoksa hiçbir şey olmaz", () => {
  assert.equal(duzelt(initialState, PAYLASILAN, {}), initialState);
  assert.equal(duzelt(initialState, PAYLASILAN, { text: `${not(initialState, PAYLASILAN).text}  ` }), initialState, "yalnızca boşluk eklendi");
  assert.equal(duzelt(initialState, PAYLASILAN, { text: " ab " }), initialState);
  assert.equal(duzelt(initialState, "yok", { text: "Bir not" }), initialState);
});

test("yeni not kırpılarak başa eklenir; üç harften kısa not eklenmez", () => {
  const ekle = (text) => reducer(initialState, { type: "note/add", note: { ...not(initialState, OZEL), id: "yeni", text } });
  assert.equal(ekle(" ab "), initialState);
  assert.equal(ekle("   "), initialState);
  const [ilk, ...kalan] = ekle("  abc  ").notes;
  assert.deepEqual([ilk.id, ilk.text], ["yeni", "abc"]);
  assert.deepEqual(kalan, initialState.notes);
});

test("öğrenci en yeni paylaşılan notu ilk sırada görür; özel notu hiç görmez", () => {
  const sira = (durum) => sharedNotes(durum, "elif").map((n) => n.id);
  assert.deepEqual(sira(initialState), ["n1", "n2", "n3"]);
  // Özel not paylaşılınca, listedeki yeri sonda olsa da en yeni not odur.
  assert.ok(not(initialState, OZEL).createdAt > not(initialState, PAYLASILAN).createdAt);
  assert.deepEqual(sira(duzelt(initialState, OZEL, { visibility: "shared" })), ["n4", "n1", "n2", "n3"]);
  assert.deepEqual(sira(duzelt(initialState, PAYLASILAN, { visibility: "private" })), ["n2", "n3"]);
  assert.deepEqual(sharedNotes(initialState, "yok"), []);
});

test("ilişki etkin değilse not düzeltilemez", () => {
  for (const status of ["ended", "pending_guardian"]) {
    const durum = iliskiyiDegistir(initialState, "rel-elif-burak", { status });
    assert.equal(duzelt(durum, PAYLASILAN, { text: "Düzeltilmiş değerlendirme" }), durum, status);
  }
});
