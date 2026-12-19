"use client";
import { Tabs as T } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const Tabs = T.Root;

export function TabsList({ className, variant = "underline", ...props }: ComponentProps<typeof T.List> & { variant?: "underline" | "pill" }) {
  return (
    <T.List
      className={cn(
        variant === "underline"
          ? "scrollbar-none flex items-center gap-1 overflow-x-auto border-b border-line-subtle"
          : "inline-flex items-center gap-0.5 rounded-lg bg-subtle p-1",
        className,
      )}
      {...props}
    />
  );
}

export function TabsTrigger({ className, variant = "underline", ...props }: ComponentProps<typeof T.Trigger> & { variant?: "underline" | "pill" }) {
  return (
    <T.Trigger
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors duration-150 [&_svg]:size-4",
        variant === "underline"
          ? "relative h-control-field px-3 text-fg-muted hover:text-fg data-[state=active]:text-fg after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full data-[state=active]:after:bg-primary"
          : "h-control-sm rounded-control px-3 text-fg-secondary hover:text-fg data-[state=active]:bg-surface data-[state=active]:text-fg data-[state=active]:shadow-selected",
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof T.Content>) {
  return <T.Content className={cn("outline-none", className)} {...props} />;
}
