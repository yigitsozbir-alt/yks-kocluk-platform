import { cn } from "@/lib/cn";
import { CHART } from "@/lib/chart-tokens";

/** Küçük eğilim çizgisi. Erişilebilir adı zorunludur (UX §7: sparkline'ın metin karşılığı). */
export function Sparkline({ values, label, width = 120, height = 36, className, color = CHART.series[0] }: { values: number[]; label: string; width?: number; height?: number; className?: string; color?: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 3;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (v - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1]!;
  const area = `${d} L${last[0].toFixed(1)},${height} L${pts[0]![0].toFixed(1)},${height} Z`;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={cn("overflow-visible", className)}>
      <path d={area} fill={color} opacity={0.08} />
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r={3} fill={color} stroke={CHART.surface} strokeWidth={1.5} />
    </svg>
  );
}
