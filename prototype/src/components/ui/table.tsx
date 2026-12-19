import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Tablo kendi kabında yatay kayar; sayfanın kendisi taşmaz (WCAG 1.4.10 veri tablosu istisnası).
 * `relative`: hücrelerdeki mutlak konumlu öğeler (ör. sr-only metin) kaydırma kabına bağlanır;
 * yoksa kabın dışındaki bir ataya bağlanıp belgeyi yatay taşırırlar.
 */
export function Table({ label, className, children, caption }: { label: string; className?: string; children: ReactNode; caption?: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={cn("relative w-full overflow-x-auto", className)}>
      <table className="w-full border-separate border-spacing-0 text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {children}
      </table>
    </div>
  );
}

export function Th({ className, children, sort, onSort, align = "left", ...props }: ComponentProps<"th"> & { sort?: "asc" | "desc" | "none"; onSort?: () => void; align?: "left" | "right" | "center" }) {
  const alignCls = align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
  return (
    <th
      scope="col"
      aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : sort === "none" ? "none" : undefined}
      className={cn("sticky top-0 h-10 whitespace-nowrap border-b border-line-subtle bg-surface px-3 text-xs font-medium text-fg-muted first:pl-4 last:pr-4", alignCls, className)}
      {...props}
    >
      {onSort ? (
        <button type="button" onClick={onSort} className={cn("inline-flex min-h-6 items-center gap-1 rounded hover:text-fg", align === "right" && "flex-row-reverse")}>
          {children}
          {sort === "asc" ? <ArrowUp className="size-3.5" aria-hidden /> : sort === "desc" ? <ArrowDown className="size-3.5" aria-hidden /> : <ArrowUpDown className="size-3.5 opacity-60" aria-hidden />}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export function Td({ className, align = "left", ...props }: ComponentProps<"td"> & { align?: "left" | "right" | "center" }) {
  return (
    <td
      className={cn(
        "h-12 border-b border-line-subtle px-3 align-middle text-fg first:pl-4 last:pr-4",
        align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left",
        className,
      )}
      {...props}
    />
  );
}

export function Tr({ className, interactive, ...props }: ComponentProps<"tr"> & { interactive?: boolean }) {
  return <tr className={cn("[&:last-child>td]:border-b-0", interactive && "cursor-pointer hover:bg-subtle", className)} {...props} />;
}
