import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface ProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  label: string;
  valueText: string;
  children?: ReactNode;
  tone?: "primary" | "success" | "student" | "coach";
  className?: string;
}

const STROKE = {
  primary: "var(--action-primary)",
  success: "var(--feedback-success-solid)",
  student: "var(--context-student)",
  coach: "var(--context-coach)",
};

/** Dairesel ilerleme. role=progressbar + metin değeri; renk tek başına bilgi taşımaz. */
export function ProgressRing({ value, max = 100, size = 112, stroke = 10, label, valueText, children, tone = "primary", className }: ProgressRingProps) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-subtle)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={STROKE[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 320ms cubic-bezier(0.2,0.8,0.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
