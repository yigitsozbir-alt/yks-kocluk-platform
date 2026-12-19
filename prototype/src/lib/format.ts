/**
 * Türkçe biçimlendirme yardımcıları (yerelleştirme kuralları):
 * tr-TR, Europe/Istanbul, 24 saat, hafta pazartesi başlar, net iki ondalık ("37,25").
 */
export const LOCALE = "tr-TR";
export const TIME_ZONE = "Europe/Istanbul";

const netFmt = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const intFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const pctFmt = new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0 });
const longDate = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });
const dayMonth = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", timeZone: TIME_ZONE });
const dayMonthShort = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", timeZone: TIME_ZONE });
const shortDate = new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: TIME_ZONE });
const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: "long", timeZone: TIME_ZONE });
const weekdayShort = new Intl.DateTimeFormat(LOCALE, { weekday: "short", timeZone: TIME_ZONE });
const time = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TIME_ZONE });

/** Eksi işareti için tipografik "−" kullanılır. */
const MINUS = "−";

export function formatNet(n: number): string {
  const s = netFmt.format(Math.abs(n));
  return n < 0 ? `${MINUS}${s}` : s;
}
export function formatSignedNet(n: number): string {
  if (Math.abs(n) < 0.005) return "±0,00";
  return `${n > 0 ? "+" : MINUS}${netFmt.format(Math.abs(n))}`;
}
export function formatInt(n: number): string {
  return intFmt.format(n);
}
/** Türkçede yüzde işareti önde: "%62". */
export function formatPercent(ratio: number): string {
  return pctFmt.format(ratio);
}
/** Para biçimi örneği: "1.234,56 ₺" (UX-Q6 açık; yalnızca biçim gösterimi için). */
export function formatTL(amount: number): string {
  return `${netFmt.format(amount)} ₺`;
}
/** Türkçede sayıdan sonra isim tekil kalır: "3 görev". */
export function formatCount(n: number, noun: string): string {
  return `${intFmt.format(n)} ${noun}`;
}
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} dk`;
  if (r === 0) return `${h} sa`;
  return `${h} sa ${r} dk`;
}

/** "2026-12-08" gibi takvim günlerini Türkiye öğlen saatine sabitler; saat dilimi kaymasını önler. */
export function dateFromISODay(day: string): Date {
  return new Date(`${day}T12:00:00+03:00`);
}
function toDate(v: string | Date): Date {
  if (v instanceof Date) return v;
  return v.length === 10 ? dateFromISODay(v) : new Date(v);
}
export const formatDateLong = (v: string | Date) => longDate.format(toDate(v));
export const formatDayMonth = (v: string | Date) => dayMonth.format(toDate(v));
export const formatDayMonthShort = (v: string | Date) => dayMonthShort.format(toDate(v));
export const formatDateShort = (v: string | Date) => shortDate.format(toDate(v));
export const formatWeekday = (v: string | Date) => weekday.format(toDate(v));
export const formatWeekdayShort = (v: string | Date) => weekdayShort.format(toDate(v));
export const formatTime = (v: string | Date) => time.format(toDate(v));

/** Türkçe duyarlı sıralama ve aksan duyarsız arama (UX §8). */
export const trCollator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });
export function normalizeTr(s: string): string {
  return s
    .toLocaleLowerCase(LOCALE)
    .replace(/[çğıöşü]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[c] ?? c)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}
export function matchesSearch(haystack: string, query: string): boolean {
  const q = normalizeTr(query.trim());
  if (!q) return true;
  return normalizeTr(haystack).includes(q);
}

/** Bir e-posta adresini ekranda maskeler: "a***@example.com". */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 1)}***@${domain}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toLocaleUpperCase(LOCALE))
    .join("");
}
