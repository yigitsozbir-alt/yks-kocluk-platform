"use client";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Tooltip } from "./tooltip";

type Size = "sm" | "md" | "lg";
const SIZE: Record<Size, string> = {
  sm: "size-control-sm [&_svg]:size-4",
  md: "size-control-md [&_svg]:size-[18px]",
  lg: "size-control-lg [&_svg]:size-5",
};
const VARIANT = {
  ghost: "text-fg-secondary hover:bg-hover hover:text-fg active:bg-secondary-active",
  outline: "border border-line bg-surface text-fg-secondary shadow-card hover:bg-subtle hover:text-fg active:bg-hover",
  primary: "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-active",
} as const;

export interface IconButtonProps extends Omit<ComponentProps<"button">, "children"> {
  /** Ekran okuyucu ve ipucu metni — zorunlu */
  label: string;
  icon: ReactNode;
  size?: Size;
  variant?: keyof typeof VARIANT;
  tooltip?: boolean;
}

export function IconButton({ label, icon, size = "md", variant = "ghost", tooltip = true, className, type, ...props }: IconButtonProps) {
  const btn = (
    <button
      type={type ?? "button"}
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-control transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
        SIZE[size],
        VARIANT[variant],
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  );
  return tooltip ? <Tooltip content={label}>{btn}</Tooltip> : btn;
}
