import { Atom, BookOpenText, ClipboardList, FlaskConical, Globe, Landmark, Leaf, Sigma, Triangle, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { SUBJECTS } from "@/data/subjects";
import type { SubjectId } from "@/data/types";
import { cn } from "@/lib/cn";

export const SUBJECT_ICON: Record<SubjectId, LucideIcon> = {
  mat: Sigma,
  geo: Triangle,
  fiz: Atom,
  kim: FlaskConical,
  bio: Leaf,
  tur: BookOpenText,
  tar: Landmark,
  cog: Globe,
  genel: ClipboardList,
};

export function subjectVar(id: SubjectId): string {
  return id === "genel" ? "var(--subject-other)" : `var(--subject-${id})`;
}

export function subjectStyle(id: SubjectId): CSSProperties {
  return { "--sc": subjectVar(id) } as CSSProperties;
}

/** Ders simgesi, renkli yumuşak zeminde. Renk tek başına anlam taşımaz: ad her zaman yakında yazılıdır. */
export function SubjectIcon({ id, size = "md", className }: { id: SubjectId; size?: "sm" | "md" | "lg"; className?: string }) {
  const Icon = SUBJECT_ICON[id];
  return (
    <span
      style={subjectStyle(id)}
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg subject-tint text-[var(--sc)]",
        size === "sm" ? "size-6 rounded-md [&_svg]:size-3.5" : size === "md" ? "size-8 [&_svg]:size-4" : "size-10 [&_svg]:size-5",
        className,
      )}
    >
      <Icon strokeWidth={2.25} />
    </span>
  );
}

export function SubjectChip({ id, className, label }: { id: SubjectId; className?: string; label?: string }) {
  const Icon = SUBJECT_ICON[id];
  return (
    <span
      style={subjectStyle(id)}
      className={cn("inline-flex h-6 max-w-full items-center gap-1 rounded-md subject-tint px-1.5 text-xs font-medium subject-ink", className)}
    >
      <Icon className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
      <span className="truncate">{label ?? SUBJECTS[id].name}</span>
    </span>
  );
}

export function SubjectDot({ id, className }: { id: SubjectId; className?: string }) {
  return <span aria-hidden style={subjectStyle(id)} className={cn("inline-block size-2 shrink-0 rounded-full bg-[var(--sc)]", className)} />;
}
