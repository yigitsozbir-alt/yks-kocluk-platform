// Yalnızca birim testleri için: Node'un TypeScript tip silmesiyle src/lib/tablo modülleri doğrudan yüklenir.
// Uzantısız göreli içe aktarmalar ("./metin") .ts dosyasına çözülür; "@/x" (tsconfig yol eşlemesi) src/x olur.
// Uygulama koduna etkisi yoktur.
const SRC = new URL("../src/", import.meta.url).href;
export async function resolve(spec, ctx, next) {
  if (spec.startsWith("@/")) spec = SRC + spec.slice(2);
  try {
    return await next(spec, ctx);
  } catch (e) {
    if (spec.startsWith("./") || spec.startsWith("../") || spec.startsWith(SRC)) return next(spec + ".ts", ctx);
    throw e;
  }
}
