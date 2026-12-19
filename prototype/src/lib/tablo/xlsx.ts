/**
 * XLSX (Office Open XML elektronik tablo) okuma ve yazma — yalnızca bu özelliğin gerektirdiği kadar.
 * Okuma: sayfa adları, paylaşılan metinler, satır içi metin, sayı, mantıksal değer, tarih/saat biçimli
 * hücreler (stil numarasıyla) ve birleştirilmiş hücreler (sol üst değer bütün alana yayılır).
 * Formül hesaplanmaz; Excel'in kaydettiği son değer okunur. Değeri kaydedilmemiş formül ve hata değeri
 * (#BAŞV!, #SAYI/0! …) boş sayılmaz, "okunamadı" işaretiyle (UNREADABLE) döner.
 * Gizli sayfa, gizli satır ve gizli sütun okunmaz; hangilerinin atlandığı sonuçta bildirilir.
 * Her sayfanın ilk 5000 satırı ve ilk 60 sütunu okunur; fazlası varsa `truncated` işaretlenir.
 * Yazma: tek ya da birkaç sayfa, kalın başlık satırı, sabit başlık, sütun genişlikleri, açılır liste.
 * npm "xlsx" paketi bilinen güvenlik açıkları nedeniyle kullanılmadı.
 */
import { readZip, writeZip } from "./zip";
import { attrLocal, escXml, find, kid, kids, parseXml, textOf, type XmlEl } from "./xml";
import { UNREADABLE, serialToIso } from "./metin";

export interface SheetData {
  name: string;
  rows: string[][];
  /** Excel'de gizlenmiş satırlar (0 tabanlı sıra). */
  hiddenRows: number[];
  /** Excel'de gizlenmiş sütunlar (0 tabanlı); değerleri okunmaz. */
  hiddenCols: number[];
  /** Satır ya da sütun sınırı nedeniyle okunmayan dolu hücre var. */
  truncated: boolean;
}

export interface Workbook {
  sheets: SheetData[];
  /** Gizli sayfaların adları (okunmaz). */
  hiddenSheets: string[];
}

export const XLSX_MAX_ROWS = 5000;
export const XLSX_MAX_COLS = 60;

export class XlsxError extends Error {
  code: "xlsb" | "ods" | "desteklenmiyor" | "bozuk";
  constructor(code: "xlsb" | "ods" | "desteklenmiyor" | "bozuk") {
    super(code);
    this.code = code;
  }
}

const dec = new TextDecoder();

function colIndex(ref: string): number {
  let n = 0;
  for (const ch of ref) {
    const c = ch.charCodeAt(0);
    if (c < 65 || c > 90) break;
    n = n * 26 + (c - 64);
  }
  return n - 1;
}

function rowIndex(ref: string): number {
  const m = /\d+/.exec(ref);
  return m ? Number(m[0]) - 1 : -1;
}

export function colLetter(i: number): string {
  let s = "";
  let n = i + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

type NumKind = "date" | "time" | "datetime" | null;

const BUILTIN_DATE = new Set([14, 15, 16, 17, 27, 28, 29, 30, 31, 34, 35, 36, 50, 51, 52, 53, 54, 57, 58]);
const BUILTIN_TIME = new Set([18, 19, 20, 21, 32, 33, 45, 46, 47, 55, 56]);

function kindOfFormat(code: string): NumKind {
  const s = code
    .replace(/"[^"]*"/g, "")
    .replace(/\\./g, "")
    .replace(/\[(?![hms]\])[^\]]*\]/gi, "")
    .toLowerCase();
  const hasDate = /[dy]/.test(s) || /(^|[^h:])m{3,}/.test(s);
  const hasTime = /[hs]/.test(s);
  if (hasDate && hasTime) return "datetime";
  if (hasDate) return "date";
  if (hasTime) return "time";
  return null;
}

function styleKinds(stylesXml: string | undefined): NumKind[] {
  if (!stylesXml) return [];
  const root = parseXml(stylesXml);
  const sheet = find(root, "styleSheet");
  const custom = new Map<number, string>();
  for (const nf of kids(kid(sheet, "numFmts"), "numFmt")) custom.set(Number(nf.attrs.numFmtId), nf.attrs.formatCode ?? "");
  return kids(kid(sheet, "cellXfs"), "xf").map((xf) => {
    const id = Number(xf.attrs.numFmtId ?? 0);
    if (custom.has(id)) return kindOfFormat(custom.get(id)!);
    if (BUILTIN_DATE.has(id)) return "date";
    if (BUILTIN_TIME.has(id)) return "time";
    if (id === 22) return "datetime";
    return null;
  });
}

function numberText(v: string): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return v;
  return String(Math.round(n * 1e9) / 1e9);
}

function timeText(frac: number): string {
  const mins = Math.round(frac * 1440);
  return `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

function resolveTarget(target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const parts = ("xl/" + target).split("/");
  const out: string[] = [];
  for (const p of parts) {
    if (p === "..") out.pop();
    else if (p !== ".") out.push(p);
  }
  return out.join("/");
}

/** XLSX baytlarından sayfaları okur (sayfa sırasıyla). Gizli sayfalar atlanır. */
export async function readXlsx(buf: Uint8Array): Promise<SheetData[]> {
  return (await readWorkbook(buf)).sheets;
}

export async function readWorkbook(buf: Uint8Array): Promise<Workbook> {
  const names: string[] = [];
  const files = await readZip(buf, (n) => (n.startsWith("xl/") && n.endsWith(".xml")) || n.endsWith(".rels"), undefined, names);
  const get = (n: string) => {
    const b = files.get(n);
    return b ? dec.decode(b) : undefined;
  };
  const wbXml = get("xl/workbook.xml");
  if (!wbXml) {
    // ZIP ama Excel çalışma kitabı değil: ikili Excel (.xlsb), OpenDocument (.ods) ya da başka bir paket (.docx …).
    if (names.includes("xl/workbook.bin")) throw new XlsxError("xlsb");
    if (names.includes("content.xml") || names.includes("mimetype")) throw new XlsxError("ods");
    throw new XlsxError("desteklenmiyor");
  }
  const wb = find(parseXml(wbXml), "workbook");
  const date1904 = ["1", "true"].includes(kid(wb, "workbookPr")?.attrs.date1904 ?? "");
  const rels = new Map<string, string>();
  const relsXml = get("xl/_rels/workbook.xml.rels");
  if (relsXml) for (const r of kids(find(parseXml(relsXml), "Relationships"), "Relationship")) rels.set(r.attrs.Id ?? "", r.attrs.Target ?? "");
  const sst: string[] = [];
  const sstXml = get("xl/sharedStrings.xml");
  if (sstXml) for (const si of kids(find(parseXml(sstXml), "sst"), "si")) sst.push(textOf(si, ["rPh", "phoneticPr"]));
  const kinds = styleKinds(get("xl/styles.xml"));

  const sheets: SheetData[] = [];
  const hiddenSheets: string[] = [];
  for (const sh of kids(kid(wb, "sheets"), "sheet")) {
    if (sh.attrs.state === "hidden" || sh.attrs.state === "veryHidden") {
      hiddenSheets.push(sh.attrs.name ?? "Sayfa");
      continue;
    }
    const target = rels.get(attrLocal(sh, "id") ?? "");
    const xml = target ? get(resolveTarget(target)) : undefined;
    if (!xml) continue;
    const { xml: head, truncated } = limitRows(xml, XLSX_MAX_ROWS);
    sheets.push({ name: sh.attrs.name ?? "Sayfa", ...readSheet(parseXml(head), sst, kinds, date1904, truncated) });
  }
  return { sheets, hiddenSheets };
}

const ROW_TAG = /<(?:[A-Za-z_][\w.-]*:)?row[\s>/]/g;
const SHEETDATA_END = /<\/(?:[A-Za-z_][\w.-]*:)?sheetData>/g;

/**
 * Büyük sayfada yalnızca ilk `max` satırı ayrıştırmak için XML'i keser (birleştirilmiş hücreler ve sütun
 * ayarları sayfa verisinin dışında olduğundan korunur). Kesilen kısımda değerli hücre varsa `truncated`.
 */
function limitRows(xml: string, max: number): { xml: string; truncated: boolean } {
  ROW_TAG.lastIndex = 0;
  let count = 0;
  let cut = -1;
  let m: RegExpExecArray | null;
  while ((m = ROW_TAG.exec(xml))) {
    if (++count > max) {
      cut = m.index;
      break;
    }
  }
  if (cut < 0) return { xml, truncated: false };
  SHEETDATA_END.lastIndex = cut;
  const end = SHEETDATA_END.exec(xml);
  const rest = xml.slice(cut, end ? end.index : xml.length);
  return { xml: xml.slice(0, cut) + (end ? xml.slice(end.index) : ""), truncated: /<(?:[\w.-]+:)?(?:v|t)[\s>]/.test(rest) };
}

function readSheet(root: XmlEl, sst: string[], kinds: NumKind[], date1904: boolean, truncatedRows: boolean): Omit<SheetData, "name"> {
  const ws = find(root, "worksheet");
  const rows: string[][] = [];
  const hiddenRows: number[] = [];
  const hiddenCols: number[] = [];
  let truncated = truncatedRows;
  for (const col of kids(kid(ws, "cols"), "col")) {
    if (!["1", "true"].includes(col.attrs.hidden ?? "")) continue;
    const a = Number(col.attrs.min);
    const b = Math.min(Number(col.attrs.max), XLSX_MAX_COLS);
    for (let i = a; i <= b; i++) hiddenCols.push(i - 1);
  }
  const hiddenColSet = new Set(hiddenCols);
  let nextRow = 0;
  for (const r of kids(kid(ws, "sheetData"), "row")) {
    const ri = r.attrs.r ? Number(r.attrs.r) - 1 : nextRow;
    nextRow = ri + 1;
    const cells = kids(r, "c");
    if (ri >= XLSX_MAX_ROWS) {
      // Program tablosu için fazlası gerekmez; atlanan satırda değer varsa bildirilir.
      if (cells.some((c) => kid(c, "v") || kid(c, "is"))) truncated = true;
      break;
    }
    if (["1", "true"].includes(r.attrs.hidden ?? "")) hiddenRows.push(ri);
    const row: string[] = rows[ri] ?? [];
    let nextCol = 0;
    for (const c of cells) {
      const ci = c.attrs.r ? colIndex(c.attrs.r) : nextCol;
      nextCol = ci + 1;
      if (ci >= XLSX_MAX_COLS) {
        if (kid(c, "v") || kid(c, "is")) truncated = true;
        continue;
      }
      if (hiddenColSet.has(ci)) continue;
      row[ci] = cellText(c, sst, kinds, date1904);
    }
    rows[ri] = row;
  }
  for (const mc of kids(kid(ws, "mergeCells"), "mergeCell")) {
    const [a, b] = (mc.attrs.ref ?? "").split(":");
    if (!a || !b) continue;
    const r0 = rowIndex(a);
    const r1 = Math.min(rowIndex(b), r0 + 200, XLSX_MAX_ROWS - 1);
    const c0 = colIndex(a);
    const c1 = Math.min(colIndex(b), c0 + 30, XLSX_MAX_COLS - 1);
    const v = rows[r0]?.[c0] ?? "";
    if (!v) continue;
    for (let r = r0; r <= r1; r++) {
      const row = (rows[r] ??= []);
      for (let c = c0; c <= c1; c++) if (!row[c] && !hiddenColSet.has(c)) row[c] = v;
    }
  }
  // Seyrek dizileri yoğunlaştır.
  const dense: string[][] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] ?? [];
    const d: string[] = [];
    for (let j = 0; j < r.length; j++) d.push(r[j] ?? "");
    dense.push(d);
  }
  return { rows: dense, hiddenRows, hiddenCols, truncated };
}

function cellText(c: XmlEl, sst: string[], kinds: NumKind[], date1904: boolean): string {
  const t = c.attrs.t;
  const vEl = kid(c, "v");
  const v = textOf(vEl);
  // Formülün sonucu dosyaya yazılmamış (bazı araçlar yalnızca formülü ya da boş <v/> kaydeder): değer bilinmiyor.
  // Metin sonuçlu formülün (t="str") boş sonucu geçerlidir.
  if (kid(c, "f") && (!vEl || (v === "" && t !== "str")) && t !== "inlineStr") return UNREADABLE;
  if (t === "s") return sst[Number(v)] ?? "";
  if (t === "inlineStr") return textOf(kid(c, "is"), ["rPh", "phoneticPr"]);
  if (t === "str") return v;
  if (t === "b") return v === "1" ? "DOĞRU" : "YANLIŞ";
  if (t === "e") return UNREADABLE + (v || "#HATA");
  if (t === "d") return v.slice(0, 10);
  if (v === "") return "";
  const kind = kinds[Number(c.attrs.s ?? 0)] ?? null;
  const n = Number(v);
  if (kind && Number.isFinite(n)) {
    if (kind === "time" || (kind === "datetime" && n < 1)) return timeText(n - Math.floor(n));
    if (n >= 1) return serialToIso(n, date1904);
  }
  return numberText(v);
}

/* ---------------- Yazma ---------------- */

export type XCell = string | number | null | undefined;

export interface SheetSpec {
  name: string;
  rows: XCell[][];
  /** Karakter cinsinden sütun genişlikleri. */
  widths?: number[];
  /** İlk satır kalın ve sabit (kaydırınca görünür kalır). */
  header?: boolean;
  /** Açılır liste: sütun, değerler, satır aralığı (1 tabanlı). Yazılan başka değere uyarı verilir, engellenmez. */
  lists?: { col: number; values: string[]; from: number; to: number }[];
  /** Metni kaydır (uzun açıklamalar). */
  wrapCols?: number[];
}

const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

function sheetXml(s: SheetSpec): string {
  const parts: string[] = [];
  parts.push(`${XML_HEAD}<worksheet xmlns="${NS}" xmlns:r="${NS_R}">`);
  if (s.header) {
    parts.push('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>');
  }
  parts.push('<sheetFormatPr defaultRowHeight="15"/>');
  if (s.widths?.length) {
    parts.push("<cols>");
    s.widths.forEach((w, i) => parts.push(`<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`));
    parts.push("</cols>");
  }
  parts.push("<sheetData>");
  s.rows.forEach((row, ri) => {
    parts.push(`<row r="${ri + 1}">`);
    row.forEach((v, ci) => {
      if (v === null || v === undefined || v === "") return;
      const ref = `${colLetter(ci)}${ri + 1}`;
      const style = s.header && ri === 0 ? 1 : s.wrapCols?.includes(ci) ? 2 : 0;
      const sAttr = style ? ` s="${style}"` : "";
      if (typeof v === "number" && Number.isFinite(v)) parts.push(`<c r="${ref}"${sAttr}><v>${v}</v></c>`);
      else parts.push(`<c r="${ref}"${sAttr} t="inlineStr"><is><t xml:space="preserve">${escXml(String(v))}</t></is></c>`);
    });
    parts.push("</row>");
  });
  parts.push("</sheetData>");
  if (s.lists?.length) {
    parts.push(`<dataValidations count="${s.lists.length}">`);
    for (const l of s.lists) {
      const col = colLetter(l.col);
      const values = l.values.map((v) => v.replace(/[",]/g, "")).join(",");
      parts.push(
        `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorStyle="warning" errorTitle="Listede yok" error="Listedeki bir değeri seç ya da yine de kaydet." sqref="${col}${l.from}:${col}${l.to}"><formula1>"${escXml(values)}"</formula1></dataValidation>`,
      );
    }
    parts.push("</dataValidations>");
  }
  parts.push('<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>');
  parts.push("</worksheet>");
  return parts.join("");
}

const STYLES = `${XML_HEAD}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function safeSheetName(n: string): string {
  return n.replace(/[[\]:*?/\\]/g, " ").slice(0, 31) || "Sayfa";
}

/** Sayfalardan XLSX baytları üretir. */
export function writeXlsx(sheets: SheetSpec[]): Uint8Array {
  const enc = new TextEncoder();
  const files: { name: string; data: Uint8Array }[] = [];
  const add = (name: string, s: string) => files.push({ name, data: enc.encode(s) });
  add(
    "[Content_Types].xml",
    `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets
      .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
      .join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
  );
  add(
    "_rels/.rels",
    `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  add(
    "xl/workbook.xml",
    `${XML_HEAD}<workbook xmlns="${NS}" xmlns:r="${NS_R}"><bookViews><workbookView/></bookViews><sheets>${sheets
      .map((s, i) => `<sheet name="${escXml(safeSheetName(s.name))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join("")}</sheets></workbook>`,
  );
  add(
    "xl/_rels/workbook.xml.rels",
    `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  );
  add("xl/styles.xml", STYLES);
  sheets.forEach((s, i) => add(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)));
  return writeZip(files);
}
