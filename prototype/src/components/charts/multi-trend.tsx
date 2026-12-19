"use client";

import { memo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { formatNet } from "@/lib/format";
import { sameChartProps } from "./same-props";
import { AXIS_TICK, CHART, seriesStyle, type SeriesShape } from "@/lib/chart-tokens";

export interface Series {
  key: string;
  label: string;
}

type Shape = SeriesShape;

export function Marker({ shape, color, size = 10 }: { shape: Shape; color: string; size?: number }) {
  const h = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="shrink-0">
      {shape === "circle" ? <circle cx={h} cy={h} r={h - 1} fill={color} /> : null}
      {shape === "square" ? <rect x={1} y={1} width={size - 2} height={size - 2} rx={1} fill={color} /> : null}
      {shape === "triangle" ? <path d={`M${h} 0.5 L${size - 0.5} ${size - 1} L0.5 ${size - 1} Z`} fill={color} /> : null}
      {shape === "diamond" ? <path d={`M${h} 0 L${size} ${h} L${h} ${size} L0 ${h} Z`} fill={color} /> : null}
    </svg>
  );
}

function dotFor(i: number) {
  const st = seriesStyle(i);
  // recharts dot render fonksiyonu
  const Dot = (props: { cx?: number; cy?: number; index?: number }) => {
    const { cx, cy, index } = props;
    if (cx == null || cy == null) return <g key={`e-${i}-${index}`} />;
    const s = 9;
    return (
      <g key={`d-${i}-${index}`} transform={`translate(${cx - s / 2} ${cy - s / 2})`}>
        <rect x={-1.5} y={-1.5} width={s + 3} height={s + 3} rx={3} fill={CHART.surface} opacity={0.9} />
        {st.shape === "circle" ? <circle cx={s / 2} cy={s / 2} r={s / 2 - 0.5} fill={st.color} /> : null}
        {st.shape === "square" ? <rect x={0.5} y={0.5} width={s - 1} height={s - 1} rx={1} fill={st.color} /> : null}
        {st.shape === "triangle" ? <path d={`M${s / 2} 0 L${s} ${s} L0 ${s} Z`} fill={st.color} /> : null}
        {st.shape === "diamond" ? <path d={`M${s / 2} 0 L${s} ${s / 2} L${s / 2} ${s} L0 ${s / 2} Z`} fill={st.color} /> : null}
      </g>
    );
  };
  Dot.displayName = `SeriesDot${i}`;
  return Dot;
}

function MultiTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-popover border border-line bg-raised px-3 py-2 text-meta shadow-tooltip">
      <p className="mb-1 font-medium text-fg">{label}</p>
      <ul className="space-y-0.5">
        {payload.map((p, i) => (
          <li key={String(p.dataKey)} className="flex items-center gap-2 text-fg-secondary">
            <Marker shape={seriesStyle(i).shape} color={String(p.color)} size={9} />
            <span className="flex-1">{p.name}</span>
            <span className="num font-semibold text-fg">{typeof p.value === "number" ? formatNet(p.value) : "—"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SeriesLegend({ series }: { series: Series[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-meta text-fg-secondary" aria-hidden>
      {series.map((s, i) => {
        const st = seriesStyle(i);
        return (
          <li key={s.key} className="flex items-center gap-1.5">
            <svg width="22" height="10" aria-hidden className="shrink-0">
              <line x1="0" y1="5" x2="22" y2="5" stroke={st.color} strokeWidth="2" strokeDasharray={st.dash} />
            </svg>
            <Marker shape={st.shape} color={st.color} />
            {s.label}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Çok serili çizgi grafiği (ör. TYT bölüm netleri). Ekran okuyucu için grafik bir bütün olarak
 * `label` ile özetlenir; ayrıntılı değerler her kullanımda yanındaki tabloda verilmelidir.
 */
function MultiTrendChartImpl({ data, series, height = 240, yMax, label, xKey = "label" }: { data: Record<string, string | number | null>[]; series: Series[]; height?: number; yMax?: number; label: string; xKey?: string }) {
  const values = data.flatMap((d) => series.map((s) => (typeof d[s.key] === "number" ? (d[s.key] as number) : 0)));
  const max = yMax ?? Math.ceil((Math.max(...values, 10) * 1.1) / 5) * 5;
  return (
    <div className="flex flex-col gap-3">
      <SeriesLegend series={series} />
      <div role="img" aria-label={label} style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: -12 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={AXIS_TICK} tickMargin={8} interval="preserveStartEnd" />
            <YAxis domain={[0, max]} tickLine={false} axisLine={false} tick={AXIS_TICK} width={44} />
            <Tooltip content={MultiTooltip} cursor={{ stroke: CHART.cursor, strokeWidth: 1 }} isAnimationActive={false} />
            {series.map((s, i) => {
              const st = seriesStyle(i);
              return <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={st.color} strokeWidth={2} strokeDasharray={st.dash} dot={dotFor(i)} activeDot={{ r: 6, fill: st.color, stroke: CHART.surface, strokeWidth: 2 }} isAnimationActive={false} connectNulls />;
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Değer karşılaştırmalı memo: veri değişmedikçe Recharts yeniden hesaplamaz (Faz 1.3, INP). */
export const MultiTrendChart = memo(MultiTrendChartImpl, sameChartProps);
