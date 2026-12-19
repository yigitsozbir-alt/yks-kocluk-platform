/**
 * Tipografi rolleri (Faz 1.2). Boyut ölçeği globals.css @theme içindedir (text-caption 11 ·
 * text-xs 12 · text-meta 13 · text-sm 14 · text-body 15 · text-base 16 · text-lg 18 · text-xl 20 ·
 * text-2xl 24 · text-title 28 · text-3xl 30 · text-hero 33,6 · text-4xl 36 · text-5xl 48).
 *
 * Ortak bileşenler başlık ve metin rollerini buradan alır; böylece bir rol tek yerden değişir.
 * Sayfaya özgü (ör. açılış sayfası) başlıklar ölçekteki adımları doğrudan kullanabilir.
 */
export const TYPE = {
  /** Panel sayfa başlığı (PageHeader) — 20 → 24 */
  pageTitle: "text-xl font-semibold tracking-tight text-fg sm:text-2xl",
  /** Giriş, kayıt ve kurulum ekranı başlığı — 24 → 28 */
  authTitle: "text-2xl font-semibold tracking-tight text-fg sm:text-title",
  /** Kart ve bölüm başlığı — 15 */
  cardTitle: "text-body font-semibold leading-snug text-fg",
  /** Modal ve çekmece başlığı — 16 */
  dialogTitle: "text-base font-semibold text-fg",
  /** Başlık altı açıklama — 13 */
  description: "text-meta leading-snug text-fg-muted",
  /** Modal/çekmece açıklaması ve okuma metni — 14 */
  bodySecondary: "text-sm leading-relaxed text-fg-secondary",
  /** Form etiketi — 14 / 500 */
  label: "text-sm font-medium text-fg",
  /** İpucu ve hata metni — 13 */
  hint: "text-meta leading-snug text-fg-muted",
} as const;
