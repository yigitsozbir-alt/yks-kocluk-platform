import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("anim-skeleton rounded-md bg-subtle", className)} />;
}
