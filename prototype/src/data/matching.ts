/**
 * SENTETİK VERİ — otomatik koç ataması (ürün sahibi kararı, 12 Aralık 2026).
 *
 * Koçun olmayan öğrenci kurulumda ya da Koçlarım sayfasında "Bana koç atansın" der; sistem, "Öğrenci arıyorum"
 * seçeneği açık koçlar arasından birini atar. Prototipteki seçim kuralı: etkin öğrencisi en az olan koç; eşitlikte
 * ada göre. Kural bir öneridir ve sonra değişebilir. Kurum koçlarının da bu yolla bireysel öğrenci alıp
 * alamayacağı açık karardır (TASARIM_KARARLARI.md §8, "Eşleştirme").
 *
 * Aşağıdaki koçlar ve öğrenci sayıları örnektir; ekranda sayı gösterilmez, yalnızca seçimi belirler.
 * Prototipte atama tarayıcıda yapılır; hiçbir koça istek ya da bildirim gitmez.
 */
import { COACH_SELIN, COACH_VOLKAN } from "./elif";
import type { ScopeKey, ScopeState } from "./types";

export interface AcceptingCoach {
  id: string;
  name: string;
  /** Yalnızca seçim kuralı için; arayüzde gösterilmez. */
  activeStudents: number;
}

export const ACCEPTING_COACHES: readonly AcceptingCoach[] = [
  { id: COACH_SELIN.id, name: COACH_SELIN.name, activeStudents: 11 },
  { id: COACH_VOLKAN.id, name: COACH_VOLKAN.name, activeStudents: 6 },
];

/** Etkin öğrencisi en az olan koç; eşitlikte ada göre (Türkçe sıralama). */
export function pickCoach(pool: readonly AcceptingCoach[] = ACCEPTING_COACHES): AcceptingCoach {
  return [...pool].sort((a, b) => a.activeStudents - b.activeStudents || a.name.localeCompare(b.name, "tr"))[0]!;
}

/**
 * Koç değiştirmede ve koçsuz öğrencinin yeniden atanmasında: öğrencinin daha önce çalıştığı (ya da şu an çalıştığı)
 * koçlar seçilmez. Uygun koç kalmazsa undefined döner; arayüz bunu söyler.
 */
export function pickNextCoach(exclude: readonly string[], pool: readonly AcceptingCoach[] = ACCEPTING_COACHES): AcceptingCoach | undefined {
  const rest = pool.filter((c) => !exclude.includes(c.id));
  return rest.length ? pickCoach(rest) : undefined;
}

/** Otomatik atamada başta açık paylaşımlar: davetteki önerilen paylaşımlarla aynı. Öğrenci istediğini sonra kapatır. */
export const AUTO_SCOPES: Record<ScopeKey, ScopeState> = {
  "profile.basic": "on",
  "plans.manage": "on",
  "progress.read": "on",
  "exams.read": "on",
  "exams.write": "off",
  "history.past_exams": "off",
  "reflections.read": "off",
  messages: "on",
  "ai_insights.use": "off",
};
