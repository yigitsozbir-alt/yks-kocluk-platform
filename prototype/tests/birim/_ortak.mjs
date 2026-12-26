// Birim testlerinin ortak yardımcıları. TypeScript modülleri ../_ts-kanca.mjs ile doğrudan yüklenir (tarayıcı yok).
// Bütün veriler sentetiktir.
import assert from "node:assert/strict";
import { register } from "node:module";

register("../_ts-kanca.mjs", import.meta.url);

/** src/ altındaki bir modülü yükler: src("state/access.ts") */
export const src = (yol) => import(new URL(`../../src/${yol}`, import.meta.url).href);

export const PAYLASIMLAR = ["profile.basic", "plans.manage", "progress.read", "exams.read", "exams.write", "history.past_exams", "reflections.read", "messages", "ai_insights.use"];

/** Bütün paylaşımlar aynı değerde; `ustune` ile tek tek değiştirilir. */
export const paylasim = (deger, ustune = {}) => ({ ...Object.fromEntries(PAYLASIMLAR.map((k) => [k, deger])), ...ustune });

/** Bir ilişkiyi değiştirilmiş yeni durum (kaynak durum değişmez). İlişki yoksa test durur. */
export function iliskiyiDegistir(durum, id, yama) {
  if (!durum.relationships.some((r) => r.id === id)) throw new Error(`Sentetik veride "${id}" ilişkisi yok`);
  return {
    ...durum,
    relationships: durum.relationships.map((r) => (r.id === id ? { ...r, ...yama, scopes: { ...r.scopes, ...(yama.scopes ?? {}) } } : r)),
  };
}

/** İşlem uygulanmadı: aynı durum nesnesi döndü. Farklıysa bütün durumu yazdırmadan yalnızca nedeni söyler. */
export const ayni = (sonra, once, mesaj = "") => assert.ok(sonra === once, `durum değişmemeliydi${mesaj && ": "}${mesaj}`);

/** Elif'in koçluğu bitmiş; aynı koçla bugün ("rel-elif-burak-yeni") yeni bir koçluk başlamış. Ekranda henüz kurulamayan durum. */
export function yeniKocluk(durum) {
  const bitmis = iliskiyiDegistir(durum, "rel-elif-burak", { status: "ended" });
  const eski = durum.relationships.find((r) => r.id === "rel-elif-burak");
  return { ...bitmis, relationships: [...bitmis.relationships, { ...eski, id: "rel-elif-burak-yeni", since: "2026-12-08" }] };
}
