/**
 * Faz 1.1 renk kimliği karşılaştırmasının verisi. Ölçüm sayıları `node tests/palettes.mjs
 * src/app/globals.css --md` çıktısından alınmıştır; tests/palettes.mjs aşağıdaki örnek renklerin
 * globals.css ile aynı olduğunu da denetler. Puanlar uzman değerlendirmesidir, kullanıcı araştırması
 * değildir (bkz. /tasarim/renkler).
 */
import type { PaletteId } from "./preview";

export interface PaletteMeta {
  id: PaletteId;
  name: string;
  short: string;
  intent: string;
  /** globals.css ile eşleşmesi tests/palettes.mjs tarafından denetlenir */
  swatches: { primaryLight: string; primaryDark: string; inkLight: string; canvasLight: string; canvasDark: string; charts: [string, string, string, string] };
}

export const PALETTE_META: PaletteMeta[] = [
  {
    id: "a",
    name: "A · İndigo",
    short: "Mevcut mor-mavi, iyileştirilmiş",
    intent: "Bugünkü kimlik korunur; yalnızca grafik serileri, nötr ton dengesi ve koyu temadaki birincil düğme kontrastı iyileştirilir.",
    swatches: { primaryLight: "#4c51d6", primaryDark: "#5a5fe8", inkLight: "#17171f", canvasLight: "#f7f7f9", canvasDark: "#0d0d12", charts: ["#4c51d6", "#b35a00", "#0a8a74", "#7a2e4f"] },
  },
  {
    id: "b",
    name: "B · Lacivert",
    short: "Lacivert mürekkep, elektrik mavisi eylem",
    intent: "Güven veren, akademik ve kurumsal; lacivert metin ve koyu tema zemini, canlı mavi eylem rengiyle teknolojik kalır.",
    swatches: { primaryLight: "#1d5bd6", primaryDark: "#2f6bea", inkLight: "#0e1a33", canvasLight: "#f4f6fa", canvasDark: "#0a1020", charts: ["#1d5bd6", "#b35a00", "#0a8a74", "#7a2e4f"] },
  },
  {
    id: "c",
    name: "C · Zümrüt",
    short: "Derin zümrüt eylem, yeşilimsi nötrler",
    intent: "Büyüme ve olumlu ilerleme hissi; finans/kripto çağrışımından kaçınmak için doygunluk düşük tutuldu.",
    swatches: { primaryLight: "#047857", primaryDark: "#0b7d5c", inkLight: "#111b17", canvasLight: "#f5f7f6", canvasDark: "#0a0f0d", charts: ["#047857", "#b35a00", "#4c51d6", "#7a2e4f"] },
  },
];

export interface Criterion {
  key: string;
  label: string;
  weight: number;
}

export const CRITERIA: Criterion[] = [
  { key: "read", label: "Okunabilirlik", weight: 0.2 },
  { key: "contrast", label: "Kontrast", weight: 0.15 },
  { key: "premium", label: "Premium görünüm", weight: 0.15 },
  { key: "charts", label: "Grafik ayrımı", weight: 0.1 },
  { key: "status", label: "Durum renklerinin netliği", weight: 0.15 },
  { key: "fit", label: "Öğrenci ve kurum uyumu", weight: 0.15 },
  { key: "fatigue", label: "Uzun kullanım yorgunluğu", weight: 0.1 },
];

export const SCORES: Record<PaletteId, Record<string, { score: number; why: string }>> = {
  a: {
    read: { score: 9, why: "Nötr gri yüzeyler, birincil metin zemine karşı 16,7:1. Mor-mavi yalnızca eylemlerde." },
    contrast: { score: 9, why: "97 çiftin tamamı geçiyor; koyu temada düğme metni 4,67 → 4,96:1 iyileşti." },
    premium: { score: 7, why: "Modern ama sık görülen SaaS tonu; ayırt edici değil." },
    charts: { score: 8, why: "Yeni seri seti: renk körlüğü simülasyonunda en küçük ΔE00 12,3 (Faz 1.0'da koyu deutan 2,8)." },
    status: { score: 8, why: "Başarı/uyarı/hata markadan net ayrılıyor; öğrenci bağlam rengi ve Geometri/Matematik markaya yakın (ΔE00 4–7)." },
    fit: { score: 8, why: "Öğrenciye sıcak, kuruma yeterince ciddi; geçiş maliyeti yok." },
    fatigue: { score: 8, why: "Gri zemin yorucu değil; koyu temada mor tonu az da olsa titreşebilir." },
  },
  b: {
    read: { score: 9, why: "Lacivert mürekkep çok net; hafif mavi-gri yüzeyler katmanları iyi ayırıyor." },
    contrast: { score: 9, why: "97 çiftin tamamı geçiyor; en düşük 3,19:1 (metin dışı öğe)." },
    premium: { score: 8, why: "Koyu lacivert tema en olgun görünen seçenek; açık temada kurumsal, banka uygulamasına kaçmıyor." },
    charts: { score: 8, why: "A ile aynı seri mantığı; koyu temada tritan ΔE00 8,8 ile biraz daha zayıf." },
    status: { score: 6, why: "Bilgi mavisi (ΔE00 6,9) ve Matematik ders rengi (ΔE00 1,5) markayla neredeyse aynı: bilgi kutusu ve Matematik çubuğu marka gibi okunuyor." },
    fit: { score: 8, why: "Kurum ve veli için en güven veren seçenek; öğrenci için bir miktar resmi." },
    fatigue: { score: 8, why: "Mavi uzun kullanımda en sakin ton; koyu lacivert zemin siyaha göre biraz daha doygun." },
  },
  c: {
    read: { score: 8, why: "Okunaklı; yeşilimsi nötrler ders renkleriyle yan yana biraz kirli görünebiliyor." },
    contrast: { score: 8, why: "97 çiftin tamamı geçiyor ama koyu temada en düşük oran 3,07:1 sınıra yakın." },
    premium: { score: 7, why: "Taze ve olumlu; koyu temada her yerde yeşil, finans uygulaması çağrışımı yapabiliyor." },
    charts: { score: 7, why: "Açık temada deutan simülasyonunda zümrüt ile mürdüm ΔE00 10,1; en zayıf seri ayrımı." },
    status: { score: 5, why: "Marka ile başarı yeşili (ΔE00 6,9) ve koç bağlam rengi (5,3) çakışıyor: okunmamış rozeti ve ilerleme halkası “tamamlandı” gibi okunuyor." },
    fit: { score: 7, why: "Öğrenci için motive edici; kurum için daha az güven telkin ediyor." },
    fatigue: { score: 8, why: "Düşük doygunlukta göz yormuyor." },
  },
};

export function weighted(id: PaletteId): number {
  return CRITERIA.reduce((s, c) => s + c.weight * SCORES[id][c.key]!.score, 0);
}

/** tests/palettes.mjs --md çıktısı (özet). */
export const MEASUREMENTS: { palette: string; theme: "açık" | "koyu"; minRatio: string; failed: number; button: string; series: string; nearest: string }[] = [
  { palette: "Faz 1.0", theme: "açık", minRatio: "3,03", failed: 0, button: "6,08", series: "29,9 / 16,1 / 10,2 / 6,0", nearest: "öğrenci bağlamı 4,2 · Geometri 5,2" },
  { palette: "Faz 1.0", theme: "koyu", minRatio: "3,34", failed: 0, button: "4,67", series: "27,8 / 14,5 / 2,8 / 5,3", nearest: "öğrenci bağlamı 4,8 · Geometri 6,6" },
  { palette: "A", theme: "açık", minRatio: "3,23", failed: 0, button: "6,08", series: "28,8 / 21,2 / 14,6 / 16,1", nearest: "öğrenci bağlamı 4,2 · Geometri 5,2" },
  { palette: "A", theme: "koyu", minRatio: "3,40", failed: 0, button: "4,96", series: "32,7 / 12,3 / 14,9 / 15,1", nearest: "öğrenci bağlamı 5,4 · Geometri 6,4" },
  { palette: "B", theme: "açık", minRatio: "3,21", failed: 0, button: "5,97", series: "32,0 / 21,2 / 14,6 / 13,8", nearest: "Matematik 1,5 · öğrenci bağlamı 2,6 · bilgi 6,9" },
  { palette: "B", theme: "koyu", minRatio: "3,19", failed: 0, button: "4,76", series: "34,7 / 12,3 / 14,9 / 8,8", nearest: "Matematik 3,5 · öğrenci bağlamı 4,9 · bilgi 8,3" },
  { palette: "C", theme: "açık", minRatio: "3,23", failed: 0, button: "5,48", series: "28,8 / 14,5 / 10,1 / 14,9", nearest: "koç bağlamı 5,3 · başarı 6,9 · Kimya 8,3" },
  { palette: "C", theme: "koyu", minRatio: "3,07", failed: 0, button: "5,12", series: "26,1 / 15,3 / 17,4 / 18,5", nearest: "koç bağlamı 5,2 · Kimya 8,8 · başarı 10,0" },
];
