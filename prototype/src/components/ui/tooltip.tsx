"use client";
import { Tooltip as T } from "radix-ui";
import type { ReactNode } from "react";

export const TooltipProvider = T.Provider;

export function Tooltip({ content, children, side = "top", align = "center" }: { content: ReactNode; children: ReactNode; side?: "top" | "right" | "bottom" | "left"; align?: "start" | "center" | "end" }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className="anim-pop z-[70] max-w-64 rounded-md bg-inverse px-2.5 py-1.5 text-xs font-medium leading-snug text-fg-inverse shadow-tooltip"
        >
          {content}
          <T.Arrow className="fill-[var(--bg-inverse)]" width={10} height={5} />
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
