/**
 * Excel ve CSV dosyasını sayfanın ana iş parçacığı dışında okur: büyük dosyada (binlerce satır) arayüz
 * donmaz, "Vazgeç" her an çalışır. Dosya bu işçiye tarayıcının içinde aktarılır; hiçbir yere gönderilmez.
 * Koç sayfayı, sütun eşleşmesini ya da süre birimini değiştirince büyük tablo da burada yeniden yorumlanır.
 */
import { interpretSource, readTableFile, ReadError, type ReadSource, type ReinterpretOptions } from "./oku";
import type { ProgramContext } from "./program";

type Request = { id: number; name: string; bytes: Uint8Array; ctx: ProgramContext } | { id: number; source: ReadSource; opts: ReinterpretOptions; ctx: ProgramContext };

const scope = self as unknown as { onmessage: ((e: MessageEvent<Request>) => void) | null; postMessage: (m: unknown) => void };

scope.onmessage = async (e) => {
  const d = e.data;
  try {
    if ("source" in d) {
      // Ham tablo sayfada zaten var; geri gönderilmez (büyük tabloyu yeniden kopyalamak sayfayı yavaşlatır).
      const res = interpretSource(d.source, d.opts, d.ctx);
      scope.postMessage({ id: d.id, ok: true, res: { ...res, source: undefined } });
      return;
    }
    const res = await readTableFile(d.name, d.bytes, d.ctx);
    scope.postMessage({ id: d.id, ok: true, res });
  } catch (err) {
    // Yalnızca hata kodu döner; dosya içeriği ya da yığın izi taşınmaz.
    scope.postMessage({ id: d.id, ok: false, code: err instanceof ReadError ? err.code : "bozuk", detail: err instanceof ReadError ? err.detail : undefined });
  }
};
