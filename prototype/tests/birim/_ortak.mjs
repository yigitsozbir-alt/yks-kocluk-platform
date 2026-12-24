// Birim testlerinin ortak yardımcıları. TypeScript modülleri ../_ts-kanca.mjs ile doğrudan yüklenir (tarayıcı yok).
// Bütün veriler sentetiktir.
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
