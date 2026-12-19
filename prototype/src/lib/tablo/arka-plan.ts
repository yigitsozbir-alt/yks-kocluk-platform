/**
 * Dosya okumayı arka plan işçisinde başlatır (Excel/CSV). PDF, PDF.js'in kendi işçisinde okunur.
 * İşçi açılamazsa (eski tarayıcı) aynı kod sayfada çalışır. `cancel` okumayı yarıda keser: işçi sonlandırılır,
 * sonucu hiçbir yere yazılmaz.
 */
import { detectKind, interpretSource, readProgramFile, ReadError, type ProgramContext, type ReadErrorCode, type ReadResult, type ReadSource, type ReinterpretOptions } from "./index";

export interface ReadJob {
  promise: Promise<ReadResult>;
  cancel: () => void;
}

let seq = 0;

/** İşi sayfada yapar; `cancel` sonrası sonuç kullanılmaz. */
function onPage(run: () => Promise<ReadResult>): ReadJob {
  let cancelled = false;
  const promise = run().then((r) => {
    if (cancelled) throw new ReadError("bozuk");
    return r;
  });
  return { promise, cancel: () => (cancelled = true) };
}

/** İşi yeni bir işçide yapar. İşçi açılamaz ya da yüklenemezse (ör. içerik güvenliği kuralı) sayfada yapar. */
function inWorker(message: object, fallback: () => Promise<ReadResult>, finish: (r: ReadResult) => ReadResult = (r) => r): ReadJob {
  let worker: Worker;
  try {
    worker = new Worker(new URL("./okuyucu.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return onPage(fallback);
  }
  const id = ++seq;
  let settle: { reject: (e: unknown) => void } | null = null;
  const promise = new Promise<ReadResult>((resolve, reject) => {
    settle = { reject };
    worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; res?: ReadResult; code?: ReadErrorCode; detail?: number }>) => {
      if (e.data.id !== id) return;
      worker.terminate();
      if (e.data.ok && e.data.res) resolve(finish(e.data.res));
      else reject(new ReadError(e.data.code ?? "bozuk", e.data.detail));
    };
    worker.onerror = () => {
      worker.terminate();
      fallback().then(resolve, reject);
    };
    worker.postMessage({ id, ...message });
  });
  return {
    promise,
    cancel: () => {
      worker.terminate();
      settle?.reject(new ReadError("bozuk"));
    },
  };
}

export function startRead(name: string, bytes: Uint8Array, ctx: ProgramContext): ReadJob {
  const kind = detectKind(name, bytes);
  if (kind === "pdf" || typeof Worker === "undefined") return onPage(() => readProgramFile(name, bytes, ctx));
  if (kind !== "xlsx" && kind !== "csv") return { promise: Promise.reject(new ReadError(kind)), cancel: () => {} };
  return inWorker({ name, bytes, ctx }, () => readProgramFile(name, bytes, ctx));
}

/** Bu kadar satırdan uzun sayfa arka planda yeniden yorumlanır; kısası sayfada, beklemeden. */
export const INTERPRET_IN_WORKER_ROWS = 500;

/**
 * Okunmuş tabloyu başka sayfa, sütun eşleşmesi ya da süre birimiyle yeniden yorumlar (dosya yeniden okunmaz).
 * Büyük tabloda bu iş yavaş cihazda saniyeyi bulabildiği için işçide yapılır; seçim ekranı donmaz.
 */
export function startInterpret(source: ReadSource, opts: ReinterpretOptions, ctx: ProgramContext): ReadJob {
  const run = async () => interpretSource(source, opts, ctx);
  const sheet = source.sheets[Math.min(Math.max(opts.sheet ?? 0, 0), source.sheets.length - 1)];
  if (typeof Worker === "undefined" || (sheet?.grid.length ?? 0) < INTERPRET_IN_WORKER_ROWS) return onPage(run);
  // İşçi ham tabloyu geri göndermez; sayfadaki aynı tablo sonuca bağlanır.
  return inWorker({ source, opts, ctx }, run, (r) => ({ ...r, source }));
}
