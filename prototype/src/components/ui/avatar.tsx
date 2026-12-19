import { Avatar as A } from "radix-ui";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

const SIZE = { xs: "size-6 text-micro", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-12 text-base" } as const;
const TONE = {
  neutral: "bg-subtle text-fg-secondary",
  student: "bg-ctx-student-bg text-ctx-student",
  coach: "bg-ctx-coach-bg text-ctx-coach",
  org: "bg-ctx-org-bg text-ctx-org",
  guardian: "bg-ctx-guardian-bg text-ctx-guardian",
} as const;

export function Avatar({ name, size = "sm", tone = "neutral", className }: { name: string; size?: keyof typeof SIZE; tone?: keyof typeof TONE; className?: string }) {
  return (
    <A.Root className={cn("inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold", SIZE[size], TONE[tone], className)}>
      <A.Fallback aria-hidden>{initials(name)}</A.Fallback>
    </A.Root>
  );
}
