/**
 * Zamana göre sıralanan listeler (sohbetler, notlar, davetler, son etkinlik) anları karşılaştırır, metni değil:
 * "2026-12-08T09:15:00+03:00" metin olarak "2026-12-08T06:29:00.000Z"den büyüktür ama 14 dakika daha eskidir.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./_ortak.mjs";

const { newestFirst } = await src("lib/dates.ts");
const { initialState, reducer } = await src("state/reducer.ts");
const { DEMO_COACH } = await src("state/access.ts");
const { threadViews } = await src("state/threads.ts");

const ESKI = "2026-12-08T09:15:00+03:00";
const YENI = "2026-12-08T06:29:00.000Z";

test("saat dilimi farklı yazılmış zamanlar doğru sıralanır", () => {
  assert.ok(ESKI > YENI, "metin karşılaştırması yanıltır");
  assert.deepEqual([ESKI, YENI].sort(newestFirst), [YENI, ESKI]);
  assert.deepEqual([YENI, ESKI].sort(newestFirst), [YENI, ESKI]);
  assert.equal(newestFirst("2026-12-08T09:00:00+03:00", "2026-12-08T06:00:00Z"), 0, "aynı an");
});

test("zamanı olmayan kayıt en sonda durur", () => {
  // Dizideki undefined'ı sort kendisi sona attığı için zaman, sohbetlerde olduğu gibi bir alandan okunur.
  const kayitlar = [{ ad: "yok" }, { ad: "eski", at: ESKI }, { ad: "yok-2" }, { ad: "yeni", at: YENI }];
  assert.deepEqual(kayitlar.sort((a, b) => newestFirst(a.at, b.at)).map((k) => k.ad), ["yeni", "eski", "yok", "yok-2"]);
});

test("örnek sohbetler ve son etkinlikler karışık biçimde yazılmıştır ve gerçek zamana göre sıralanır", () => {
  const buyuk = reducer(initialState, { type: "coach/scale", scale: "large" });
  const sohbet = threadViews(buyuk, DEMO_COACH).map((v) => v.last?.at).filter(Boolean);
  const etkinlik = initialState.orgStudents.map((s) => s.lastActivity);
  for (const [ad, liste] of [["sohbet", sohbet], ["son etkinlik", etkinlik]]) {
    assert.ok(liste.length > 20, ad);
    const sirali = [...liste].sort(newestFirst).map((at) => Date.parse(at));
    assert.ok(sirali.every((t, i) => i === 0 || sirali[i - 1] >= t), `${ad} yeniden eskiye`);
    const metinle = [...liste].sort((a, b) => b.localeCompare(a)).map((at) => Date.parse(at));
    assert.ok(metinle.some((t, i) => i > 0 && metinle[i - 1] < t), `${ad}: karşı örnek, metin sırası yanlış`);
  }
});
