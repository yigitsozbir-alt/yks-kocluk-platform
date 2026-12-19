import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "danger" | "info" | "student" | "coach" | "org" | "guardian" | "outline";

const TONE: Record<BadgeTone, string> = {
  neutral: "bg-subtle text-fg-secondary",
  primary: "bg-primary-subtle text-on-primary-subtle",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
  info: "bg-info-bg text-info",
  student: "bg-ctx-student-bg text-ctx-student",
  coach: "bg-ctx-coach-bg text-ctx-coach",
  org: "bg-ctx-org-bg text-ctx-org",
  guardian: "bg-ctx-guardian-bg text-ctx-guardian",
  outline: "border border-line text-fg-secondary",
};

export function Badge({ tone = "neutral", children, icon, className, size = "md" }: { tone?: BadgeTone; children: ReactNode; icon?: ReactNode; className?: string; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-md font-medium [&_svg]:size-3.5 [&_svg]:shrink-0",
        size === "sm" ? "h-5 px-1.5 text-caption" : "h-6 px-2 text-xs",
        TONE[tone],
        className,
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Navigasyondaki okunmamış/bekleyen sayısı. Ekran okuyucu için metin ayrıca verilir. */
export function CountBadge({ count, label, className }: { count: number; label: string; className?: string }) {
  if (count <= 0) return null;
  return (
    <span className={cn("num inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-caption font-semibold text-on-primary", className)}>
      <span aria-hidden>{count > 99 ? "99+" : count}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
