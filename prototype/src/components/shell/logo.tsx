import Link from "next/link";
import { cn } from "@/lib/cn";

/** Geçici işaret — marka ve ad kararı verilmedi (K-S11). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--action-primary)" />
      <path d="M9 21.5 14.5 16 18 19.5 23.5 11" fill="none" stroke="var(--action-primary-fg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23.5" cy="11" r="2.2" fill="var(--action-primary-fg)" />
    </svg>
  );
}

export function Logo({ href = "/", compact, className }: { href?: string; compact?: boolean; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 rounded-md", className)} aria-label="YKS Koçluk 2.0 (geçici ad) — ana sayfa">
      <LogoMark />
      {compact ? null : (
        <span className="flex items-baseline gap-1 text-body font-semibold tracking-tight text-fg">
          YKS Koçluk <span className="text-fg-muted">2.0</span>
        </span>
      )}
    </Link>
  );
}
