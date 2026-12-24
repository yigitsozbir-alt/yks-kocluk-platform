/**
 * CSV / metin tablosu okuma. Ayıraç kendiliğinden bulunur (";" — Türkçe Excel'in varsayılanı —, "," ya da sekme).
 * Tırnaklı alanlar, tırnak içinde ayıraç ve satır sonu, "" kaçışı desteklenir.
 * Kodlama: UTF-8 (BOM'lu ya da BOM'suz), UTF-16 (Excel "Unicode metin") ya da Windows-1254 (eski Türkçe Excel).
 */

export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return new TextDecoder("utf-8").decode(bytes.subarray(3));
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1254").decode(bytes);
  }
}

/** Tırnak dışındaki ayıraç sayısına göre satırdaki alan sayısı. */
function fieldCount(line: string, d: string): number {
  let q = false;
  let n = 1;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === d && !q) n++;
  }
  return n;
}

/**
 * Ayıraç: ilk dolu satırlarda en çok satırın aynı sayıda (≥2) alana bölündüğü aday. Eşitlikte ";" (Türkçe
 * Excel), sonra sekme, sonra ",". Böylece "1,5 saat" gibi ondalık virgüller ";" ayraçlı dosyayı bozmaz.
 */
export function detectDelimiter(text: string): string {
  const sample = text.split(/\r\n|\r|\n/).filter((l) => l.trim()).slice(0, 30);
  let best = ";";
  let bestScore = -1;
  for (const d of [";", "\t", ","]) {
    const counts = new Map<number, number>();
    for (const line of sample) {
      const n = fieldCount(line, d);
      if (n >= 2) counts.set(n, (counts.get(n) ?? 0) + 1);
    }
    let score = 0;
    for (const [n, c] of counts) score = Math.max(score, c * 1000 + n);
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  }
  return best;
}

export class CsvError extends Error {
  /** Sorunun başladığı satır (1'den). */
  line: number;
  constructor(line: number) {
    super(`Kapanmamış tırnak (${line}. satır)`);
    this.line = line;
  }
}

export const CSV_MAX_ROWS = 5000;

/**
 * CSV metnini satır × sütun tabloya çevirir. Kapanmamış tırnak dosyanın geri kalanını tek hücreye
 * yutacağından sessizce kabul edilmez: CsvError atılır. `truncated`: satır sınırına ulaşıldı.
 */
export function parseCsvInfo(text: string, maxRows = CSV_MAX_ROWS): { rows: string[][]; truncated: boolean; delimiter: string } {
  const t = text.replace(/^\uFEFF/, "");
  const d = detectDelimiter(t);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  let line = 1;
  let quoteLine = 0;
  let truncated = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]!;
    if (q) {
      if (ch === '"') {
        if (t[i + 1] === '"') {
          field += '"';
          i++;
        } else q = false;
      } else {
        if (ch === "\n" || (ch === "\r" && t[i + 1] !== "\n")) line++;
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field.trim() === "") {
      q = true;
      quoteLine = line;
      field = "";
    } else if (ch === d) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      line++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      if (rows.length >= maxRows) {
        truncated = t.slice(i + 1).trim() !== "";
        break;
      }
    } else field += ch;
  }
  if (q) throw new CsvError(quoteLine);
  if (!truncated && (field !== "" || row.length)) {
    row.push(field);
    rows.push(row);
  }
  return { rows: rows.map((r) => r.map((c) => c.trim())), truncated, delimiter: d };
}

export function parseCsv(text: string): string[][] {
  return parseCsvInfo(text).rows;
}

/** Excel ve benzerlerinin formül sayacağı başlangıçlar; baştaki boşluk ve tam genişlikteki işaretler dahil. */
const FORMULA_START = /^\s*[=+\-@＝＋－＠]/;

/**
 * Satırları Türkçe Excel'in doğrudan açabileceği CSV metnine çevirir: BOM, ";" ayraç, CRLF, her hücre tırnaklı.
 * Formül gibi başlayan hücrenin başına tek tırnak konur; böylece dosyayı açan kişinin Excel'i, başkasının yazdığı bir
 * adı ya da notu formül olarak çalıştırmaz. (Excel dosyasında gerek yoktur: xlsx.ts hücreleri metin olarak yazar.)
 */
export function writeCsv(rows: string[][]): string {
  const cell = (v: string) => `"${(FORMULA_START.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
  return "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
}
