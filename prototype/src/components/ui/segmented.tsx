"use client";
import { ToggleGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface SegmentOption<V extends string> {
  value: V;
  label: string;
  icon?: ReactNode;
  /** Yalnızca simge gösterildiğinde etiket gizlenir ama erişilebilir ad olarak kalır */
  iconOnly?: boolean;
}

export function Segmented<V extends string>({ value, onValueChange, options, label, className, size = "md" }: { value: V; onValueChange: (v: V) => void; options: SegmentOption<V>[]; label: string; className?: string; size?: "sm" | "md" }) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onValueChange(v as V)}
      aria-label={label}
      className={cn("inline-flex items-center gap-0.5 rounded-lg bg-subtle p-1", className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          aria-label={o.iconOnly ? o.label : undefined}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium text-fg-secondary transition-colors duration-150 hover:text-fg data-[state=on]:bg-surface data-[state=on]:text-fg data-[state=on]:shadow-selected [&_svg]:size-4",
            size === "sm" ? "h-control-xs px-2.5 text-meta" : "h-control-sm px-3 text-sm",
          )}
        >
          {o.icon}
          {o.iconOnly ? null : o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
