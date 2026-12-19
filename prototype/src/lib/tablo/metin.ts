/**
 * Tablodan program okuma: metin eşleme ve değer ayrıştırma.
 * Kurallıdır; yapay zekâ ya da OCR kullanmaz. Anlaşılamayan değer tahmin edilmez, "seçim gerekiyor" diye işaretlenir.
 * Bu klasör bilerek "@/..." değer içe aktarması yapmaz (yalnızca tür): böylece Node'da da sınanabilir.
 */
import type { SubjectId, TaskType } from "@/data/types";

/**
 * Okunamayan hücre işareti: değeri kaydedilmemiş formül ya da hata değeri (#BAŞV!, #SAYI/0! …). Okuyucu bu
 * işareti hücreye koyar; yorumlayıcı o alanı "seçim gerekiyor" yapar. Özel kullanım alanındaki bir karakterdir,
 * gerçek metinde geçmez.
 */
export const UNREADABLE = "\uE000";

const normCache = new Map<string, string>();

/** Karşılaştırma için sadeleştirme: Türkçe küçük harf, aksansız (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u), yalnız harf/rakam. */
export function norm(s: string): string {
  const hit = normCache.get(s);
  if (hit !== undefined) return hit;
  const out = s
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  // Büyük dosyada aynı metinler (gün, ders, başlık) binlerce kez geçer; önbellek okumayı birkaç kat hızlandırır.
  if (normCache.size > 20_000) normCache.clear();
  normCache.set(s, out);
  return out;
}

/** Hücre metnini tek satıra indirir (birden çok boşluk ve satır sonu → tek boşluk). */
export function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/* ---------------- Gün ve tarih ---------------- */

const DAY_FULL = ["pazartesi", "sali", "carsamba", "persembe", "cuma", "cumartesi", "pazar"];
/** İngilizce gün adları (İngilizce başlıklı tablolar için). */
const DAY_EN = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
/** Kısaltmalar yalnızca tek başına (ya da ardından nokta/boşluk/rakam) gelirse gün sayılır. */
const DAY_SHORT: [number, string[]][] = [
  [0, ["pzt", "pts", "ptesi", "pazartes"]],
  [1, ["sal", "sali"]],
  [2, ["car", "cars", "crs", "carsamb"]],
  [3, ["per", "pers", "prs", "persemb"]],
  [4, ["cum"]],
  [5, ["cmt", "cts", "ctesi", "cumartes"]],
  [6, ["paz", "pzr"]],
  [0, ["mon"]],
  [1, ["tue", "tues"]],
  [2, ["wed"]],
  [3, ["thu", "thur", "thurs"]],
  [4, ["fri"]],
  [5, ["sat"]],
  [6, ["sun"]],
];

/** Hücre bir günle başlıyorsa gün sırası (Pazartesi = 0) ve kalan metin. "Pazartesi" ile "Pazar", "Cumartesi" ile "Cuma" karışmaz. */
export function dayPrefix(raw: string): { day: number; rest: string } | null {
  const n = norm(raw);
  if (!n) return null;
  const order = [...DAY_FULL.map((name, day) => ({ name, day })), ...DAY_EN.map((name, day) => ({ name, day }))].sort((a, b) => b.name.length - a.name.length);
  for (const { name, day } of order) {
    if (n === name || n.startsWith(name + " ")) return { day, rest: n.slice(name.length).trim() };
  }
  const first = n.split(" ")[0]!;
  for (const [day, list] of DAY_SHORT) {
    if (list.includes(first)) return { day, rest: n.slice(first.length).trim() };
  }
  return null;
}

/** Hücrenin tamamı bir gün adıysa (ya da gün + tarih) gün sırası. */
export function dayOnly(raw: string): number | null {
  const p = dayPrefix(raw);
  if (!p) return null;
  if (!p.rest) return p.day;
  // "Pazartesi 14 12 2026", "Pazartesi 14 aralik" gibi kalanlar yalnızca tarihse yine gün başlığıdır.
  return /^(\d{1,2}( \d{1,2}| [a-z]+)?( \d{2,4})?)$/.test(p.rest) ? p.day : null;
}

const MONTHS = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"];
const MONTHS_SHORT = ["oca", "sub", "mar", "nis", "may", "haz", "tem", "agu", "eyl", "eki", "kas", "ara"];

function monthIndex(word: string): number {
  const full = MONTHS.indexOf(word);
  if (full >= 0) return full;
  return MONTHS_SHORT.indexOf(word.slice(0, 3));
}

function iso(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 86_400_000);
}

/** Yılı yazılmamış tarih için başvuru gününe en yakın yılı seçer (Aralık/Ocak geçişi). */
function nearestYear(m: number, d: number, ref: string): string | null {
  const y = Number(ref.slice(0, 4));
  let best: string | null = null;
  for (const yy of [y - 1, y, y + 1]) {
    const c = iso(yy, m, d);
    if (c && (best === null || Math.abs(daysBetween(c, ref)) < Math.abs(daysBetween(best, ref)))) best = c;
  }
  return best;
}

/**
 * Tarih okur: 2026-12-14, 14.12.2026, 14/12/26, 14.12, 14 Aralık (2026), Excel gün sayısı (yalnızca tarih sütununda).
 * Bulamazsa null.
 */
export function parseDate(raw: string, ref: string, serialAllowed = false): string | null {
  const s = raw.trim();
  if (!s) return null;
  let m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return iso(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /(?:^|[^\d])(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?(?![\d:])/.exec(" " + s);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    if (m[3]) {
      const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
      return iso(y, mo, d);
    }
    return nearestYear(mo, d, ref);
  }
  const n = norm(s);
  const mm = /(?:^| )(\d{1,2}) ([a-z]+)(?: (\d{4}))?/.exec(n);
  if (mm) {
    const mi = monthIndex(mm[2]!);
    if (mi >= 0) return mm[3] ? iso(Number(mm[3]), mi + 1, Number(mm[1])) : nearestYear(mi + 1, Number(mm[1]), ref);
  }
  if (serialAllowed && /^\d{5}(\.\d+)?$/.test(s)) {
    const serial = Math.floor(Number(s));
    if (serial > 30000 && serial < 80000) return serialToIso(serial, false);
  }
  return null;
}

/** YYYY-AA-GG tarihinin haftadaki sırası (Pazartesi = 0). */
export function weekdayIndex(isoDay: string): number {
  return (new Date(isoDay + "T00:00:00Z").getUTCDay() + 6) % 7;
}

/** Excel gün sayısı → YYYY-AA-GG. 1900 sistemi (1899-12-30 tabanı) ya da 1904 sistemi. */
export function serialToIso(serial: number, date1904: boolean): string {
  const base = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  return new Date(base + Math.floor(serial) * 86_400_000).toISOString().slice(0, 10);
}

/* ---------------- Ders ---------------- */

/** Ders adları ve yaygın kısaltmalar (sadeleştirilmiş). "TYT"/"AYT" öneki atılarak bakılır. */
const SUBJECT_WORDS: [SubjectId, string[]][] = [
  ["mat", ["matematik", "mat", "temel matematik", "math", "maths", "mathematics"]],
  ["geo", ["geometri", "geo", "geom", "geometry"]],
  ["fiz", ["fizik", "fiz", "physics"]],
  ["kim", ["kimya", "kim", "chemistry"]],
  ["bio", ["biyoloji", "biyo", "bio", "biy", "biology"]],
  ["tur", ["turkce", "tr", "turk dili", "turk dili ve edebiyati", "edebiyat", "tde", "dil bilgisi", "paragraf", "turkish", "turkish literature"]],
  ["tar", ["tarih", "tar", "inkilap tarihi", "inkilap", "t c inkilap tarihi", "history"]],
  ["cog", ["cografya", "cog", "geography"]],
  ["genel", ["genel"]],
];
/** Serbest metinde (PDF satırı, gün sütunu hücresi) yalnızca bu tam adlar aranır; "kim", "mat" gibi kısaltmalar sözcük olarak karışabilir. */
const SUBJECT_FULL: [SubjectId, string[]][] = [
  ["mat", ["matematik"]],
  ["geo", ["geometri"]],
  ["fiz", ["fizik"]],
  ["kim", ["kimya"]],
  ["bio", ["biyoloji"]],
  ["tur", ["turkce", "turk dili ve edebiyati", "edebiyat"]],
  ["tar", ["inkilap tarihi", "tarih"]],
  ["cog", ["cografya"]],
];

function stripExamPrefix(n: string): string {
  return n.replace(/^(tyt|ayt|ydt|yks|lgs)\s+/, "").replace(/\s+(tyt|ayt)$/, "");
}

/** "Ders" sütunundaki hücre → ders. "Deneme" yazılmışsa ders "genel", tür "deneme" (bkz. subjectCell). */
export function subjectCell(raw: string): { subject?: SubjectId; deneme?: boolean } {
  const n = stripExamPrefix(norm(raw));
  if (!n) return {};
  if (/^(deneme|genel deneme|deneme sinavi)$/.test(n)) return { subject: "genel", deneme: true };
  for (const [id, words] of SUBJECT_WORDS) {
    if (words.includes(n)) return { subject: id };
  }
  // "Matematik (Türev)", "Fizik 2" gibi: ilk sözcük(ler) tam ders adıysa.
  for (const [id, words] of SUBJECT_FULL) {
    if (words.some((w) => n.startsWith(w + " "))) return { subject: id };
  }
  return {};
}

/** Serbest metinde ders adı. Bulursa dersi ve metnin dersten arınmış hâlini (özgün yazımla) döner. */
export function findSubject(text: string): { subject: SubjectId; rest: string } | null {
  const n = norm(text);
  // Satır başındaki kısaltma ("Mat - Türev", "Fiz: Elektrik") kabul edilir.
  const lead = /^\s*(?:tyt|ayt)?\s*([A-Za-zÇĞİÖŞÜçğıöşü.]+)\s*[-–—:|/]/i.exec(text);
  if (lead) {
    const s = subjectCell(lead[1]!.replace(/\.$/, ""));
    if (s.subject && s.subject !== "genel") return { subject: s.subject, rest: text.slice(lead[0].length) };
  }
  for (const [id, words] of SUBJECT_FULL) {
    for (const w of words) {
      const i = (" " + n + " ").indexOf(" " + w + " ");
      if (i >= 0) return { subject: id, rest: removeWords(text, w) };
    }
  }
  return null;
}

/** Sadeleştirilmiş sözcük dizisini özgün metinden çıkarır (aksanlı yazım korunur). */
function removeWords(text: string, normalized: string): string {
  const words = text.split(/(\s+)/);
  const target = normalized.split(" ");
  for (let i = 0; i < words.length; i++) {
    const seq: number[] = [];
    let j = i;
    let k = 0;
    while (j < words.length && k < target.length) {
      if (/^\s+$/.test(words[j]!)) {
        j++;
        continue;
      }
      if (norm(words[j]!) !== target[k]) break;
      seq.push(j);
      j++;
      k++;
    }
    if (k === target.length) {
      // Önündeki "TYT"/"AYT" sözcüğü de gider.
      const out = words.slice(0, i).join("").replace(/\b(TYT|AYT|tyt|ayt)\s*$/, "") + words.slice(j).join("");
      return out;
    }
  }
  return text;
}

/* ---------------- Tür ---------------- */

/** Tür sütunundaki hücre → tür. Anlaşılmazsa undefined. */
export function typeCell(raw: string): TaskType | undefined {
  const n = norm(raw);
  if (!n) return undefined;
  return typeFromWords(n);
}

function typeFromWords(n: string): TaskType | undefined {
  const w = " " + n + " ";
  if (/ konu tekrar/.test(w)) return "tekrar";
  if (/ deneme| mock | mock exam| practice exam| trial exam/.test(w)) return "deneme";
  if (/ tekrar| ozet | review | revision /.test(w)) return "tekrar";
  if (/ soru| test| cozum| question| practice | problem/.test(w)) return "soru";
  if (/ konu| video| anlatim| okuma| not cikar| lecture | study | reading /.test(w)) return "konu";
  return undefined;
}

/** Tür yazılmamışsa: metindeki anahtar sözcük, yoksa soru sayısı varsa "soru", değilse "konu". */
export function inferType(texts: string[], hasQuestions: boolean): { type: TaskType; guessed: boolean } {
  for (const t of texts) {
    const ty = t ? typeFromWords(norm(t)) : undefined;
    if (ty) return { type: ty, guessed: false };
  }
  return { type: hasQuestions ? "soru" : "konu", guessed: true };
}

/* ---------------- Sayılar ---------------- */

function num(s: string): number {
  return Number(s.replace(",", "."));
}

/** Sayının önünde eksi işareti var mı ("-5", "−30 dk")? */
function negative(raw: string): boolean {
  return /^\s*[-−–]\s*\d/.test(raw);
}

/** İki sayı arasında tire: "40-50", "1-2 saat", "40 – 50 dk". Saat aralığı ("09:00-10:30") değildir. */
function isRange(raw: string): boolean {
  return !/\d[:.]\d{2}\s*[-–—]/.test(raw) && /\d\s*[-–—]\s*\d/.test(raw) && !negative(raw);
}

/**
 * "25", "25 soru", "2 test". Test sayısı soruya çevrilmez (kaç sorudan oluştuğu bilinmez).
 * Tahmin yapılmaz: aralık ("40-50"), eksi sayı, ondalık ya da sözcük → seçim gerekir.
 */
export function parseQuestions(raw: string): { n?: number; tests?: number; range?: boolean; bad?: boolean } {
  const s = norm(raw);
  if (!s) return {};
  if (negative(raw)) return { bad: true };
  if (isRange(raw)) return { range: true };
  let m: RegExpExecArray | null = /(\d+) test/.exec(s);
  const tests = m ? Number(m[1]) : undefined;
  m = /(\d+) (soru|s)\b/.exec(s) ?? /^(\d+)$/.exec(s);
  if (m) return { n: Number(m[1]), tests };
  if (tests !== undefined) return { tests };
  return { bad: true };
}

/** Saat aralığı "09:00-10:30" / "09.00 – 10.30" → dakika. */
export function timeRangeMinutes(raw: string): number | null {
  const m = /(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/.exec(raw);
  if (!m) return null;
  const a = Number(m[1]) * 60 + Number(m[2]);
  const b = Number(m[3]) * 60 + Number(m[4]);
  const d = b - a;
  return d > 0 ? d : null;
}

/**
 * Süre: "40", "40 dk", "40 dakika", "40'", "1 saat", "1,5 sa", "2 sa 30 dk", "1:30", "09:00-10:30".
 * `unit`: sütun başlığı ya da koçun seçimi birimi söylüyorsa ("Süre (saat)") birimsiz sayı o birimdedir.
 * Birim yoksa birimsiz küçük sayı (1–6) ya da ondalık ("1,5") belirsizdir: saat mi dakika mı bilinemez,
 * tahmin edilmez (`unitless`). Aralık ("40-50 dk") ve eksi sayı da seçim gerektirir.
 */
/**
 * Süre metnini dakikaya çevirir. `unit`: başlıkta yazan birim ("Süre (saat)"), birimsiz bütün sayılara uygulanır.
 * `ambiguousUnit`: koçun seçtiği birim; yalnızca birimi belli olmayan sayılara ("2", "1,5") uygulanır, "45" gibi açıkça
 * dakika olan sayılara dokunmaz.
 */
export function parseMinutes(raw: string, unit?: "dk" | "saat", ambiguousUnit?: "dk" | "saat"): { n?: number; unitless?: boolean; range?: boolean; bad?: boolean } {
  const s = raw.trim();
  if (!s) return {};
  const span = timeRangeMinutes(s);
  if (span) return { n: span };
  if (negative(s)) return { bad: true };
  if (isRange(s)) return { range: true };
  const t = s.toLocaleLowerCase("tr-TR").replace(/ı/g, "i");
  let m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (m) return { n: Number(m[1]) * 60 + Number(m[2]) };
  let total = 0;
  let found = false;
  m = /(\d+(?:[.,]\d+)?)\s*(saat|sa\b|s\b|h\b)/.exec(t);
  if (m) {
    total += num(m[1]!) * 60;
    found = true;
  }
  m = /(\d+)\s*(dakika|dk|dak|'|′|min)/.exec(t);
  if (m) {
    total += Number(m[1]);
    found = true;
  }
  if (found) return { n: Math.round(total) };
  m = /^(\d+(?:[.,]\d+)?)$/.exec(t);
  if (m) {
    const v = num(m[1]!);
    if (unit === "saat") return { n: Math.round(v * 60) };
    if (unit === "dk") return { n: Math.round(v) };
    if (!Number.isInteger(v) || (v > 0 && v <= 6)) {
      if (ambiguousUnit === "saat") return { n: Math.round(v * 60) };
      if (ambiguousUnit === "dk") return { n: Math.round(v) };
      return { unitless: true };
    }
    return { n: Math.round(v) };
  }
  return { bad: true };
}

/* ---------------- Başlıklar ---------------- */

export type Field = "day" | "date" | "subject" | "type" | "topic" | "title" | "source" | "questions" | "tests" | "minutes" | "note" | "status" | "time";

/** Sütun başlığı eş anlamlıları (sadeleştirilmiş). Önce tam eşleşme, sonra en uzun önek. */
const HEADER_WORDS: [Field, string[]][] = [
  ["day", ["gun", "gunler", "gun adi", "gun tarih", "day", "days", "weekday"]],
  ["date", ["tarih", "tarihi", "date", "son tarih", "teslim tarihi", "due date"]],
  ["subject", ["ders", "dersler", "ders adi", "dersin adi", "konu dersi", "brans", "branslar", "alan", "subject", "course", "lesson"]],
  ["type", ["tur", "turu", "gorev turu", "gorev tipi", "calisma turu", "calisma tipi", "calisma sekli", "tip", "aktivite", "etkinlik turu", "type", "activity", "task type"]],
  ["topic", ["konu", "konular", "konu adi", "konu basligi", "baslik", "unite", "kazanim", "topic", "topics", "unit"]],
  ["title", ["gorev", "gorev adi", "yapilacak", "yapilacak calisma", "yapilacaklar", "odev", "odevler", "calisma", "etkinlik", "task", "assignment", "homework"]],
  ["source", ["kaynak", "yayin", "kitap", "kaynak yayin", "kaynak kitap", "yayinevi", "source", "book"]],
  ["questions", ["soru", "soru sayisi", "hedef soru", "soru adedi", "adet", "test veya soru sayisi", "soru test", "test soru", "soru hedefi", "questions", "question count", "number of questions"]],
  ["tests", ["test", "test sayisi", "test adedi", "tests"]],
  ["minutes", ["sure", "sure dk", "sure dakika", "sure saat", "dakika", "dk", "hedef sure", "calisma suresi", "sure hedefi", "duration", "minutes", "hours", "time spent"]],
  ["note", ["not", "notlar", "aciklama", "aciklamalar", "koc notu", "yonerge", "yonergeler", "description", "note", "notes", "comment", "comments"]],
  ["status", ["durum", "durumu", "status"]],
  ["time", ["saat", "saat araligi", "saatler", "zaman", "etut", "seans", "ders saati", "time", "time slot"]],
];

/** Sütun alanlarının arayüzdeki adları (sütun eşleşmesi seçimi). */
export const FIELD_LABEL: Record<Field, string> = {
  day: "Gün",
  date: "Tarih",
  subject: "Ders",
  type: "Tür",
  topic: "Konu",
  title: "Görev adı",
  source: "Kaynak",
  questions: "Soru sayısı",
  tests: "Test sayısı",
  minutes: "Süre",
  note: "Açıklama",
  status: "Durum",
  time: "Saat aralığı",
};

/** Bir satırda tek değer alan alanlar: bu alanlardan birine iki sütun eşleşirse hangisinin kullanılacağı koça sorulur. */
export const SINGLE_FIELDS: readonly Field[] = ["day", "date", "subject", "type", "topic", "title", "questions", "tests", "minutes", "status", "time"];

export function headerField(raw: string): Field | null {
  const n = norm(raw);
  if (!n) return null;
  for (const [f, words] of HEADER_WORDS) if (words.includes(n)) return f;
  let best: { f: Field; len: number } | null = null;
  for (const [f, words] of HEADER_WORDS) {
    for (const w of words) {
      if (n.startsWith(w + " ") && (!best || w.length > best.len)) best = { f, len: w.length };
    }
  }
  return best?.f ?? null;
}

/** "Süre (saat)" / "Süre (dk)": süre sütununun birimi başlıkta yazıyorsa. */
export function headerUnit(raw: string): "saat" | "dk" | undefined {
  const n = norm(raw);
  if (/\b(saat|sa|hours?|hrs?)\b/.test(n) && !/aralik/.test(n)) return "saat";
  if (/\b(dk|dakika|dak|min|minutes?)\b/.test(n)) return "dk";
  return undefined;
}

/* ---------------- Durum (dışa aktarılan dosyanın yeniden yüklenmesi) ---------------- */

/** "Tamamlandı", "Kısmen", "Atlandı": öğrencinin işaretlediği görev; yeniden yüklemede değiştirilmez. */
export function statusIsFinal(raw: string): boolean {
  const n = norm(raw);
  return /^(tamamlandi|tamam|bitti|kismen|atlandi|yapildi)$/.test(n);
}

/* ---------------- Serbest metin ---------------- */

export interface FreeParse {
  subject?: SubjectId;
  type?: TaskType;
  topic: string;
  questions?: number;
  tests?: number;
  minutes?: number;
  day?: number;
  date?: string;
}

/**
 * Tek satırlık serbest metin: "Matematik - Türev 40 soru (60 dk)", "Pzt: Fizik elektrik tekrar 45 dk".
 * Dersi, sayıları ve tür sözcüklerini çıkarır; kalan metin konu olur.
 */
export function parseFree(text: string, ref: string): FreeParse {
  let rest = " " + text.replace(/\s+/g, " ").trim() + " ";
  const out: FreeParse = { topic: "" };
  const dp = dayPrefix(rest);
  if (dp) {
    out.day = dp.day;
    // Gün adını ve ardındaki ayıracı at.
    rest = " " + rest.trim().replace(/^[^\s:–—-]+\.?\s*(?:\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?)?\s*[:–—-]?/, "") + " ";
  }
  const date = /\b(\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?)\b/.exec(rest);
  if (date) {
    const d = parseDate(date[1]!, ref);
    if (d) {
      out.date = d;
      rest = rest.replace(date[0], " ");
    }
  }
  const range = /(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/.exec(rest);
  if (range) {
    out.minutes = timeRangeMinutes(range[0]) ?? undefined;
    rest = rest.replace(range[0], " ");
  }
  const q = /(\d+)\s*(?:soru|SORU|Soru)\b/.exec(rest);
  if (q) {
    out.questions = Number(q[1]);
    rest = rest.replace(q[0], " ");
  }
  const t = /(\d+)\s*(?:test|Test|TEST)\b/.exec(rest);
  if (t) {
    out.tests = Number(t[1]);
    rest = rest.replace(t[0], " ");
  }
  const h = /(\d+(?:[.,]\d+)?)\s*(?:saat|Saat|sa\.?)(?=[\s,;)]|$)/.exec(rest);
  if (h) {
    out.minutes = (out.minutes ?? 0) + Math.round(num(h[1]!) * 60);
    rest = rest.replace(h[0], " ");
  }
  const mn = /(\d+)\s*(?:dakika|Dakika|dk\.?|DK|dak\.?|['′])/.exec(rest);
  if (mn) {
    out.minutes = (out.minutes ?? 0) + Number(mn[1]);
    rest = rest.replace(mn[0], " ");
  }
  const s = findSubject(rest);
  if (s) {
    out.subject = s.subject;
    rest = s.rest;
  }
  const ty = typeFromWords(norm(rest));
  if (ty) out.type = ty;
  out.topic = tidy(rest);
  if (!out.subject && out.type === "deneme") out.subject = "genel";
  return out;
}

/** Ayıraç ve boş parantez kalıntılarını temizler. */
export function tidy(s: string): string {
  return s
    .replace(/\(\s*[,;]?\s*\)/g, " ")
    .replace(/\[\s*\]/g, " ")
    .replace(/\s+([,;:.])/g, "$1")
    .replace(/^[\s,;:|/–—.-]+|[\s,;:|/–—-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
