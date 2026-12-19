"use client";
import { Switch as S } from "radix-ui";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export function SwitchControl({ checked, onCheckedChange, disabled, id, labelledBy, describedBy, label }: { checked: boolean; onCheckedChange: (v: boolean) => void; disabled?: boolean; id?: string; labelledBy?: string; describedBy?: string; label?: string }) {
  return (
    <S.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className="relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-transparent bg-line-strong transition-colors duration-200 data-[state=checked]:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
    >
      <S.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform duration-200 data-[state=checked]:translate-x-[18px]" />
    </S.Root>
  );
}

export interface SwitchFieldProps {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
  meta?: ReactNode;
  className?: string;
}

/** Etiket solda, anahtar sağda; tüm satır dokunma hedefi değildir, anahtarın kendisi 40×24 px. */
export function SwitchField({ label, description, checked, onCheckedChange, disabled, meta, className }: SwitchFieldProps) {
  const id = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <label id={`${id}-l`} htmlFor={id} className={cn("text-sm font-medium text-fg", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
          {label}
        </label>
        {description ? (
          <p id={`${id}-d`} className="mt-0.5 text-meta leading-snug text-fg-muted">
            {description}
          </p>
        ) : null}
        {meta ? <div className="mt-1.5">{meta}</div> : null}
      </div>
      <SwitchControl id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} labelledBy={`${id}-l`} describedBy={description ? `${id}-d` : undefined} />
    </div>
  );
}
