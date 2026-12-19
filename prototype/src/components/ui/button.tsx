import { Slot } from "radix-ui";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary shadow-card hover:bg-primary-hover active:bg-primary-active",
  secondary: "bg-secondary text-on-secondary hover:bg-secondary-hover active:bg-secondary-active",
  outline: "border border-line bg-surface text-fg shadow-card hover:bg-subtle active:bg-hover",
  ghost: "text-fg-secondary hover:bg-hover hover:text-fg active:bg-secondary-active",
  danger: "bg-danger-action text-on-danger shadow-card hover:bg-danger-action-hover active:bg-danger-action-active",
  link: "text-link underline underline-offset-4 hover:decoration-2 h-auto! min-h-auto! px-0!",
};
// min-h: esnek kapta (flex-1, dikey sütun) düğme yüksekliği içeriğe çökmesin
const SIZE: Record<ButtonSize, string> = {
  sm: "h-control-sm min-h-control-sm gap-1.5 rounded-control px-2.5 text-meta",
  md: "h-control-md min-h-control-md gap-2 rounded-control px-3.5 text-sm",
  lg: "h-control-lg min-h-control-lg gap-2 rounded-lg px-5 text-body",
};

export const buttonClass = (variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) =>
  cn(
    "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium transition-colors duration-150",
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "[&_svg]:size-4 [&_svg]:shrink-0",
    VARIANT[variant],
    SIZE[size],
    className,
  );

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
  loading?: boolean;
}

export function Button({ variant = "primary", size = "md", asChild, loading, className, children, disabled, type, ...props }: ButtonProps) {
  if (asChild) {
    // Slot tek bir alt öğe ister; bağlantılar için yükleniyor durumu yoktur.
    return (
      <Slot.Root className={buttonClass(variant, size, className)} {...props}>
        {children}
      </Slot.Root>
    );
  }
  const Comp = "button";
  return (
    <Comp
      className={buttonClass(variant, size, className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      type={asChild ? undefined : (type ?? "button")}
      {...props}
    >
      {loading && !asChild ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
      {children}
    </Comp>
  );
}
