/**
 * Veri görselleştirme token'ları (Faz 1.2). Renk değerleri src/styles/tokens.css "7. Veri
 * görselleştirme" bölümündedir; burada yalnızca CSS değişkenlerine başvurulur.
 *
 * Kurallar (GRAFIK_RENK_SISTEMI.md):
 * - Grafikler marka rengini (--action-primary) ve ders renklerini (--subject-*) KULLANMAZ.
 * - Seriler sabit sırayla atanır; sıra renk körlüğü güvenliğinin parçasıdır, döngüye girmez.
 *   Beşten fazla seri "Diğer" (CHART.neutral) altında toplanır ya da grafik bölünür.
 * - Renk tek başına anlam taşımaz: her serinin ayrıca işaretçi biçimi ve çizgi deseni vardır;
 *   değerler ekran okuyucu tablosunda veya görünür etikette de verilir.
 * - İyi/kötü anlamı taşıyan seriler durum renklerini (positive/caution/negative) kullanır.
 */

export const CHART = {
  series: ["var(--chart-series-1)", "var(--chart-series-2)", "var(--chart-series-3)", "var(--chart-series-4)", "var(--chart-series-5)"],
  neutral: "var(--chart-neutral)",
  muted: "var(--chart-series-1-muted)",
  track: "var(--chart-track)",
  trackEdge: "var(--chart-track-edge)",
  grid: "var(--chart-grid)",
  axis: "var(--chart-axis)",
  cursor: "var(--border-default)",
  surface: "var(--bg-surface)",
  positive: "var(--chart-positive)",
  caution: "var(--chart-caution)",
  negative: "var(--chart-negative)",
} as const;

/** Eksen yazısı: caption ölçeğinin bir üstü (12 px), eksen rengiyle. */
export const AXIS_TICK = { fill: CHART.axis, fontSize: 12 } as const;

export type SeriesShape = "circle" | "square" | "triangle" | "diamond";

export interface SeriesStyle {
  color: string;
  shape: SeriesShape;
  /** SVG stroke-dasharray; ilk seri düz çizgidir */
  dash: string | undefined;
}

/** Çok serili grafiklerin ikincil kodlaması: renk + işaretçi biçimi + çizgi deseni. */
export const SERIES_STYLE: readonly SeriesStyle[] = [
  { color: CHART.series[0], shape: "circle", dash: undefined },
  { color: CHART.series[1], shape: "square", dash: "6 3" },
  { color: CHART.series[2], shape: "triangle", dash: "2 3" },
  { color: CHART.series[3], shape: "diamond", dash: "8 3 2 3" },
  { color: CHART.series[4], shape: "circle", dash: "1 3" },
  { color: CHART.neutral, shape: "square", dash: "10 4" },
];

/** i. seri için stil; beşten sonrası "Diğer" (nötr) olarak kalır, renk döngüye girmez. */
export function seriesStyle(i: number): SeriesStyle {
  return SERIES_STYLE[Math.min(i, SERIES_STYLE.length - 1)]!;
}
