"use client";
import { Popover as P } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Popover({ trigger, children, className, align = "start" }: { trigger: ReactNode; children: ReactNode; className?: string; align?: "start" | "center" | "end" }) {
  return (
    <P.Root>
      <P.Trigger asChild>{trigger}</P.Trigger>
      <P.Portal>
        <P.Content align={align} sideOffset={6} collisionPadding={8} className={cn("anim-pop z-[60] w-72 rounded-popover border border-line bg-raised p-4 text-sm shadow-popover", className)}>
          {children}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
