/**
 * PDF metin parçalarından (konum + metin) satır × sütun tablo kurar. PDF'te "tablo" yoktur; yalnızca
 * sayfaya yerleştirilmiş metin vardır. Satırlar dikey konumla, sütunlar başlık satırındaki metinlerin
 * konumuyla bulunur. Taranmış (resim) PDF'te metin olmadığından bu yol çalışmaz; OCR kullanılmaz.
 */
import { findHeader, headerInfo } from "./program";
import { dayOnly, findSubject, norm, parseDate } from "./metin";

export interface PdfItem {
  str: string;
  /** Sol kenar (pt) */
  x: number;
  /** Taban çizgisi (pt, sayfanın altından) */
  y: number;
  w: number;
  h: number;
  page: number;
}

interface Line {
  page: number;
  y: number;
  items: PdfItem[];
}

function lineHeight(items: PdfItem[]): number {
  const hs = items.map((i) => i.h).filter((h) => h > 0);
  return hs.length ? Math.max(...hs) : 10;
}

function buildLines(items: PdfItem[]): Line[] {
  const sorted = items.filter((i) => i.str.trim()).sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
  const lines: Line[] = [];
  for (const it of sorted) {
    const last = lines[lines.length - 1];
    const tol = Math.max(2, 0.45 * (it.h || 10));
    if (last && last.page === it.page && Math.abs(last.y - it.y) <= tol) last.items.push(it);
    else lines.push({ page: it.page, y: it.y, items: [it] });
  }
  for (const l of lines) l.items.sort((a, b) => a.x - b.x);
  return lines;
}

interface Seg {
  x0: number;
  x1: number;
  text: string;
}

/** Yakın parçaları (sözcük arası boşluk) tek hücre metni olarak birleştirir. */
function segments(line: Line): Seg[] {
  const h = lineHeight(line.items);
  const out: Seg[] = [];
  for (const it of line.items) {
    const last = out[out.length - 1];
    const gap = last ? it.x - last.x1 : Infinity;
    if (last && gap <= 0.5 * h) {
      const sep = gap > 0.1 * h && !last.text.endsWith(" ") && !it.str.startsWith(" ") ? " " : "";
      last.text += sep + it.str;
      last.x1 = Math.max(last.x1, it.x + it.w);
    } else out.push({ x0: it.x, x1: it.x + it.w, text: it.str });
  }
  return out.map((s) => ({ ...s, text: s.text.replace(/\s+/g, " ").trim() }));
}

function joinItems(items: PdfItem[]): string {
  let s = "";
  let lastEnd = -Infinity;
  for (const it of items) {
    const gap = it.x - lastEnd;
    if (s && gap > 0.1 * (it.h || 10) && !s.endsWith(" ") && !it.str.startsWith(" ")) s += " ";
    s += it.str;
    lastEnd = it.x + it.w;
  }
  return s.replace(/\s+/g, " ").trim();
}

/** "3", "- 3 -", "Sayfa 3", "Sayfa 3 / 5", "3/5", "Page 3 of 5": sayfa numarası satırı. */
export function isPageNumber(text: string): boolean {
  const n = norm(text);
  return /^(sayfa |sf |s |page |p )?\d{1,3}( (\/ )?(of |\/ )?\d{1,3})?$/.test(n) || /^\d{1,3} \d{1,3}$/.test(n);
}

/**
 * Sayfa üst/alt bilgisi: çok sayfalı belgede her sayfada aynı konumda tekrarlanan tek parçalı satır
 * (kurum adı, belge başlığı, "Gizlidir" …) ve sayfa numaraları. Tablo satırı değildir; ayıklanır.
 * Tablo başlığı da her sayfada tekrarlanır ama birden çok hücredir; ona dokunulmaz.
 */
function chrome(lines: Line[], segRows: Seg[][]): Set<number> {
  const out = new Set<number>();
  const pages = new Set(lines.map((l) => l.page)).size;
  const seen = new Map<string, Set<number>>();
  lines.forEach((l, i) => {
    if (segRows[i]!.length !== 1) return;
    const text = segRows[i]![0]!.text;
    if (isPageNumber(text)) {
      out.add(i);
      return;
    }
    // Gün başlığı, tarih ya da ders adı içeren satır görev bilgisidir: tekrarlansa da atılmaz.
    if (pages < 2 || dayOnly(text) !== null || findSubject(text) || parseDate(text, "2000-01-01")) return;
    const key = `${norm(text)}@${Math.round(l.y / 6)}`;
    seen.set(key, (seen.get(key) ?? new Set()).add(l.page));
  });
  if (pages >= 2) {
    lines.forEach((l, i) => {
      if (segRows[i]!.length !== 1) return;
      const key = `${norm(segRows[i]![0]!.text)}@${Math.round(l.y / 6)}`;
      if ((seen.get(key)?.size ?? 0) >= 2) out.add(i);
    });
  }
  return out;
}

/**
 * Parçalardan tablo. Başlık satırı bulunursa sütunlar başlık hücrelerinin konumundan çıkarılır ve her
 * parça, orta noktasının düştüğü sütuna yerleşir. Başlık bulunamazsa her satır, yakın parçalar
 * birleştirilerek hücrelere bölünür (program.ts bunu metin olarak okur).
 */
export function pdfToGrid(items: PdfItem[], ref: string): string[][] {
  const all = buildLines(items);
  const allSegs = all.map((l) => segments(l));
  const drop = chrome(all, allSegs);
  const lines = all.filter((_, i) => !drop.has(i));
  const segRows = allSegs.filter((_, i) => !drop.has(i));
  const segGrid = segRows.map((r) => r.map((s) => s.text));
  const head = findHeader(segGrid.slice(0, 60), ref);
  if (!head) return segGrid;

  const rankOf = (cells: string[]) => {
    const info = headerInfo(cells, ref);
    return info.dayCols.length >= 3 ? 3 + info.dayCols.length : info.score;
  };
  const mainRank = rankOf(segGrid[head.index]!);

  let spans = segRows[head.index]!;
  // Başlığın solunda (başlıksız etiket sütunu: saat, etüt no) metin varsa ayrı sütun açılır.
  const leftCol = (sp: Seg[], from: number, to: number) => {
    const edge = sp[0]!.x0;
    for (let i = from; i < to; i++) {
      for (const it of lines[i]!.items) if (it.x + it.w < edge - 2) return true;
    }
    return false;
  };

  const out: string[][] = [];
  let lead = leftCol(spans, head.index + 1, lines.length);
  for (let i = 0; i < lines.length; i++) {
    const cells = segGrid[i]!;
    if (i === head.index || (i > head.index && cells.length >= 2 && rankOf(cells) >= mainRank)) {
      // Başlık (ya da yeni sayfada tekrarı): sütun konumları bu satırdan alınır.
      spans = segRows[i]!;
      if (i !== head.index) lead = leftCol(spans, i + 1, lines.length);
      out.push(lead ? ["", ...cells] : [...cells]);
      continue;
    }
    if (i < head.index) {
      out.push(cells);
      continue;
    }
    const bounds = spans.slice(0, -1).map((s, k) => (s.x1 + spans[k + 1]!.x0) / 2);
    const n = spans.length + (lead ? 1 : 0);
    // Tek parçalı ve en az iki sütun sınırını aşan satır hücre değil, tablo altındaki not ya da paragraftır.
    // Excel'deki birleştirilmiş hücre gibi bütün sütunlara yazılır; program.ts onu not satırı olarak ayırır.
    const segs = segRows[i]!;
    if (segs.length === 1 && bounds.filter((b) => segs[0]!.x0 < b && segs[0]!.x1 > b).length >= 2) {
      out.push(Array.from({ length: n }, () => segs[0]!.text));
      continue;
    }
    const buckets: PdfItem[][] = Array.from({ length: n }, () => []);
    for (const it of lines[i]!.items) {
      let col: number;
      if (lead && it.x + it.w < spans[0]!.x0 - 2) col = 0;
      else {
        const c = it.x + it.w / 2;
        let k = 0;
        while (k < bounds.length && c >= bounds[k]!) k++;
        col = k + (lead ? 1 : 0);
      }
      buckets[col]!.push(it);
    }
    out.push(buckets.map((b) => joinItems(b)));
  }
  return out;
}
