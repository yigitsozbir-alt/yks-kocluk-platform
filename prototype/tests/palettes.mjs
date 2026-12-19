/**
 * Faz 1.1 palet denetimi — Faz 1.2'de tests/tokens.mjs ile değiştirildi.
 *
 * Faz 1.1'de bu betik varsayılan (Faz 1.0) tema ile A/B/C paletlerini karşılaştırıyordu. Faz 1.2'de
 * A — Premium Indigo varsayılan yapıldı, renkler src/styles/tokens.css'e taşındı ve grafik renkleri
 * markadan bağımsızlaştırıldı; eski karşılaştırma blokları artık yok. Faz 1.1 ölçümleri
 * src/components/palette/data.ts içinde kayıtlıdır.
 * Geriye dönük uyumluluk için bu dosya güncel denetimi çalıştırır.
 */
await import("./tokens.mjs");
