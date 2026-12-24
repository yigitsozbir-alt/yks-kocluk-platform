/**
 * Dışa aktarılan CSV Excel'de açılınca hiçbir hücre formül olarak çalışmaz ve içerik bozulmadan geri okunur.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./_ortak.mjs";

const { writeCsv, parseCsv } = await src("lib/tablo/csv.ts");

test("formül gibi başlayan hücrenin başına tek tırnak konur", () => {
  for (const ilk of ["=", "+", "-", "@", "＝", "＋", "－", "＠"]) {
    const [[hucre]] = parseCsv(writeCsv([[`${ilk}HYPERLINK("https://example.com";"tıkla")`]]));
    assert.equal(hucre, `'${ilk}HYPERLINK("https://example.com";"tıkla")`);
  }
});

test("baştaki boşluk, sekme ya da satır sonu formülü gizleyemez", () => {
  for (const bos of ["  ", "\t", "\r", "\n", "\u00a0"]) assert.ok(writeCsv([[`${bos}=1+1`]]).includes(`"'${bos}=1+1"`), JSON.stringify(bos));
});

test("sıradan metin olduğu gibi kalır", () => {
  for (const deger of ["Derya Şen", "a = b", "5-10 öğrenci", "'alıntı'", "2026-12-08T10:00:00+03:00", "Koç → Yönetici"]) assert.deepEqual(parseCsv(writeCsv([[deger, "son"]])), [[deger, "son"]]);
});

test("tırnak, noktalı virgül ve satır sonu hücreyi bölmez", () => {
  const satirlar = [["Ad", "Not"], ['Derya "Hoca"', "bir;iki\nüç"], ["", "boş ilk hücre"]];
  assert.deepEqual(parseCsv(writeCsv(satirlar)), satirlar);
});

test("dosya Türkçe Excel'in beklediği biçimdedir: başta işaret, noktalı virgül, CRLF", () => {
  assert.equal(writeCsv([["Şube", "Kişi"], ["1", "2"]]), '\ufeff"Şube";"Kişi"\r\n"1";"2"');
});
