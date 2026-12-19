import { CircleAlert, CircleCheck, Info, TriangleAlert, FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BannerTone = "info" | "success" | "warning" | "danger" | "neutral" | "prototype";

const TONE: Record<BannerTone, { box: string; icon: ReactNode }> = {
  info: { box: "border-info-line bg-info-bg", icon: <Info className="size-[18px] text-info" aria-hidden /> },
  success: { box: "border-success-line bg-success-bg", icon: <CircleCheck className="size-[18px] text-success" aria-hidden /> },
  warning: { box: "border-warning-line bg-warning-bg", icon: <TriangleAlert className="size-[18px] text-warning" aria-hidden /> },
  danger: { box: "border-danger-line bg-danger-bg", icon: <CircleAlert className="size-[18px] text-danger" aria-hidden /> },
  neutral: { box: "border-line-subtle bg-subtle", icon: <Info className="size-[18px] text-fg-muted" aria-hidden /> },
  prototype: { box: "border-dashed border-line-strong bg-surface", icon: <FlaskConical className="size-[18px] text-fg-secondary" aria-hidden /> },
};

export function Banner({ tone = "info", title, children, action, className, role }: { tone?: BannerTone; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string; role?: "status" | "alert" }) {
  const t = TONE[tone];
  return (
    <div role={role} className={cn("flex flex-col gap-3 rounded-lg border px-4 py-3 text-sm sm:flex-row sm:items-start", t.box, className)}>
      <div className="flex min-w-0 flex-1 gap-3">
        <span className="mt-px shrink-0">{t.icon}</span>
        <div className="min-w-0 leading-relaxed text-fg-secondary">
          {title ? <p className="font-medium text-fg">{title}</p> : null}
          {children ? <div className={title ? "mt-0.5" : undefined}>{children}</div> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 gap-2 pl-7 sm:pl-0">{action}</div> : null}
    </div>
  );
}
