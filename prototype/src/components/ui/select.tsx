"use client";
import { Select as S } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface SelectOption {
  value: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onValueChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function Select({ value, onValueChange, options, placeholder = "Seç", size = "md", className, ...a11y }: SelectProps) {
  return (
    <S.Root value={value} onValueChange={onValueChange} disabled={a11y.disabled}>
      <S.Trigger
        id={a11y.id}
        aria-label={a11y["aria-label"]}
        aria-describedby={a11y["aria-describedby"]}
        aria-invalid={a11y["aria-invalid"]}
        className={cn(
          "inline-flex w-full items-center justify-between gap-2 rounded-control border border-line-strong bg-surface px-3 text-left text-sm text-fg transition-colors duration-150",
          "hover:border-fg-muted focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus data-[placeholder]:text-fg-muted",
          "aria-[invalid=true]:border-danger-solid disabled:cursor-not-allowed disabled:bg-subtle [&>span]:flex [&>span]:min-w-0 [&>span]:items-center [&>span]:gap-2 [&>span]:truncate",
          size === "sm" ? "h-control-sm text-meta" : "h-control-field",
          className,
        )}
      >
        <S.Value placeholder={placeholder} />
        <S.Icon>
          <ChevronDown className="size-4 text-fg-muted" aria-hidden />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={4}
          collisionPadding={8}
          className="anim-pop z-[60] max-h-[min(22rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-popover border border-line bg-raised shadow-popover"
        >
          <S.Viewport className="p-1">
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                disabled={o.disabled}
                className="relative flex min-h-9 cursor-pointer select-none items-center gap-2 rounded-md py-1.5 pl-8 pr-3 text-sm text-fg outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-hover"
              >
                <S.ItemIndicator className="absolute left-2 inline-flex">
                  <Check className="size-4 text-primary" aria-hidden />
                </S.ItemIndicator>
                {o.icon}
                <S.ItemText>{o.label}</S.ItemText>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
