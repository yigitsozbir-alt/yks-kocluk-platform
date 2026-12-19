"use client";
import { DropdownMenu as M } from "radix-ui";
import { Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const Menu = M.Root;
export const MenuTrigger = M.Trigger;
export const MenuGroup = M.Group;
export const MenuRadioGroup = M.RadioGroup;

export function MenuContent({ className, align = "end", children, ...props }: ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        collisionPadding={8}
        className={cn("anim-pop z-[60] min-w-52 overflow-hidden rounded-popover border border-line bg-raised p-1 shadow-popover", className)}
        {...props}
      >
        {children}
      </M.Content>
    </M.Portal>
  );
}

const itemCls =
  "relative flex min-h-9 cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-fg outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-hover [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-fg-muted";

export function MenuItem({ className, destructive, ...props }: ComponentProps<typeof M.Item> & { destructive?: boolean }) {
  return <M.Item className={cn(itemCls, destructive && "text-danger [&_svg]:text-danger", className)} {...props} />;
}

export function MenuRadioItem({ className, children, ...props }: ComponentProps<typeof M.RadioItem>) {
  return (
    <M.RadioItem className={cn(itemCls, "pr-8", className)} {...props}>
      {children}
      <M.ItemIndicator className="absolute right-2.5 inline-flex">
        <Check className="text-primary!" aria-hidden />
      </M.ItemIndicator>
    </M.RadioItem>
  );
}

export function MenuLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <M.Label className={cn("px-2.5 pb-1 pt-2 text-xs font-medium text-fg-muted", className)}>{children}</M.Label>;
}

export function MenuSeparator() {
  return <M.Separator className="-mx-1 my-1 h-px bg-line-subtle" />;
}
