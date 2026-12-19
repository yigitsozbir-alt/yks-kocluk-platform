/**
 * PDF'ten metin parçalarını konumlarıyla okur (Mozilla PDF.js, Apache-2.0). Yalnızca tarayıcıda çalışır ve
 * yalnızca kullanıcı bir PDF seçtiğinde yüklenir. Dosya cihazdan çıkmaz: ağ isteği yapılmaz (yazı tipi,
 * CMap ya da wasm indirilmez), yazı tipi yüklenmez, betik çalıştırılmaz.
 */
import type { PdfItem } from "./pdf-izgara";

export class PdfReadError extends Error {
  code: "sifreli" | "bozuk" | "metin-yok";
  constructor(code: "sifreli" | "bozuk" | "metin-yok", message: string) {
    super(message);
    this.code = code;
  }
}

const MAX_PAGES = 20;

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
let lib: Promise<PdfJs> | null = null;

function load(): Promise<PdfJs> {
  lib ??= import("pdfjs-dist/legacy/build/pdf.mjs").then((m) => {
    if (!m.GlobalWorkerOptions.workerPort && typeof Worker !== "undefined") {
      // İşçi (Web Worker) ayrı iş parçacığında ayrıştırır; sayfa donmaz.
      m.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
    }
    return m;
  });
  return lib;
}

/**
 * `pages`: okunan sayfa sayısı (en çok 20). `total`: belgedeki sayfa sayısı. `emptyPages`: metni olmayan
 * (taranmış ya da boş) sayfaların numaraları; OCR olmadığından bu sayfalar okunmaz.
 */
export async function readPdfItems(bytes: Uint8Array): Promise<{ items: PdfItem[]; pages: number; total: number; truncated: boolean; emptyPages: number[] }> {
  const pdfjs = await load();
  let doc;
  const task = pdfjs.getDocument({
      data: bytes.slice(),
      disableFontFace: true,
      useSystemFonts: false,
      useWorkerFetch: false,
      enableXfa: false,
      stopAtErrors: false,
      isOffscreenCanvasSupported: false,
  });
  try {
    doc = await task.promise;
  } catch (e) {
    void task.destroy();
    const name = (e as { name?: string })?.name;
    if (name === "PasswordException") throw new PdfReadError("sifreli", "PDF parolalı.");
    throw new PdfReadError("bozuk", "PDF açılamadı.");
  }
  const pages = Math.min(doc.numPages, MAX_PAGES);
  const items: PdfItem[] = [];
  const emptyPages: number[] = [];
  try {
    for (let p = 1; p <= pages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      let n = 0;
      for (const it of tc.items) {
        if (!("str" in it) || !it.str.trim()) continue;
        const [a, b, , d, e, f] = it.transform as number[];
        if (Math.abs(b!) > Math.abs(a!)) continue; // dikey yazı
        items.push({ str: it.str, x: e!, y: f!, w: it.width, h: it.height || Math.abs(d!) || 10, page: p });
        n++;
      }
      if (!n) emptyPages.push(p);
      page.cleanup();
    }
  } catch {
    // Belge açıldı ama bir sayfa bozuk: kısmi sonuç göstermek yerine dosya bozuk sayılır.
    void task.destroy();
    throw new PdfReadError("bozuk", "PDF sayfası okunamadı.");
  }
  const total = doc.numPages;
  const truncated = total > MAX_PAGES;
  await task.destroy();
  if (!items.length) throw new PdfReadError("metin-yok", "PDF'te okunabilir metin yok.");
  return { items, pages, total, truncated, emptyPages };
}
