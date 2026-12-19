"use client";

import { memo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { formatNet } from "@/lib/format";
import { sameChartProps } from "./same-props";
import { AXIS_TICK, CHART } from "@/lib/chart-tokens";

export interface TrendPoint {
  key: string;
  label: string;
  value: number;
  detail?: string;
}

function TrendTooltip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload as TrendPoint;
  return (
    <div className="rounded-popover border border-line bg-raised px-3 py-2 text-meta shadow-tooltip">
      <p className="font-medium text-fg">{p.detail ?? p.label}</p>
      <p className="text-fg-muted">{p.label}</p>
      <p className="num mt-1 font-semibold text-fg">{formatNet(p.value)} net</p>
    </div>
  );
}

/** Tek serili net eğilimi: 2 px çizgi, 8 px işaretçi, silik ızgara, tek eksen; lejant yok (tek seri). */
function NetTrendChartImpl({ data, height = 240, yMax, label, color = CHART.series[0] }: { data: TrendPoint[]; height?: number; yMax?: number; label: string; color?: string }) {
  const max = yMax ?? Math.ceil((Math.max(...data.map((d) => d.value), 10) * 1.1) / 10) * 10;
  return (
    <div role="img" aria-label={label} style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -12 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} tickMargin={8} interval="preserveStartEnd" />
          <YAxis domain={[0, max]} tickLine={false} axisLine={false} tick={AXIS_TICK} width={44} tickFormatter={(v: number) => String(v)} />
          <Tooltip content={TrendTooltip} cursor={{ stroke: CHART.cursor, strokeWidth: 1 }} isAnimationActive={false} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={{ r: 4, fill: color, stroke: CHART.surface, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: color, stroke: CHART.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Değer karşılaştırmalı memo: veri değişmedikçe Recharts yeniden hesaplamaz (Faz 1.3, INP). */
export const NetTrendChart = memo(NetTrendChartImpl, sameChartProps);
