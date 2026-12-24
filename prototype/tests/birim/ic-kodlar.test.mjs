/**
 * Kaynaktaki ekran metinlerinde (dize, şablon, JSX metni) belge ya da karar kodu yoktur.
 * yetki.cjs yalnızca açtığı ekranları görür; burada bildirimler, hatalar ve seyrek açılan pencereler de taranır.
 * Dışarıda kalanlar: "Açık karar" rozeti (yayın derlemesinde yoktur) ve yalnızca ekibin gördüğü /tasarim ekranları.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const { misses, findCode } = createRequire(import.meta.url)("../_ic-kod.cjs");
const KAYNAK = fileURLToPath(new URL("../../src/", import.meta.url));
const EKIP = /\.ekip\.tsx$|^components\/(?:palette\/|public\/design-system\.tsx$|domain\/open-decision\.tsx$)/;

/** Bir dosyadaki ekran metinlerinde bulunan kodlar. */
function kodlar(ad, kod) {
  const bulunan = [];
  const dosya = ts.createSourceFile(ad, kod, ts.ScriptTarget.Latest, true, ad.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const alan = (n) => (ts.isPropertyAssignment(n) ? n.name.getText() : "");
  const gez = (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    // Rozetin kendisi ve rozete giden { code, note } alanları
    if ((ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) && n.tagName.getText() === "OpenDecision") return;
    if (["code", "note"].includes(alan(n)) && ["code", "note"].every((k) => n.parent.properties.some((p) => alan(p) === k))) return;
    const metin = ts.isStringLiteralLike(n) || ts.isJsxText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) ? n.text : "";
    const kodu = findCode(metin);
    if (kodu) bulunan.push(`${ad}:${dosya.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${kodu.trim()}`);
    ts.forEachChild(n, gez);
  };
  gez(dosya);
  return bulunan;
}

test("karşı denetim: tarayıcı bildirimdeki, şablondaki ve JSX metnindeki kodu bulur; yorumu ve rozeti atlar", () => {
  assert.deepEqual(misses(), []);
  const ornek = `
    // Q-12: yorum ekrana çıkmaz
    import x from "./Q-12";
    const a = { code: "Q-12", note: "Q-12 açık karar" };
    export const E = () => <p title="Q-13">{ac({ note: "Q-14" })} {\`sınır \${n} (Q-15)\`} Q-16 bekleniyor <OpenDecision code="Q-17" note="Q-17" /></p>;
  `;
  assert.deepEqual(kodlar("ornek.tsx", ornek).map((k) => k.match(/Q-\d+/)[0]), ["Q-13", "Q-14", "Q-15", "Q-16"]);
});

test("ekran metinlerinde belge ya da karar kodu yok", () => {
  const dosyalar = fs.readdirSync(KAYNAK, { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => /\.tsx?$/.test(f) && !EKIP.test(f));
  assert.ok(dosyalar.length > 100, `yalnızca ${dosyalar.length} dosya bulundu`);
  assert.deepEqual(dosyalar.flatMap((f) => kodlar(f, fs.readFileSync(join(KAYNAK, f), "utf8"))), []);
});
