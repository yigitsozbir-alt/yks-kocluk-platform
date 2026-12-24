/**
 * Bu derlemede ekip içi ekranlar (/tasarim, "Açık karar" rozetleri) var mı? Yayın derlemesinde (YAYIN=1) yoktur.
 * Değer derlenirken yazılır (next.config.ts).
 */
export const EKIP = process.env.EKIP === "1";
