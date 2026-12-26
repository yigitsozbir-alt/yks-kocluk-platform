"use client";
import { RadioGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface RadioCardOption<V extends string> {
  value: V;
  label: string;
  description?: string;
  icon?: ReactNode;
}

/** Kart görünümlü radyo grubu (rol seçimi, enerji ölçeği vb.). Ok tuşlarıyla gezilir. */
export function RadioCards<V extends string>({ value, onValueChange, options, label, columns = "grid-cols-1 sm:grid-cols-2", className, compact, describedBy, required }: { value: V | ""; onValueChange: (v: V) => void; options: RadioCardOption<V>[]; label: string; columns?: string; className?: string; compact?: boolean; describedBy?: string; required?: boolean }) {
  return (
    <RadioGroup.Root value={value} onValueChange={(v) => onValueChange(v as V)} aria-label={label} aria-describedby={describedBy} required={required} className={cn("grid gap-2", columns, className)}>
      {options.map((o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          className={cn(
            "group flex w-full gap-3 rounded-lg border border-line bg-surface text-left transition-colors duration-150 hover:border-line-strong hover:bg-subtle",
            "data-[state=checked]:border-primary data-[state=checked]:bg-primary-subtle data-[state=checked]:outline-1 data-[state=checked]:outline-primary",
            compact ? "flex-col items-center gap-1 px-2 py-2.5 text-center" : "items-start p-3.5",
          )}
        >
          {o.icon ? <span className={cn("text-fg-muted group-data-[state=checked]:text-primary [&_svg]:size-5", !compact && "mt-0.5")}>{o.icon}</span> : null}
          <span className="min-w-0">
            <span className={cn("block font-medium text-fg", compact ? "text-xs" : "text-sm")}>{o.label}</span>
            {o.description ? <span className="mt-0.5 block text-meta leading-snug text-fg-muted">{o.description}</span> : null}
          </span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
