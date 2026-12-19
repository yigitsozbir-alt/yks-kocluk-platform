"use client";
import { Accordion as A } from "radix-ui";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export function Accordion({ items }: { items: { id: string; q: string; a: ReactNode }[] }) {
  return (
    <A.Root type="single" collapsible className="divide-y divide-line-subtle border-y border-line-subtle">
      {items.map((it) => (
        <A.Item key={it.id} value={it.id}>
          <A.Header>
            <A.Trigger className="group flex w-full items-center justify-between gap-4 py-4 text-left text-body font-medium text-fg hover:text-link">
              {it.q}
              <ChevronDown className="size-4 shrink-0 text-fg-muted transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
            </A.Trigger>
          </A.Header>
          <A.Content className="pb-4 pr-8 text-sm leading-relaxed text-fg-secondary">{it.a}</A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}
