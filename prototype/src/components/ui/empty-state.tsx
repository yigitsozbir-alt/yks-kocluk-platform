import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { TYPE } from "@/lib/typography";

/** Boş durum = açıklama + tek birincil eylem (UX §5). */
/** `titleAs`: boş durum sayfanın tek içeriğiyse başlık `h1` olmalı (sayfada tek h1 kuralı); varsayılan `p`. */
export function EmptyState({ icon, title, description, action, className, compact, titleAs: Title = "p" }: { icon: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string; compact?: boolean; titleAs?: "p" | "h1" | "h2" | "h3" }) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "gap-2 px-4 py-8" : "gap-3 px-6 py-14", className)}>
      <div className="flex size-11 items-center justify-center rounded-full bg-subtle text-fg-muted [&_svg]:size-5" aria-hidden>
        {icon}
      </div>
      <div className="max-w-sm">
        <Title className={TYPE.cardTitle}>{title}</Title>
        {description ? <p className={cn("mt-1", TYPE.bodySecondary)}>{description}</p> : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
