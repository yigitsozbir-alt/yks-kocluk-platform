/**
 * Kayıtta kabul edilen metinlerin sürümü ve zamanı yazılır. Kayıt yalnızca eklenir; eskiler değişmez.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./_ortak.mjs";

const { initialState, reducer } = await src("state/reducer.ts");
const { lastConsent } = await src("state/selectors.ts");
const { NOTICE_VERSION } = await src("lib/notice.ts");
const { TERMS_VERSION } = await src("lib/terms.ts");
const { DEMO_NOW } = await src("lib/dates.ts");

const kaydol = (durum, yama = {}) => reducer(durum, { type: "account/consent", ctx: "student", marketing: false, ...yama });

test("örnek hesaplarda kabul kaydı yoktur", () => {
  for (const ctx of ["student", "coach", "org", "guardian"]) assert.equal(lastConsent(initialState, ctx, "terms_acceptance"), undefined, ctx);
});

test("kayıtta aydınlatma metni ve kullanım koşulları için birer kayıt yazılır", () => {
  const sonra = kaydol(initialState);
  assert.deepEqual(
    sonra.consents.map((c) => [c.ctx, c.purpose, c.decision, c.version]).sort(),
    [
      ["student", "privacy_notice_ack", "acknowledged", NOTICE_VERSION],
      ["student", "terms_acceptance", "granted", TERMS_VERSION],
    ],
  );
  // Prototipin saati sabittir: örnek gün 14.30 + oturumda geçen süre (en çok bir saat).
  for (const c of sonra.consents) assert.ok(Date.parse(c.at) >= DEMO_NOW.getTime() && Date.parse(c.at) < DEMO_NOW.getTime() + 3_600_000, c.at);
  assert.equal(new Set(sonra.consents.map((c) => c.id)).size, 2, "kimlikler benzersiz");
});

test("e-posta haberleri yalnızca kutu işaretlenince kaydedilir", () => {
  assert.ok(!kaydol(initialState).consents.some((c) => c.purpose === "marketing_email"));
  const [haber] = kaydol(initialState, { marketing: true }).consents.filter((c) => c.purpose === "marketing_email");
  assert.equal(haber.decision, "granted");
  assert.equal(haber.version, null, "haber izni bir metin sürümüne bağlı değildir");
});

test("yeni kabul eskisini silmez; ekranda en sonuncusu görünür", () => {
  const ilk = kaydol(initialState);
  const iki = kaydol(ilk);
  assert.equal(iki.consents.length, 4);
  for (const c of ilk.consents) assert.ok(iki.consents.includes(c), "eski kayıt aynen durur");
  assert.equal(new Set(iki.consents.map((c) => c.id)).size, 4);
  const son = lastConsent(iki, "student", "terms_acceptance");
  assert.ok(son && !ilk.consents.includes(son));
});

test("bir hesabın kaydı başka hesapta görünmez", () => {
  const sonra = kaydol(initialState, { ctx: "coach" });
  assert.ok(lastConsent(sonra, "coach", "terms_acceptance"));
  for (const ctx of ["student", "org", "guardian"]) assert.equal(lastConsent(sonra, ctx, "terms_acceptance"), undefined, ctx);
});

test("metinler açıkça örnek olarak etiketlidir", async () => {
  const { NOTICE_TITLE } = await src("lib/notice.ts");
  const { TERMS_TITLE } = await src("lib/terms.ts");
  for (const baslik of [NOTICE_TITLE, TERMS_TITLE]) assert.match(baslik, /örnek/);
  for (const surum of [NOTICE_VERSION, TERMS_VERSION]) assert.match(surum, /^örnek \d+$/);
});
