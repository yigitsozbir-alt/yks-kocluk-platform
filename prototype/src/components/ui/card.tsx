import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { TYPE } from "@/lib/typography";

export function Card({ className, as: As = "section", ...props }: Omit<ComponentProps<"section">, "ref"> & { as?: "section" | "div" | "article" }) {
  return <As className={cn("rounded-card border border-line-subtle bg-surface shadow-card", className)} {...props} />;
}

export function CardHeader({ title, description, action, className, level = 2, icon }: { title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string; level?: 2 | 3; icon?: ReactNode }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className={cn("flex items-start justify-between gap-3 px-card pb-2 pt-4", className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {icon ? <span className="mt-0.5 text-fg-muted [&_svg]:size-4">{icon}</span> : null}
        <div className="min-w-0">
          <H className={TYPE.cardTitle}>{title}</H>
          {description ? <p className={cn("mt-0.5", TYPE.description)}>{description}</p> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-1">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-card pb-card", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex items-center gap-2 border-t border-line-subtle px-card py-3", className)} {...props} />;
}

/** Kart kullanmadan başlıklı bölüm — her şeyi karta koymamak için. */
export function Section({ title, description, action, children, className, id }: { title: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section className={cn("flex flex-col gap-3", className)} aria-labelledby={id}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className={TYPE.cardTitle}>
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-meta text-fg-muted">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
