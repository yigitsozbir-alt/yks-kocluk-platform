import { TIME_ZONE, dateFromISODay } from "./format";

/**
 * Prototipin sabit "şimdi"si. Ekran görüntüleri ve testler deterministik olsun diye
 * gerçek saat kullanılmaz. Bkz. README "Prototip tarihi".
 */
export const DEMO_NOW = new Date("2026-12-08T14:30:00+03:00");
export const DEMO_TODAY = "2026-12-08";

const isoDayFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TIME_ZONE });

export function isoDay(d: Date): string {
  return isoDayFmt.format(d);
}
export function addDays(day: string, n: number): string {
  const d = dateFromISODay(day);
  d.setUTCDate(d.getUTCDate() + n);
  return isoDay(d);
}
/** Pazartesi = 0 … Pazar = 6 */
export function weekdayIndex(day: string): number {
  const js = dateFromISODay(day).getUTCDay();
  return (js + 6) % 7;
}
export function weekStart(day: string): string {
  return addDays(day, -weekdayIndex(day));
}
export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
export function diffDays(a: string, b: string): number {
  return Math.round((dateFromISODay(a).getTime() - dateFromISODay(b).getTime()) / 86_400_000);
}
/** Saatli bir zamandan bugüne geçen tam gün sayısı (Türkiye takvim günü). */
export function daysSince(iso: string, now: Date = DEMO_NOW): number {
  return diffDays(isoDay(now), isoDay(new Date(iso)));
}
/** Yeniden eskiye sıralar. Metin karşılaştırması olmaz: "…+03:00" ile "…Z" aynı anı farklı yazar. Zamanı olmayan en sonda durur. */
export function newestFirst(a: string | undefined, b: string | undefined): number {
  return (Date.parse(b ?? "") || 0) - (Date.parse(a ?? "") || 0);
}
export function relativeDay(day: string, today: string = DEMO_TODAY): string {
  const d = diffDays(day, today);
  if (d === 0) return "Bugün";
  if (d === 1) return "Yarın";
  if (d === -1) return "Dün";
  if (d > 1 && d < 7) return `${d} gün sonra`;
  if (d < -1 && d > -7) return `${-d} gün önce`;
  return "";
}
/** "3 sa önce", "Dün 18:10" gibi kısa göreli zaman. */
export function relativeTime(iso: string, now: Date = DEMO_NOW): string {
  const diffMin = Math.round((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (diffMin < 1) return "Şimdi";
  if (diffMin < 60) return `${diffMin} dk önce`;
  const days = daysSince(iso, now);
  if (days === 0) return `${Math.floor(diffMin / 60)} sa önce`;
  if (days === 1) return "Dün";
  if (days < 7) return `${days} gün önce`;
  if (days < 30) return `${Math.floor(days / 7)} hafta önce`;
  return `${Math.floor(days / 30)} ay önce`;
}
export function greeting(now: Date = DEMO_NOW): string {
  const h = Number(new Intl.DateTimeFormat("tr-TR", { hour: "numeric", hourCycle: "h23", timeZone: TIME_ZONE }).format(now));
  if (h < 6) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}
