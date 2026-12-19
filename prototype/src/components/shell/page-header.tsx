import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { TYPE } from "@/lib/typography";

export function PageHeader({ title, description, actions, back, eyebrow, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string; mobileOnly?: boolean }; eyebrow?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {back ? (
          <Link href={back.href} className={cn("-ml-1 mb-2 inline-flex h-8 items-center gap-1 rounded-md pl-0.5 pr-2 text-meta font-medium text-fg-muted hover:bg-hover hover:text-fg", back.mobileOnly && "md:hidden")}>
            <ChevronLeft className="size-4" aria-hidden />
            {back.label}
          </Link>
        ) : null}
        {eyebrow ? <div className="mb-1 text-meta text-fg-muted">{eyebrow}</div> : null}
        <h1 className={TYPE.pageTitle}>{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-fg-secondary">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
