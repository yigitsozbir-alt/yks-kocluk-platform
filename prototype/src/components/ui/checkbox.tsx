"use client";
import { Checkbox as C } from "radix-ui";
import { Check } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
}

export function Checkbox({ checked, onCheckedChange, label, description, disabled, required, invalid, describedBy, className }: CheckboxProps) {
  const id = useId();
  const descId = description ? `${id}-d` : undefined;
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <C.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        disabled={disabled}
        aria-required={required || undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={[descId, describedBy].filter(Boolean).join(" ") || undefined}
        className={cn(
          "relative mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-checkbox after:absolute after:-inset-1 after:content-[''] border border-line-strong bg-surface text-on-primary transition-colors duration-150",
          "data-[state=checked]:border-primary data-[state=checked]:bg-primary hover:border-fg-muted disabled:cursor-not-allowed disabled:opacity-50",
          invalid && "border-danger-solid",
        )}
      >
        <C.Indicator className="anim-check">
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
        </C.Indicator>
      </C.Root>
      <div className="min-w-0 text-sm leading-snug">
        <label htmlFor={id} className={cn("cursor-pointer text-fg", disabled && "cursor-not-allowed text-fg-muted")}>
          {label}
        </label>
        {description ? (
          <p id={descId} className="mt-0.5 text-meta text-fg-muted">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
