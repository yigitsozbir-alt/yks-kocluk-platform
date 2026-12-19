/**
 * Okunan tabloyu (satır × sütun metin) haftalık program satırlarına çevirir.
 * Üç düzen tanınır:
 *  - "satir": her satır bir görev; başlık satırında Gün/Tarih, Ders, Tür, Konu, Soru, Süre… sütunları.
 *  - "gun-sutun": günler sütun başlığıdır (Pazartesi … Pazar); her hücre bir ya da birkaç görev.
 *  - "metin": başlık yoksa her satır serbest metin olarak okunur ("Pzt - Matematik Türev 40 soru").
 * Anlaşılamayan değer tahmin edilmez: satır "seçim gerekiyor" diye işaretlenir (issues).
 */
import type { SubjectId, TaskType } from "@/data/types";
import {
  FIELD_LABEL,
  SINGLE_FIELDS,
  UNREADABLE,
  clean,
  dayOnly,
  dayPrefix,
  findSubject,
  headerField,
  headerUnit,
  inferType,
  norm,
  parseDate,
  parseFree,
  parseMinutes,
  parseQuestions,
  statusIsFinal,
  subjectCell,
  tidy,
  timeRangeMinutes,
  typeCell,
  weekdayIndex,
  type Field,
} from "./metin";

export type { Field } from "./metin";
export { FIELD_LABEL } from "./metin";

export interface ProgramContext {
  /** Gün adıyla yazılmış satırların yerleşeceği haftanın pazartesisi (YYYY-AA-GG). */
  weekStart: string;
  /** Bugünden önceki günler atlanır. */
  today: string;
  /** Bu günden sonraki tarihler atlanır (ör. ekranda planlanabilen son gün). Yoksa bugünden altı ay. */
  lastDay?: string;
}

/**
 * Koçun seçmesi gereken alan. Metinler alanın adıyla başlar ("Gün …", "Ders …", "Tür …", "Konu …",
 * "Soru sayısı …", "Süre …"); taslak görevde (Task.review) bu başlangıçla hangi alanın eksik olduğu bulunur.
 */
export type IssueField = "date" | "subject" | "type" | "topic" | "questions" | "minutes";
export interface RowIssue {
  field: IssueField;
  text: string;
}

const ISSUE_NAME: Record<IssueField, string> = { date: "Gün", subject: "Ders", type: "Tür", topic: "Konu", questions: "Soru sayısı", minutes: "Süre" };

export interface ProgramRow {
  /** Dosyadaki satır numarası (1'den başlar); mesajlarda gösterilir. */
  source: number;
  date?: string;
  subject?: SubjectId;
  type: TaskType;
  topic: string;
  title?: string;
  description?: string;
  targetQuestions?: number;
  targetMinutes: number;
  /** Koçun seçmesi gereken alanlar. Bunlar çözülmeden görev atanmaz. */
  issues: RowIssue[];
  /** Bilgi: okurken yapılan dönüştürmeler (ör. "Konu kısaltıldı"). */
  hints: string[];
  /** Dosyada aynı görev daha önce geçti: o satırın numarası. Yinelenen satır kendiliğinden atanmaz. */
  duplicateOf?: number;
}

/** Satır düzeninde bir sütun: başlığı, okuyucunun bulduğu alan ve kullanılan alan (koç değiştirmiş olabilir). */
export interface ColumnInfo {
  index: number;
  header: string;
  auto: Field | null;
  field: Field | null;
  /** Başlığın altında en az bir dolu hücre var. */
  hasData: boolean;
}

export interface SkippedRow {
  source: number;
  reason: string;
  text: string;
}

export interface ProgramResult {
  layout: "satir" | "gun-sutun" | "metin";
  rows: ProgramRow[];
  skipped: SkippedRow[];
  /** Bilgi notları (varsayılan süre, tür kuralı …). */
  notes: string[];
  /** Koçun mutlaka görmesi gerekenler (okunmayan satır/sayfa, belirsiz sütun …). */
  warnings: string[];
  /** Satır düzeninde sütunlar ve eşleşmeleri; koç değiştirebilir. */
  columns?: ColumnInfo[];
  /** Birden çok sütunun eşleştiği tek değerli alanlar: koç seçene kadar bu alanlar okunmaz. */
  ambiguous: Field[];
  /** Süre birimi belli olmayan satır sayısı (birimsiz "2", "1,5"). */
  unitless: number;
  /** Kullanılan süre birimi: başlıktan ("Süre (saat)") ya da koçun seçiminden. */
  minutesUnit?: "dk" | "saat";
}

export const DEFAULT_MINUTES: Record<TaskType, number> = { konu: 45, soru: 40, tekrar: 30, deneme: 165 };
const TOPIC_MAX = 80;
const DESC_MAX = 280;

function plusDays(day: string, n: number): string {
  const t = Date.parse(day + "T00:00:00Z") + n * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

/** Mesajlarda tarih: Excel tarih hücresi ISO (2026-12-16) okunur, koça 16.12.2026 olarak gösterilir. */
function showDates(text: string): string {
  return text.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, "$3.$2.$1");
}

/* ---------------- Ara kayıt ---------------- */

interface Draft {
  source: number;
  whenText: string;
  date?: string;
  dayIdx?: number;
  subjectText: string;
  subject?: SubjectId;
  deneme?: boolean;
  typeText: string;
  type?: TaskType;
  topic: string;
  title: string;
  src: string;
  note: string;
  questionsText: string;
  testsText: string;
  minutesText: string;
  minutesUnit?: "dk" | "saat";
  /** Koçun birimi belli olmayan süreler için seçtiği birim. */
  ambiguousUnit?: "dk" | "saat";
  questions?: number;
  tests?: number;
  minutes?: number;
  raw: string;
  /** Okunamayan (formül/hata) ya da belirsiz sütundan gelen alanlar: koç seçene kadar boş kalır. */
  blocked: RowIssue[];
  /** Gün ve tarih birbirini tutmuyor. */
  dateConflict?: string;
}

function emptyDraft(source: number, raw: string): Draft {
  return { source, whenText: "", subjectText: "", typeText: "", topic: "", title: "", src: "", note: "", questionsText: "", testsText: "", minutesText: "", raw, blocked: [] };
}

interface Acc {
  ctx: ProgramContext;
  rows: ProgramRow[];
  skipped: SkippedRow[];
  defaultMinutes: number;
  guessedType: number;
  unitless: number;
  unreadable: number;
}

/** Metinde okunamayan hücre işareti var mı; varsa işaretten arınmış hâli ve hata kodu. */
function unmark(s: string): { text: string; bad: boolean; code: string } {
  if (!s.includes(UNREADABLE)) return { text: s, bad: false, code: "" };
  const code = /\uE000(#[^\s\uE000]*)/.exec(s)?.[1] ?? "";
  return { text: clean(s.replace(/\uE000(#[^\s\uE000]*)?/g, " ")), bad: true, code };
}

function cut(s: string, max: number): string {
  if (s.length <= max) return s;
  const sp = s.lastIndexOf(" ", max - 1);
  return s.slice(0, sp > max * 0.6 ? sp : max - 1).trimEnd() + "…";
}

const TYPE_PHRASES = ["soru cozumu", "soru cozme", "konu anlatimi", "konu calismasi", "test cozumu"];

/** Konu metnindeki tür sözlerini ("soru çözümü") atar; geriye bir şey kalmıyorsa dokunmaz. */
function stripTypePhrases(s: string): string {
  let out = s;
  for (const p of TYPE_PHRASES) {
    const words = out.split(/\s+/);
    const target = p.split(" ");
    for (let i = 0; i + target.length <= words.length; i++) {
      if (target.every((t, k) => norm(words[i + k]!) === t)) {
        const next = tidy([...words.slice(0, i), ...words.slice(i + target.length)].join(" "));
        if (next) out = next;
        break;
      }
    }
  }
  return out;
}

function finalize(d: Draft, acc: Acc): void {
  const issues: RowIssue[] = [];
  const hints: string[] = [];
  const { ctx } = acc;
  const blocked = (f: IssueField) => d.blocked.some((b) => b.field === f);
  for (const b of d.blocked) if (!issues.some((i) => i.field === b.field)) issues.push(b);

  // Gün / tarih
  let date = d.date;
  if (!date && d.dayIdx !== undefined) date = plusDays(ctx.weekStart, d.dayIdx);
  if (d.dateConflict || blocked("date")) date = undefined;
  if (date && date < ctx.today) {
    acc.skipped.push({ source: d.source, reason: "Geçmiş gün", text: d.raw });
    return;
  }
  if (date && date > (ctx.lastDay ?? plusDays(ctx.today, 183))) {
    acc.skipped.push({ source: d.source, reason: ctx.lastDay ? "Planlanabilen haftaların dışında" : "Altı aydan ileride", text: d.raw });
    return;
  }
  if (d.dateConflict) issues.push({ field: "date", text: d.dateConflict });
  else if (!date && !blocked("date")) issues.push({ field: "date", text: d.whenText ? `Gün anlaşılmadı: “${d.whenText}”` : "Gün yazılmamış" });

  // Sayılar
  let questions = d.questions;
  let tests = d.tests;
  if (d.questionsText) {
    const q = parseQuestions(d.questionsText);
    if (q.range) issues.push({ field: "questions", text: `Soru sayısı aralık olarak yazılmış (“${d.questionsText}”); tek sayı seç` });
    else if (q.bad) issues.push({ field: "questions", text: `Soru sayısı anlaşılmadı: “${d.questionsText}”` });
    questions = q.n ?? questions;
    tests = q.tests ?? tests;
  }
  if (d.testsText) {
    const t = parseQuestions(d.testsText);
    if (t.n !== undefined && t.tests === undefined) tests = t.n;
    else if (t.tests !== undefined) tests = t.tests;
  }
  if (questions !== undefined && (questions < 1 || questions > 300)) {
    issues.push({ field: "questions", text: `Soru sayısı 1–300 olmalı (“${d.questionsText || questions}”)` });
    questions = undefined;
  }

  // Tür
  let type = d.type;
  if (d.deneme) type = "deneme";
  if (!type && d.typeText) {
    type = typeCell(d.typeText);
    if (!type) {
      type = inferType([d.title, d.topic, d.note], questions !== undefined).type;
      issues.push({ field: "type", text: `Tür anlaşılmadı: “${d.typeText}”` });
    }
  }
  if (!type) {
    const inf = inferType([d.title, d.topic, d.note], questions !== undefined);
    // Tür yazılmamışsa konu metnindeki bir sözcük ("Türev konu anlatımı", "Mol tekrarı") yazılmış soru sayısından güçlü
    // değildir: sayılı satır Soru olur (nottaki kural). Tür hücresinde açıkça "Konu" yazıyorsa çelişki koça sorulur (aşağıda).
    const byCount = questions !== undefined && (inf.type === "konu" || inf.type === "tekrar");
    type = byCount ? "soru" : inf.type;
    if ((inf.guessed || byCount) && !blocked("type")) acc.guessedType++;
  }

  // Ders
  let subject = d.subject;
  if (!subject && d.subjectText) {
    const s = subjectCell(d.subjectText);
    subject = s.subject;
    if (s.deneme) type = "deneme";
  }
  if (!subject && type === "deneme" && !blocked("subject")) subject = "genel";
  if (!subject && !blocked("subject")) issues.push({ field: "subject", text: d.subjectText ? `Ders anlaşılmadı: “${d.subjectText}”` : "Ders yazılmamış" });

  // Konu çalışması ve tekrar soru hedefi taşımaz (görev formuyla aynı kural). Soru sayısı yazılmışsa hangisinin
  // doğru olduğu bilinmez: tür ya da sayı sessizce değiştirilmez, koç seçer.
  if ((type === "konu" || type === "tekrar") && questions !== undefined && !issues.some((i) => i.field === "type")) {
    issues.push({ field: "type", text: `Tür ile soru sayısı uyuşmuyor: ${type === "konu" ? "konu çalışmasına" : "tekrara"} ${questions} soru yazılmış; türü ya da soru sayısını seç` });
  }

  // Soru çözümü ve deneme soru sayısı ister (görev formuyla aynı kural); sayı tahmin edilmez.
  if ((type === "soru" || type === "deneme") && questions === undefined && !issues.some((i) => i.field === "questions") && !blocked("questions")) {
    issues.push({ field: "questions", text: tests ? `Soru sayısı yazılmamış (${tests} test yazılmış)` : "Soru sayısı yazılmamış" });
  }

  // Süre
  let minutes = d.minutes;
  if (d.minutesText) {
    const m = parseMinutes(d.minutesText, d.minutesUnit, d.ambiguousUnit);
    if (m.range) issues.push({ field: "minutes", text: `Süre aralık olarak yazılmış (“${d.minutesText}”); tek değer seç` });
    else if (m.unitless) {
      issues.push({ field: "minutes", text: `Süre birimi belli değil (“${d.minutesText}”): saat mi, dakika mı?` });
      acc.unitless++;
    } else if (m.bad) issues.push({ field: "minutes", text: `Süre anlaşılmadı: “${d.minutesText}”` });
    minutes = m.n ?? minutes;
  }
  if (minutes !== undefined && (minutes < 5 || minutes > 600)) {
    issues.push({ field: "minutes", text: `Süre 5–600 dakika olmalı (“${d.minutesText || minutes}”)` });
    minutes = undefined;
  }
  if (minutes === undefined) {
    minutes = DEFAULT_MINUTES[type];
    if (!issues.some((i) => i.field === "minutes")) acc.defaultMinutes++;
  }

  // Konu, görev adı, açıklama
  let topic = stripTypePhrases(clean(d.topic));
  let title = clean(d.title) || undefined;
  if (!topic && title) {
    topic = title;
    title = undefined;
  }
  if (title && norm(title) === norm(topic)) title = undefined;
  if (!topic && !blocked("topic")) {
    if (type === "deneme") topic = subject && subject !== "genel" ? "Branş denemesi" : "Deneme";
    else issues.push({ field: "topic", text: "Konu yazılmamış" });
  }
  if (topic) topic = topic[0]!.toLocaleUpperCase("tr-TR") + topic.slice(1);
  let fullTopic = "";
  if (topic.length > TOPIC_MAX) {
    // Konu kısaltılır ama metin kaybolmaz: tamamı açıklamaya yazılır.
    fullTopic = topic;
    hints.push("Konu 80 karakterden uzundu; kısaltıldı, tamamı açıklamaya eklendi");
    topic = cut(topic, TOPIC_MAX);
  }
  if (title && title.length > TOPIC_MAX) title = cut(title, TOPIC_MAX);
  const descParts = [fullTopic ? `Konu: ${fullTopic}` : "", clean(d.note), d.src ? `Kaynak: ${clean(d.src)}` : "", tests ? `${tests} test` : ""].filter(Boolean);
  let description = descParts.join(". ") || undefined;
  if (description && description.length > DESC_MAX) {
    hints.push("Açıklama 280 karakterle kısaltıldı");
    description = cut(description, DESC_MAX);
  }

  acc.rows.push({ source: d.source, date, subject, type, topic, title, description, targetQuestions: questions, targetMinutes: minutes, issues, hints });
}

/* ---------------- Başlık bulma ---------------- */

export interface HeaderInfo {
  fields: (Field | null)[];
  score: number;
  dayCols: { col: number; day?: number; date?: string }[];
}

export function headerInfo(cells: string[], ref: string): HeaderInfo {
  const fields = cells.map((c) => (c && c.length <= 40 ? headerField(c) : null));
  const distinct = new Set(fields.filter(Boolean));
  const dayCols: HeaderInfo["dayCols"] = [];
  cells.forEach((c, col) => {
    if (!c || c.length > 40) return;
    const day = dayOnly(c);
    if (day !== null) dayCols.push({ col, day, date: /\d/.test(c) ? (parseDate(c, ref) ?? undefined) : undefined });
  });
  return { fields, score: distinct.size, dayCols };
}

function isUsefulHeader(h: HeaderInfo): boolean {
  const f = new Set(h.fields);
  return h.score >= 2 && (f.has("subject") || f.has("topic") || f.has("title"));
}

/** En iyi başlık satırı (ilk 30 satırda). Gün sütunlu düzen, ≥3 gün adı olan satırdır. */
export function findHeader(grid: string[][], ref: string): { index: number; info: HeaderInfo; layout: "satir" | "gun-sutun" } | null {
  let best: { index: number; info: HeaderInfo; layout: "satir" | "gun-sutun"; rank: number } | null = null;
  for (let i = 0; i < Math.min(grid.length, 30); i++) {
    const info = headerInfo(grid[i] ?? [], ref);
    let rank = 0;
    let layout: "satir" | "gun-sutun" = "satir";
    if (info.dayCols.length >= 3) {
      rank = 3 + info.dayCols.length;
      layout = "gun-sutun";
    } else if (isUsefulHeader(info)) rank = info.score;
    if (rank > 0 && (!best || rank > best.rank)) best = { index: i, info, layout, rank };
  }
  return best ? { index: best.index, info: best.info, layout: best.layout } : null;
}

/* ---------------- Düzenler ---------------- */

export interface InterpretOptions {
  /** PDF: ders ve gün sütunu boş satır, bir önceki satırın devamıdır (kaydırılmış uzun metin). */
  continuation?: boolean;
  /** Koçun seçtiği sütun eşleşmesi (sütun sırasıyla; null = kullanma). Verilmezse başlıklardan bulunur. */
  mapping?: (Field | null)[];
  /** Birimi belli olmayan sürelerin ("2", "1,5") birimi (koçun seçimi). "45" gibi açıkça dakika olanlara uygulanmaz. */
  minutesUnit?: "dk" | "saat";
  /** Excel'de gizli satırlar (0 tabanlı): okunmaz, "atlandı" listesinde gösterilir. */
  hiddenRows?: number[];
}

export function interpretGrid(grid: string[][], ctx: ProgramContext, opts: InterpretOptions = {}): ProgramResult {
  const acc: Acc = { ctx, rows: [], skipped: [], defaultMinutes: 0, guessedType: 0, unitless: 0, unreadable: 0 };
  const notes: string[] = [];
  const warnings: string[] = [];
  const header = findHeader(grid, ctx.weekStart);
  const hidden = new Set(opts.hiddenRows ?? []);
  let layout: ProgramResult["layout"];
  let columns: ColumnInfo[] | undefined;
  let ambiguous: Field[] = [];
  let minutesUnit: ProgramResult["minutesUnit"];
  if (!header) {
    layout = "metin";
    readLines(grid, acc, hidden);
    notes.push("Dosyada tablo başlığı bulunamadı; satırlar metin olarak okundu. Atamadan önce kontrol et.");
  } else if (header.layout === "gun-sutun") {
    layout = "gun-sutun";
    readDayColumns(grid, header.index, header.info, acc, opts, hidden);
    notes.push("Günler sütun başlığı olarak okundu; her hücre bir görev sayıldı.");
  } else {
    layout = "satir";
    const r = readRows(grid, header.index, header.info, acc, opts, hidden);
    columns = r.columns;
    ambiguous = r.ambiguous;
    minutesUnit = r.unit;
    for (const f of ambiguous) {
      const names = columns.filter((c) => c.field === f).map((c) => `“${c.header || `${c.index + 1}. sütun`}”`);
      warnings.push(`${FIELD_LABEL[f]} için ${names.length} sütun var (${names.join(", ")}). Sütun eşleşmesinden hangisinin kullanılacağını seç; seçene kadar bu sütunlar okunmaz.`);
    }
    const unknown = columns.filter((c) => c.hasData && !c.field);
    if (unknown.length) {
      const names = unknown.map((c) => (c.header ? `“${c.header}”` : `başlıksız ${c.index + 1}. sütun`));
      notes.push(`Okunmayan sütunlar: ${names.join(", ")}. Görev bilgisi içeriyorsa sütun eşleşmesinden bir alana bağla.`);
    }
  }
  if (acc.unreadable) warnings.push(`${acc.unreadable} hücrenin değeri okunamadı (formül sonucu kayıtlı değil ya da hata değeri var). Dosyayı Excel’de açıp kaydet ya da o satırları düzelt.`);
  if (acc.defaultMinutes) {
    notes.push(`Süresi yazılmamış ${acc.defaultMinutes} satıra türüne göre süre verildi (Konu ${DEFAULT_MINUTES.konu} dk, Soru ${DEFAULT_MINUTES.soru} dk, Tekrar ${DEFAULT_MINUTES.tekrar} dk, Deneme ${DEFAULT_MINUTES.deneme} dk).`);
  }
  if (acc.guessedType) notes.push(`Türü yazılmamış ${acc.guessedType} satırda soru sayısı olanlara Soru, olmayanlara Konu seçildi.`);
  markDuplicates(acc.rows);
  return { layout, rows: acc.rows, skipped: acc.skipped, notes, warnings, columns, ambiguous, unitless: acc.unitless, minutesUnit };
}

/** Görevin karşılaştırma anahtarı: aynı gün, ders, tür, konu, görev adı ve hedefler. */
export function taskKey(r: { date?: string; subject?: string; type: string; topic: string; title?: string; targetQuestions?: number; targetMinutes: number }): string {
  return [r.date ?? "", r.subject ?? "", r.type, norm(r.topic), norm(r.title ?? ""), r.targetQuestions ?? "", r.targetMinutes].join("|");
}

/** Dosyada aynı görev ikinci kez geçiyorsa işaretler (ilk geçtiği satır numarasıyla). */
function markDuplicates(rows: ProgramRow[]): void {
  const seen = new Map<string, number>();
  for (const r of rows) {
    const k = taskKey(r);
    const first = seen.get(k);
    if (first !== undefined) r.duplicateOf = first;
    else seen.set(k, r.source);
  }
}

function rowText(cells: string[]): string {
  return cells.map((c) => clean((c ?? "").replace(/\uE000(#[^\s\uE000]*)?/g, " "))).filter(Boolean).join(" | ");
}

const FIELD_ISSUE: Partial<Record<Field, IssueField>> = {
  day: "date",
  date: "date",
  subject: "subject",
  type: "type",
  topic: "topic",
  title: "topic",
  questions: "questions",
  tests: "questions",
  minutes: "minutes",
  time: "minutes",
};

function readRows(
  grid: string[][],
  hIndex: number,
  info: HeaderInfo,
  acc: Acc,
  opts: InterpretOptions,
  hidden: Set<number>,
): { columns: ColumnInfo[]; ambiguous: Field[]; unit?: "dk" | "saat" } {
  const header = grid[hIndex] ?? [];
  let width = header.length;
  for (let r = hIndex + 1; r < grid.length; r++) width = Math.max(width, grid[r]?.length ?? 0);
  const fields: (Field | null)[] = Array.from({ length: width }, (_, i) => (opts.mapping ? (opts.mapping[i] ?? null) : (info.fields[i] ?? null)));
  const cols = new Map<Field, number[]>();
  fields.forEach((f, i) => {
    if (f) cols.set(f, [...(cols.get(f) ?? []), i]);
  });
  // Tek değerli bir alana iki sütun eşleştiyse hangisinin doğru olduğu bilinemez: koç seçene kadar okunmaz.
  const ambiguous = new Set<Field>(SINGLE_FIELDS.filter((f) => (cols.get(f)?.length ?? 0) > 1));
  const minuteCols = ambiguous.has("minutes") ? [] : (cols.get("minutes") ?? []);
  // Başlıktaki birim ("Süre (saat)") bütün birimsiz sürelere uygulanır; koçun seçimi yalnızca birimi belli olmayanlara.
  const headerU = minuteCols.length ? headerUnit(header[minuteCols[0]!] ?? "") : undefined;
  const hasData = new Array<boolean>(width).fill(false);

  /** Alanın hücre metni; okunamayan hücre (formül/hata) ya da belirsiz sütun `blocked` listesine yazılır. */
  const pickFor = (d: Draft | null, cells: string[], f: Field, sep = ". "): string => {
    const idx = cols.get(f) ?? [];
    if (ambiguous.has(f)) {
      const any = idx.some((i) => clean(cells[i] ?? ""));
      const issue = FIELD_ISSUE[f];
      if (d && any && issue && !d.blocked.some((b) => b.field === issue)) d.blocked.push({ field: issue, text: `${ISSUE_NAME[issue]} sütunu belirsiz: ${idx.length} sütun eşleşti; sütun eşleşmesinden birini seç` });
      return "";
    }
    const parts: string[] = [];
    for (const i of idx) {
      const u = unmark(cells[i] ?? "");
      if (u.bad && d) {
        acc.unreadable++;
        const issue = FIELD_ISSUE[f];
        if (issue && !d.blocked.some((b) => b.field === issue)) d.blocked.push({ field: issue, text: `${ISSUE_NAME[issue]} hücresi okunamadı${u.code ? ` (${u.code})` : ""}: formül sonucu yok ya da hata var` });
      }
      if (u.text) parts.push(u.text);
    }
    return parts.join(sep);
  };

  let lastWhen: { text: string; date?: string; dayIdx?: number; conflict?: string } | null = null;
  let prev: Draft | null = null;
  const pending: Draft[] = [];

  for (let r = hIndex + 1; r < grid.length; r++) {
    const cells = grid[r] ?? [];
    const filled = cells.filter((c) => c && c.trim());
    if (!filled.length) continue;
    cells.forEach((c, i) => {
      if (c && c.trim()) hasData[i] = true;
    });
    const text = rowText(cells);
    if (hidden.has(r)) {
      acc.skipped.push({ source: r + 1, reason: "Excel’de gizli satır", text });
      continue;
    }
    // Sayfa başında tekrarlanan başlık satırı
    const hi = headerInfo(cells, acc.ctx.weekStart);
    if (hi.score >= info.score && hi.score >= 2) continue;
    if (filled.some((c) => /^toplam\b/.test(norm(c)))) continue;
    // Gün başlığı satırı ("Pazartesi", "Salı 15.12")
    if (filled.length <= 2) {
      const joined = filled.join(" ");
      const d = dayOnly(joined);
      const date = parseDate(joined, acc.ctx.weekStart);
      const onlyDate = !!date && /^[\d\s./-]+$/.test(joined.trim());
      if (d !== null || onlyDate) {
        const conflict = d !== null && date && weekdayIndex(date) !== d ? `Gün ve tarih uyuşmuyor: “${showDates(clean(joined))}”` : undefined;
        lastWhen = { text: clean(joined), date: date ?? undefined, dayIdx: d ?? undefined, conflict };
        prev = null;
        continue;
      }
    }
    // Not satırı: bütün sütunlara yayılmış tek metin (birleştirilmiş hücre, PDF'te tablo altı paragraf) ya da yalnızca
    // gün/tarih sütununda gün başlığı olmayan metin ("Genel notlar", "Pazar günü dinlen."). Görev bilgisi yoktur.
    const filledIdx = cells.flatMap((c, i) => (c && c.trim() ? [i] : []));
    const whenCols = [...(cols.get("day") ?? []), ...(cols.get("date") ?? [])];
    const banner = width >= 3 && filledIdx.length >= width && cells.every((c) => c === cells[0]);
    if (banner || (whenCols.length && filledIdx.every((i) => whenCols.includes(i)))) {
      // Gün adıyla başlayan not ("Pazar günü dinlen.") sonraki satırların gününü yine belirler; başka not günü sıfırlar.
      const joined = filled.join(" ");
      const dp = banner ? null : dayPrefix(joined);
      const date = banner ? null : parseDate(joined, acc.ctx.weekStart);
      lastWhen = dp || date ? { text: clean(joined), date: date ?? undefined, dayIdx: dp?.day } : null;
      acc.skipped.push({ source: r + 1, reason: "Not satırı; görev bilgisi yok", text: banner ? clean(cells[0]!) : text });
      prev = null;
      continue;
    }

    const d = emptyDraft(r + 1, text);
    const dateCell = pickFor(d, cells, "date", " ");
    const dayCell = pickFor(d, cells, "day", " ");
    const whenText = [dateCell, dayCell].filter(Boolean).join(" ");
    const subjectText = pickFor(d, cells, "subject", " ");
    const typeText = pickFor(d, cells, "type", " ");
    const questionsText = pickFor(d, cells, "questions", " ");
    const minutesText = pickFor(d, cells, "minutes", " ");
    const testsText = pickFor(d, cells, "tests", " ");
    const timeText = pickFor(d, cells, "time", " ");

    if (opts.continuation && prev && !whenText && !subjectText && !typeText && !questionsText && !minutesText && !testsText && !d.blocked.length) {
      const add = (a: string, b: string) => (b ? (a ? `${a} ${b}` : b) : a);
      prev.topic = add(prev.topic, pickFor(null, cells, "topic", " "));
      prev.title = add(prev.title, pickFor(null, cells, "title", " "));
      prev.src = add(prev.src, pickFor(null, cells, "source", " "));
      prev.note = add(prev.note, pickFor(null, cells, "note", " "));
      prev.raw = `${prev.raw} ${text}`;
      continue;
    }

    const status = ambiguous.has("status") ? "" : unmark((cols.get("status") ?? []).map((i) => cells[i] ?? "").join(" ")).text;
    if (whenText) {
      const date = (dateCell && parseDate(dateCell, acc.ctx.weekStart, true)) || parseDate(whenText, acc.ctx.weekStart);
      const dp = dayPrefix(dayCell) ?? dayPrefix(whenText);
      const conflict = date && dp && weekdayIndex(date) !== dp.day ? `Gün ve tarih uyuşmuyor: “${showDates(clean(whenText))}”` : undefined;
      lastWhen = { text: whenText, date: date ?? undefined, dayIdx: dp?.day, conflict };
    }
    if (lastWhen) {
      d.whenText = lastWhen.text;
      d.date = lastWhen.date;
      d.dayIdx = lastWhen.dayIdx;
      d.dateConflict = lastWhen.conflict;
    }
    d.subjectText = subjectText;
    d.typeText = typeText;
    d.topic = pickFor(d, cells, "topic", " ");
    d.title = pickFor(d, cells, "title", " ");
    d.src = pickFor(d, cells, "source");
    d.note = pickFor(d, cells, "note");
    d.questionsText = questionsText;
    d.testsText = testsText;
    d.minutesText = minutesText;
    d.minutesUnit = headerU;
    d.ambiguousUnit = opts.minutesUnit;
    if (!minutesText && timeText) d.minutes = timeRangeMinutes(timeText) ?? undefined;
    // Ders hücresi boşsa konu metninde ders adı aranır ("Matematik - Türev").
    if (!subjectText && d.topic && !d.blocked.some((b) => b.field === "subject")) {
      const fs = findSubject(d.topic);
      if (fs) {
        d.subject = fs.subject;
        d.topic = tidy(fs.rest);
      }
    }
    if (status && statusIsFinal(status)) {
      acc.skipped.push({ source: r + 1, reason: "Öğrenci işaretlemiş; değiştirilmez", text });
      prev = null;
      continue;
    }
    pending.push(d);
    prev = d;
  }
  for (const d of pending) finalize(d, acc);

  const columns: ColumnInfo[] = [];
  for (let i = 0; i < width; i++) {
    const h = clean(unmark(header[i] ?? "").text);
    if (!h && !hasData[i]) continue;
    columns.push({ index: i, header: h, auto: info.fields[i] ?? null, field: fields[i] ?? null, hasData: hasData[i]! });
  }
  return { columns, ambiguous: [...ambiguous], unit: headerU ?? opts.minutesUnit };
}

function readDayColumns(grid: string[][], hIndex: number, info: HeaderInfo, acc: Acc, opts: InterpretOptions, hidden: Set<number>): void {
  const dayCols = info.dayCols.map((c) => ({ ...c }));
  const dayColSet = new Set(dayCols.map((c) => c.col));
  const header = grid[hIndex] ?? [];
  const labelCol = header.findIndex((_, i) => !dayColSet.has(i));
  // Satırları (saat/etüt dilimleri) birleştir: PDF'te etiket sütunu boş satır öncekinin devamıdır.
  const slots: { source: number; label: string; cells: string[] }[] = [];
  let first = true;
  for (let r = hIndex + 1; r < grid.length; r++) {
    const cells = grid[r] ?? [];
    if (!cells.some((c) => c && c.trim())) continue;
    if (hidden.has(r)) {
      acc.skipped.push({ source: r + 1, reason: "Excel’de gizli satır", text: rowText(cells) });
      continue;
    }
    const hi = headerInfo(cells, acc.ctx.weekStart);
    if (hi.dayCols.length >= 3) continue;
    const label = labelCol >= 0 ? clean(cells[labelCol] ?? "") : "";
    // İki satırlı gün başlığı ("PAZARTESİ" altında "14.12"; PDF'te hücre içi satır sonu ayrı satıra düşer):
    // başlığın hemen altındaki, yalnızca gün sütunlarında tarih olan satır başlığın parçasıdır.
    if (first) {
      first = false;
      const filledCols = cells.flatMap((c, i) => (c && c.trim() ? [i] : []));
      const dates = dayCols.map((dc) => {
        const v = (cells[dc.col] ?? "").trim();
        return v && /^[\d\s./-]+$/.test(v) ? parseDate(v, acc.ctx.weekStart) : null;
      });
      if (!label && dates.filter(Boolean).length >= 3 && filledCols.every((i) => dayCols.some((dc, k) => dc.col === i && dates[k]))) {
        dayCols.forEach((dc, k) => {
          if (!dc.date && dates[k]) dc.date = dates[k]!;
        });
        continue;
      }
    }
    // Bütün sütunlara yayılmış tek metin (birleştirilmiş hücre, PDF'te tablo altı paragraf): not satırı, görev değil.
    if (cells.length >= 3 && cells.every((c) => c === cells[0])) {
      acc.skipped.push({ source: r + 1, reason: "Not satırı; görev bilgisi yok", text: clean(cells[0]!) });
      continue;
    }
    const last = slots[slots.length - 1];
    if (opts.continuation && last && !label) {
      for (const { col } of dayCols) {
        const v = (cells[col] ?? "").trim();
        if (v) last.cells[col] = last.cells[col] ? `${last.cells[col]}\n${v}` : v;
      }
      continue;
    }
    slots.push({ source: r + 1, label, cells: [...cells] });
  }
  for (const slot of slots) {
    const slotMinutes = timeRangeMinutes(slot.label) ?? undefined;
    for (const dc of dayCols) {
      const text = (slot.cells[dc.col] ?? "").trim();
      if (!text) continue;
      const u = unmark(text);
      if (u.bad) {
        acc.unreadable++;
        acc.skipped.push({ source: slot.source, reason: `Hücre okunamadı${u.code ? ` (${u.code})` : ""}: formül sonucu yok ya da hata var`, text: `${header[dc.col]}: ${u.text}` });
        continue;
      }
      // Hücre içinde ders adıyla başlayan her satır yeni görevdir; diğer satırlar öncekinin devamıdır.
      const groups: string[] = [];
      for (const line of text.split(/\n+/).map((l) => l.trim()).filter(Boolean)) {
        const startsTask = !!findSubject(line) || /\bdeneme\b/i.test(line);
        if (!groups.length || startsTask) groups.push(line);
        else groups[groups.length - 1] += " " + line;
      }
      for (const g of groups) {
        const f = parseFree(g, acc.ctx.weekStart);
        const d = emptyDraft(slot.source, `${header[dc.col]}: ${clean(g)}`);
        d.whenText = clean(header[dc.col] ?? "");
        d.date = dc.date;
        d.dayIdx = dc.day;
        if (dc.date && dc.day !== undefined && weekdayIndex(dc.date) !== dc.day) d.dateConflict = `Gün ve tarih uyuşmuyor: “${showDates(d.whenText)}”`;
        d.subject = f.subject;
        d.subjectText = f.subject ? "" : clean(g);
        d.type = f.type;
        d.topic = f.topic;
        d.questions = f.questions;
        d.tests = f.tests;
        d.minutes = f.minutes ?? slotMinutes;
        finalize(d, acc);
      }
    }
  }
}

function readLines(grid: string[][], acc: Acc, hidden: Set<number>): void {
  let curDay: number | undefined;
  let curDate: string | undefined;
  let curText = "";
  for (let r = 0; r < grid.length; r++) {
    const rawText = (grid[r] ?? []).map((c) => c ?? "").join(" ");
    const u = unmark(rawText);
    const text = clean(u.text);
    if (!text && !u.bad) continue;
    if (hidden.has(r)) {
      acc.skipped.push({ source: r + 1, reason: "Excel’de gizli satır", text });
      continue;
    }
    if (u.bad) {
      acc.unreadable++;
      acc.skipped.push({ source: r + 1, reason: `Hücre okunamadı${u.code ? ` (${u.code})` : ""}: formül sonucu yok ya da hata var`, text });
      continue;
    }
    const day = dayOnly(text);
    const onlyDate = /^[\d\s./-]+$/.test(text) ? parseDate(text, acc.ctx.weekStart) : null;
    if (day !== null || onlyDate) {
      curDay = day ?? undefined;
      curDate = (day !== null ? parseDate(text, acc.ctx.weekStart) : onlyDate) ?? undefined;
      curText = text;
      continue;
    }
    const f = parseFree(text, acc.ctx.weekStart);
    if (!f.subject && f.type !== "deneme") {
      if (f.day !== undefined && !f.topic) {
        curDay = f.day;
        curDate = f.date;
        curText = text;
      } else acc.skipped.push({ source: r + 1, reason: "Ders bulunamadı", text });
      continue;
    }
    const d = emptyDraft(r + 1, text);
    if (f.day !== undefined || f.date) {
      d.dayIdx = f.day;
      d.date = f.date;
      d.whenText = text;
    } else {
      d.dayIdx = curDay;
      d.date = curDate;
      d.whenText = curText;
    }
    if (d.date && d.dayIdx !== undefined && weekdayIndex(d.date) !== d.dayIdx) d.dateConflict = `Gün ve tarih uyuşmuyor: “${showDates(d.whenText)}”`;
    d.subject = f.subject;
    d.type = f.type;
    d.topic = f.topic;
    d.questions = f.questions;
    d.tests = f.tests;
    d.minutes = f.minutes;
    finalize(d, acc);
  }
}
