import { Progress as P } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONE = {
  primary: "bg-primary",
  /** Karşılaştırmalı veri (rapor, grup ortalaması): grafik serisi rengi, marka değil */
  data: "bg-chart-1",
  success: "bg-success-solid",
  warning: "bg-warning-solid",
  danger: "bg-danger-solid",
  student: "bg-ctx-student",
  coach: "bg-ctx-coach",
  org: "bg-ctx-org",
  neutral: "bg-fg-muted",
} as const;

export interface ProgressBarProps {
  value: number;
  max?: number;
  label: string;
  /** Görünür etiket satırı; yoksa yalnızca erişilebilir ad kullanılır */
  showLabel?: boolean;
  valueText?: string;
  tone?: keyof typeof TONE;
  size?: "xs" | "sm" | "md";
  className?: string;
  trailing?: ReactNode;
}

export function ProgressBar({ value, max = 100, label, showLabel, valueText, tone = "primary", size = "sm", className, trailing }: ProgressBarProps) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {showLabel ? (
        <div className="flex items-baseline justify-between gap-2 text-meta">
          <span className="text-fg-secondary">{label}</span>
          <span className="num font-medium text-fg">{trailing ?? valueText}</span>
        </div>
      ) : null}
      <P.Root
        value={value}
        max={max}
        aria-label={label}
        getValueLabel={() => valueText ?? `%${Math.round(pct)}`}
        className={cn("relative w-full overflow-hidden rounded-full bg-subtle", size === "xs" ? "h-1" : size === "sm" ? "h-1.5" : "h-2.5")}
      >
        <P.Indicator className={cn("h-full rounded-full transition-[width] duration-300 ease-out", TONE[tone])} style={{ width: `${pct}%` }} />
      </P.Root>
    </div>
  );
}
