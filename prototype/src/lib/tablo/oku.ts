/**
 * Excel (.xlsx) ve CSV dosyasını okuyup program satırlarına çevirir. PDF yolu index.ts'tedir (PDF.js kendi
 * işçisinde çalışır). Bu dosya hem sayfada hem arka plan işçisinde (okuyucu.worker.ts) kullanılır; DOM'a
 * dokunmaz. Dosya cihazdan çıkmaz.
 */
import { decodeText, parseCsvInfo, CsvError } from "./csv";
import { findHeader, interpretGrid, type Field, type ProgramContext, type ProgramResult } from "./program";
import { readWorkbook, XlsxError, XLSX_MAX_ROWS, XLSX_MAX_COLS, colLetter } from "./xlsx";
import { norm } from "./metin";

export const MAX_BYTES = 5 * 1024 * 1024;
/** Bir yüklemede en çok bu kadar görev: haftalık program için fazlasıyla yeter, önizleme ekranı donmaz. */
export const MAX_TASKS = 300;

export type FileKind = "xlsx" | "csv" | "pdf";

export type ReadErrorCode =
  | "buyuk"
  | "bos"
  | "xls"
  | "xlsb"
  | "ods"
  | "sifreli"
  | "resim"
  | "desteklenmiyor"
  | "bozuk"
  | "csv-bozuk"
  | "pdf-metin-yok"
  | "pdf-sifreli"
  | "baslik-yok"
  | "cok-gorev"
  | "tarayici";

export class ReadError extends Error {
  code: ReadErrorCode;
  /** Ek bilgi: satır numarası (csv-bozuk) ya da görev sayısı (cok-gorev). Dosya içeriği taşımaz. */
  detail?: number;
  constructor(code: ReadErrorCode, detail?: number) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

/** Yeniden yorumlama için okunan ham tablo (koç sütun eşleşmesini, birimi ya da sayfayı değiştirirse). */
export interface SourceSheet {
  name: string;
  grid: string[][];
  hiddenRows: number[];
  /** Başlık satırı bulunan (program olabilecek) sayfa. */
  program: boolean;
  /** Bu sayfaya özgü uyarılar (gizli sütun, sınır). */
  warnings: string[];
}

export interface ReadSource {
  kind: FileKind;
  sheets: SourceSheet[];
  /** PDF: başlıksız devam satırları öncekine eklenir. */
  continuation: boolean;
  /** Dosya düzeyinde uyarılar (gizli sayfa, okunmayan PDF sayfası …). */
  warnings: string[];
  /** Okuma notu (ör. "İlk 20 sayfa okundu."). */
  note?: string;
}

export interface ReadResult extends ProgramResult {
  kind: FileKind;
  /** Okunan sayfa (Excel) ya da sayfa sayısı (PDF) bilgisi. */
  sourceNote?: string;
  /** Okunan sayfanın `source.sheets` içindeki sırası. */
  sheet: number;
  source: ReadSource;
}

export interface ReinterpretOptions {
  sheet?: number;
  mapping?: (Field | null)[];
  minutesUnit?: "dk" | "saat";
}

function startsWith(b: Uint8Array, sig: number[], at = 0): boolean {
  return sig.every((v, i) => b[at + i] === v);
}

function ext(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

/** Bayt dizisinde UTF-16LE metin arar (eski Office dosyasının akış adları). */
function hasUtf16(bytes: Uint8Array, text: string): boolean {
  const pat = [...text].flatMap((c) => [c.charCodeAt(0), 0]);
  const limit = Math.min(bytes.length, 2 * 1024 * 1024) - pat.length;
  outer: for (let i = 0; i <= limit; i++) {
    for (let k = 0; k < pat.length; k++) if (bytes[i + k] !== pat[k]) continue outer;
    return true;
  }
  return false;
}

/**
 * Dosya türünü içeriğe (imza baytları) bakarak bulur; dosya adına ve MIME türüne tek başına güvenilmez.
 * Uzantı yalnızca metin dosyasında ve imza ile uzantı çeliştiğinde (bozuk dosya) kullanılır.
 */
export function detectKind(name: string, bytes: Uint8Array): FileKind | ReadErrorCode {
  if (!bytes.length) return "bos";
  if (bytes.length > MAX_BYTES) return "buyuk";
  const e = ext(name);
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return "pdf"; // %PDF
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) {
    // Eski Office kapsayıcısı: parolalı .xlsx de bu biçimde saklanır.
    if (hasUtf16(bytes, "EncryptionInfo")) return "sifreli";
    if (hasUtf16(bytes, "Workbook") || hasUtf16(bytes, "Book") || e === "xls") return "xls";
    return "desteklenmiyor";
  }
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) || startsWith(bytes, [0x50, 0x4b, 0x05, 0x06])) return e === "ods" ? "ods" : e === "xlsb" ? "xlsb" : "xlsx"; // ZIP
  if (
    startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]) || // PNG
    startsWith(bytes, [0xff, 0xd8, 0xff]) || // JPEG
    startsWith(bytes, [0x47, 0x49, 0x46, 0x38]) || // GIF
    (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) || // WEBP
    (startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4) && /^(heic|heix|mif1|avif)$/.test(String.fromCharCode(...bytes.subarray(8, 12)))) || // HEIC/AVIF
    startsWith(bytes, [0x49, 0x49, 0x2a, 0x00]) ||
    startsWith(bytes, [0x4d, 0x4d, 0x00, 0x2a]) // TIFF
  )
    return "resim";
  // İmza ile uzantı çelişiyor: .pdf/.xlsx adı taşıyan ama öyle olmayan dosya.
  if (e === "pdf" || e === "xlsx" || e === "xlsm") return "bozuk";
  if (e === "xls") return "xls"; // Web'den indirilen "xls" çoğu zaman HTML tablosudur; .xlsx olarak kaydedilmeli.
  if (e === "ods") return "ods";
  if (e === "xlsb") return "xlsb";
  const utf16 = startsWith(bytes, [0xff, 0xfe]) || startsWith(bytes, [0xfe, 0xff]);
  if (!["csv", "txt", "tsv", ""].includes(e)) return "desteklenmiyor";
  // Metin dosyasında NUL baytı olmaz (UTF-16 hariç): ikili dosya CSV diye okunmaz.
  if (!utf16 && bytes.subarray(0, 4096).includes(0)) return "desteklenmiyor";
  return "csv";
}

/** Başlık satırı bulunan sayfa program sayılır ("Nasıl doldurulur" ve "Örnek (okunmaz)" sayfaları hiç okunmaz). */
function isHelpSheet(name: string): boolean {
  const n = norm(name);
  return n === "nasil doldurulur" || n.startsWith("ornek okunmaz");
}

/** Excel ya da CSV dosyasını okur. Hata durumunda ReadError atar. */
export async function readTableFile(name: string, bytes: Uint8Array, ctx: ProgramContext): Promise<ReadResult> {
  const kind = detectKind(name, bytes);
  if (kind === "pdf") throw new Error("PDF bu yoldan okunmaz");
  if (kind !== "xlsx" && kind !== "csv") throw new ReadError(kind);
  let source: ReadSource;
  if (kind === "xlsx") {
    let wb;
    try {
      wb = await readWorkbook(bytes);
    } catch (e) {
      if (e instanceof XlsxError) throw new ReadError(e.code === "xlsb" ? "xlsb" : e.code === "ods" ? "ods" : e.code === "desteklenmiyor" ? "desteklenmiyor" : "bozuk");
      if (e instanceof Error && /tarayıcı/i.test(e.message)) throw new ReadError("tarayici");
      throw new ReadError("bozuk");
    }
    const sheets: SourceSheet[] = wb.sheets
      .filter((s) => !isHelpSheet(s.name))
      .map((s) => {
        const warnings: string[] = [];
        if (s.hiddenCols.length) warnings.push(`Gizli ${s.hiddenCols.length === 1 ? "sütun" : "sütunlar"} okunmadı: ${s.hiddenCols.map(colLetter).join(", ")}.`);
        if (s.truncated) warnings.push(`Sayfanın ilk ${XLSX_MAX_ROWS} satırı ve ilk ${XLSX_MAX_COLS} sütunu okundu; fazlası okunmadı.`);
        return { name: s.name, grid: s.rows, hiddenRows: s.hiddenRows, program: !!findHeader(s.rows, ctx.weekStart), warnings };
      });
    const warnings = wb.hiddenSheets.length ? [`Gizli ${wb.hiddenSheets.length === 1 ? "sayfa" : "sayfalar"} okunmadı: ${wb.hiddenSheets.map((n) => `“${n}”`).join(", ")}.`] : [];
    source = { kind, sheets, continuation: false, warnings };
  } else {
    let parsed;
    try {
      parsed = parseCsvInfo(decodeText(bytes));
    } catch (e) {
      if (e instanceof CsvError) throw new ReadError("csv-bozuk", e.line);
      throw e;
    }
    const warnings = parsed.truncated ? [`Dosyanın ilk ${parsed.rows.length} satırı okundu; fazlası okunmadı.`] : [];
    source = { kind, sheets: [{ name: "", grid: parsed.rows, hiddenRows: [], program: !!findHeader(parsed.rows, ctx.weekStart), warnings: [] }], continuation: false, warnings };
  }
  const filled = source.sheets.filter((s) => s.grid.some((r) => r.some((c) => c && c.trim())));
  if (!filled.length) throw new ReadError("bos");
  // Başlıklı ilk sayfa okunur; başlıklı sayfa yoksa ilk dolu sayfa metin olarak okunur. Koç başka sayfa seçebilir.
  const first = source.sheets.findIndex((s) => s.program);
  return interpretSource(source, { sheet: first >= 0 ? first : source.sheets.indexOf(filled[0]!) }, ctx);
}

/** Okunmuş kaynağı (yeniden) yorumlar: sayfa, sütun eşleşmesi ve süre birimi koçun seçimine göre. */
export function interpretSource(source: ReadSource, opts: ReinterpretOptions, ctx: ProgramContext): ReadResult {
  const sheet = Math.min(Math.max(opts.sheet ?? 0, 0), source.sheets.length - 1);
  const s = source.sheets[sheet]!;
  const res = interpretGrid(s.grid, ctx, { continuation: source.continuation, mapping: opts.mapping, minutesUnit: opts.minutesUnit, hiddenRows: s.hiddenRows });
  if (s.program && !res.rows.length && !res.skipped.length) throw new ReadError("bos");
  // Başlık yok ve hiçbir satır görev olarak okunamadı: bu dosya (ya da sayfa) bir program değil. Boş önizleme
  // başarılı okuma gibi gösterilmez.
  // (Metin düzeninde yalnızca "Ders bulunamadı" diye atlanan satırlar varsa da öyledir; geçmiş günler gibi
  // nedenlerle atlanan satırlar ise önizlemede nedenleriyle gösterilir.)
  if (!res.rows.length && (!res.skipped.length || (res.layout === "metin" && res.skipped.every((x) => x.reason === "Ders bulunamadı")))) throw new ReadError("baslik-yok");
  if (res.rows.length > MAX_TASKS) throw new ReadError("cok-gorev", res.rows.length);
  const programs = source.sheets.filter((x) => x.program).length;
  const sourceNote = source.note ?? (source.kind === "xlsx" && source.sheets.length > 1 ? `“${s.name}” sayfası okundu${programs > 1 ? `; dosyada ${programs} program sayfası var, diğerini aşağıdan seçebilirsin` : ""}.` : undefined);
  return { ...res, warnings: [...source.warnings, ...s.warnings, ...res.warnings], kind: source.kind, sourceNote, sheet, source };
}
