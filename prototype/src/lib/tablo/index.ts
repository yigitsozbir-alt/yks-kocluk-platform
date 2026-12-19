/**
 * Koçun haftalık programı için dosya okuma ve Excel'e aktarma. Her şey tarayıcıda olur; dosya
 * hiçbir sunucuya gönderilmez. Bu modül yalnızca koç "Dosyadan yükle" ya da "Excel'e aktar" dediğinde
 * yüklenir (dinamik içe aktarma), sayfanın ilk yükünü büyütmez.
 */
import type { SubjectId, TaskType } from "@/data/types";
import { interpretSource, readTableFile, detectKind, ReadError, type ReadResult, type ReadSource } from "./oku";
import type { ProgramContext } from "./program";
import { writeXlsx, type SheetSpec, type XCell } from "./xlsx";
import { pdfToGrid } from "./pdf-izgara";

export type { ColumnInfo, Field, IssueField, ProgramContext, ProgramResult, ProgramRow, RowIssue, SkippedRow } from "./program";
export { DEFAULT_MINUTES, FIELD_LABEL, taskKey } from "./program";
export { SINGLE_FIELDS } from "./metin";
export { MAX_BYTES, MAX_TASKS, ReadError, detectKind, interpretSource, readTableFile } from "./oku";
export type { FileKind, ReadErrorCode, ReadResult, ReadSource, ReinterpretOptions, SourceSheet } from "./oku";

/** PDF'i okuyup program satırlarına çevirir (PDF.js kendi işçisinde ayrıştırır). */
async function readPdfFile(bytes: Uint8Array, ctx: ProgramContext): Promise<ReadResult> {
  const { readPdfItems, PdfReadError } = await import("./pdf");
  let read;
  try {
    read = await readPdfItems(bytes);
  } catch (e) {
    if (e instanceof PdfReadError) throw new ReadError(e.code === "sifreli" ? "pdf-sifreli" : e.code === "metin-yok" ? "pdf-metin-yok" : "bozuk");
    throw new ReadError("bozuk");
  }
  const warnings: string[] = [];
  if (read.emptyPages.length) {
    warnings.push(`${read.emptyPages.map((p) => `${p}.`).join(", ")} ${read.emptyPages.length === 1 ? "sayfada" : "sayfalarda"} okunabilir metin yok (taranmış ya da boş); ${read.emptyPages.length === 1 ? "o sayfa" : "o sayfalar"} okunmadı.`);
  }
  if (read.truncated) warnings.push(`Belge ${read.total} sayfa; yalnızca ilk ${read.pages} sayfa okundu.`);
  const source: ReadSource = { kind: "pdf", sheets: [{ name: "", grid: pdfToGrid(read.items, ctx.weekStart), hiddenRows: [], program: true, warnings: [] }], continuation: true, warnings, note: read.pages > 1 ? `${read.pages} sayfa okundu.` : undefined };
  return interpretSource(source, { sheet: 0 }, ctx);
}

/** Dosyayı okuyup program satırlarına çevirir. Hata durumunda ReadError atar. */
export async function readProgramFile(name: string, bytes: Uint8Array, ctx: ProgramContext): Promise<ReadResult> {
  const kind = detectKind(name, bytes);
  if (kind === "pdf") return readPdfFile(bytes, ctx);
  return readTableFile(name, bytes, ctx);
}

/* ---------------- Excel'e aktarma ---------------- */

export interface ExportTask {
  date: string;
  weekday: string;
  dateLabel: string;
  subject: string;
  type: string;
  topic: string;
  title?: string;
  description?: string;
  targetQuestions?: number;
  /** Boş: taslakta süre seçimi bekliyor (dosyaya boş yazılır, yeniden yüklenince yine sorulur). */
  targetMinutes?: number;
  status: string;
}

const HEAD = ["Gün", "Tarih", "Ders", "Tür", "Konu", "Görev", "Açıklama", "Soru sayısı", "Süre (dk)", "Durum"];
const WIDTHS = [12, 12, 13, 16, 30, 26, 40, 12, 10, 12];

export interface Labels {
  subjects: string[];
  types: string[];
  days: string[];
}

function lists(labels: Labels, to: number): SheetSpec["lists"] {
  return [
    { col: 0, values: labels.days, from: 2, to },
    { col: 2, values: labels.subjects, from: 2, to },
    { col: 3, values: labels.types, from: 2, to },
  ];
}

function helpSheet(labels: Labels): SheetSpec {
  const rows: XCell[][] = [
    ["Nasıl doldurulur"],
    [],
    ["Her satır bir görevdir. Başlık satırını değiştirme; boş bıraktığın sütunlar atlanır. Örnek satırlar “Örnek (okunmaz)” sayfasındadır."],
    ["Gün", "Pazartesi … Pazar. Ya da Tarih sütununa 15.12.2026 yaz; tarih yazılırsa görev o güne yerleşir. İkisini birden yazarsan birbirini tutmalı."],
    ["Ders", labels.subjects.join(", ")],
    ["Tür", `${labels.types.join(", ")}. Boşsa soru sayısı olan satır Soru çözümü, olmayan Konu çalışması sayılır.`],
    ["Konu", "Zorunlu. En fazla 80 karakter; daha uzunsa kısaltılır, tamamı açıklamaya eklenir."],
    ["Görev", "İsteğe bağlı kısa ad (ör. “Türev kitabı 3. test”)."],
    ["Açıklama", "İsteğe bağlı yönerge; en fazla 280 karakter. Kaynak ya da yayını buraya yazabilirsin."],
    ["Soru sayısı", "Soru çözümü ve denemede zorunlu: 1–300 arası tek sayı. “25 soru” da olur. Aralık (“40-50”) yazılırsa sana sorulur."],
    ["Süre (dk)", "5–600 dakika. “1,5 saat” ya da “90 dk” da olur. Boşsa türüne göre süre verilir. Birimsiz küçük sayı (“2”) yazılırsa saat mi dakika mı diye sorulur."],
    [],
    ["Yüklediğinde görevler önce önizlemede gösterilir; “… görevi ata” düğmesine basmadan öğrenciye gitmez. Anlaşılmayan hücre tahmin edilmez, düzeltmen istenir."],
    ["Aynı haftayı yeniden yüklersen bekleyen koç görevlerinin dosyadakilerle değişmesini ya da yanına eklenmesini seçersin; öğrencinin işaretlediği ve kendi eklediği görevlere dokunulmaz."],
    ["Bu dosya örnek kullanım içindir; içinde gerçek öğrenci bilgisi yoktur."],
  ];
  return { name: "Nasıl doldurulur", rows, widths: [14, 110], header: true };
}

/** Doldurma örneği (sentetik). Bu sayfa yüklemede okunmaz; satırları program sayfasına kopyalanabilir. */
function exampleSheet(labels: Labels): SheetSpec {
  const t = (i: number) => labels.types[i] ?? "";
  const rows: XCell[][] = [
    HEAD.slice(0, 9),
    ["Pazartesi", "", "Matematik", t(1), "Türev", "Türev 1. test", "Yanlışları işaretle", 40, 60],
    ["Pazartesi", "", "Fizik", t(0), "Elektrik ve manyetizma", "", "", null, 45],
    ["Salı", "", "Türkçe", t(1), "Paragraf", "", "", 25, 40],
    ["Çarşamba", "", "Kimya", t(2), "Mol kavramı", "", "Özet çıkar", null, 30],
    ["Cuma", "", "Genel", t(3), "TYT deneme", "", "", 120, 165],
  ];
  return { name: "Örnek (okunmaz)", rows, widths: WIDTHS.slice(0, 9), header: true };
}

/** Haftanın görevleri → XLSX. Yeniden yüklenebilir: aynı başlıklar okunur, "Durum" sütunu işaretli görevleri korur. */
export function buildWeekXlsx(tasks: ExportTask[], labels: Labels, sheetName: string): Uint8Array {
  const rows: XCell[][] = [HEAD];
  for (const t of tasks) {
    rows.push([t.weekday, t.dateLabel, t.subject, t.type, t.topic, t.title ?? "", t.description ?? "", t.targetQuestions ?? null, t.targetMinutes ?? null, t.status]);
  }
  const to = Math.max(rows.length + 30, 60);
  return writeXlsx([{ name: sheetName, rows, widths: WIDTHS, header: true, lists: lists(labels, to), wrapCols: [6] }, helpSheet(labels)]);
}

/**
 * Boş şablon: başlık satırı ve açılır listeler; "Nasıl doldurulur" ve "Örnek (okunmaz)" sayfaları.
 * Program sayfasında örnek satır yoktur: unutulan örnek satır öğrenciye görev olarak gitmesin.
 */
export function buildTemplateXlsx(labels: Labels): Uint8Array {
  return writeXlsx([{ name: "Program", rows: [HEAD], widths: WIDTHS, header: true, lists: lists(labels, 200), wrapCols: [6] }, helpSheet(labels), exampleSheet(labels)]);
}

export type { SubjectId, TaskType };
