"use client";
import { memo, startTransition, useOptimistic } from "react";
import { Check, ChevronRight, Lock, Minus, PenLine, Slash } from "lucide-react";
import { SUBJECTS, TASK_TYPES } from "@/data/subjects";
import type { Task } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import { calcNet } from "@/data/exam-defs";
import { formatNet } from "@/lib/format";
import { SubjectIcon } from "./subject";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";

/** Görev adı: koçun verdiği ad, yoksa konu. */
export const taskName = (t: Task) => t.title ?? t.topic;

/** Kartlarda tek ölçü: soru görevlerinde soru sayısı, diğerlerinde süre. */
export function taskQty(t: Task): string {
  return t.targetQuestions && (t.type === "soru" || t.type === "deneme") ? `${t.targetQuestions} soru` : formatDuration(t.targetMinutes);
}

export const SOURCE_TEXT = {
  coach: { short: "Koçun atadı", long: "Koçunun atadığı görev — adı, dersi, konusu, süresi ve açıklaması kilitli; durum, sonuç ve kendi notunu girebilirsin." },
  self: { short: "Kendi görevin", long: "Kendi eklediğin görev — istediğin zaman düzenleyebilir ya da silebilirsin." },
} as const;

/** Görevin kaynağı: kilit = koç atadı, kalem = kendi görevin. Simge görseldir; ad ekran okuyucuya metin olarak verilir. */
export function SourceMark({ source, className }: { source: Task["source"]; className?: string }) {
  const Icon = source === "coach" ? Lock : PenLine;
  return (
    <span className={cn("inline-flex shrink-0 text-fg-muted", className)}>
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">, {SOURCE_TEXT[source].short}</span>
    </span>
  );
}

export function taskMeta(t: Task): string {
  const parts = [TASK_TYPES[t.type].label];
  if (t.targetQuestions) parts.push(`${t.targetQuestions} soru`);
  parts.push(formatDuration(t.targetMinutes));
  return parts.join(" · ");
}

export const STATUS_LABEL: Record<Task["status"], string> = {
  bekliyor: "Bekliyor",
  tamamlandi: "Tamamlandı",
  kismen: "Kısmen",
  atlandi: "Atlandı",
};

/** Tek dokunuşla tamamlama düğmesi — 44×44 px dokunma hedefi; durum metinle de verilir. */
/**
 * Tamamlama düğmesi. Faz 1.3 (INP): düğme **iyimser** durum gösterir. Basınca işaret hemen değişir
 * (`useOptimistic`, acil güncelleme: yalnızca bu düğme yeniden oluşturulur); depo güncellemesi ve ona bağlı
 * bütün sayfa (sayaçlar, halka, grafikler, bildirim) aynı React geçişinde (`startTransition`) arka planda,
 * kesilebilir biçimde oluşturulur. Geçiş bitince düğme yine deponun gerçek değerini gösterir.
 * Geçiş sürerken ikinci basış aynı hedef durumu yeniden ister (hedef, iyimser değerden değil `task`'tan
 * hesaplanır); böylece düğme ile depo birbirinden ayrışamaz.
 */
export function CompleteToggle({ task, onToggle, disabled, size = "md" }: { task: Task; onToggle: () => void; disabled?: boolean; size?: "sm" | "md" }) {
  const [status, setOptimisticStatus] = useOptimistic(task.status);
  const done = status === "tamamlandi";
  const partial = status === "kismen";
  const skipped = status === "atlandi";
  return (
    <button
      type="button"
      onClick={() =>
        startTransition(() => {
          setOptimisticStatus(task.status === "tamamlandi" ? "bekliyor" : "tamamlandi");
          onToggle();
        })
      }
      disabled={disabled}
      aria-pressed={done}
      aria-label={done ? `${taskName(task)}: tamamlandı. Tamamlanmadı olarak işaretle` : `${taskName(task)}: tamamlandı olarak işaretle`}
      className="group -m-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed"
    >
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full border-2 transition-colors duration-150",
          size === "sm" ? "size-[22px] [&_svg]:size-3.5" : "size-[26px]",
          done && "border-success-solid bg-success-solid text-on-solid",
          partial && "border-warning-solid bg-warning-bg text-warning",
          skipped && "border-line-strong bg-subtle text-fg-muted",
          !done && !partial && !skipped && "border-line-strong group-hover:border-success-solid group-hover:bg-success-bg",
        )}
      >
        {done ? <Check className="anim-check size-4" strokeWidth={3} aria-hidden /> : partial ? <Minus className="size-4" strokeWidth={3} aria-hidden /> : skipped ? <Slash className="size-3.5" strokeWidth={2.5} aria-hidden /> : null}
      </span>
    </button>
  );
}

/**
 * Görev satırı. `memo` ile sarılıdır: bir görev işaretlenince yalnızca o satır yeniden oluşturulur
 * (değişmeyen görevler depoda aynı nesne kimliğini korur). Bunun için `onToggle` ve `onOpen` kimliği
 * sabit işlevler olmalıdır (ör. `useTaskToggle()` ve bir `useState` ayarlayıcısı); satır içinde yazılan
 * ok işlevleri memo'yu boşa çıkarır. Faz 1.3, INP (K8).
 */
export const TaskRow = memo(function TaskRow({ task, onToggle, onOpen, showDay, dayLabel, compact }: { task: Task; onToggle: (task: Task) => void; onOpen: (id: string) => void; showDay?: boolean; dayLabel?: string; compact?: boolean }) {
  const done = task.status === "tamamlandi";
  const net = task.result ? calcNet(task.result) : null;
  return (
    <div className={cn("group/row flex items-center gap-3 rounded-lg px-2 transition-colors hover:bg-subtle", compact ? "py-1.5" : "py-2.5")}>
      <CompleteToggle task={task} onToggle={() => onToggle(task)} />
      <button type="button" onClick={() => onOpen(task.id)} className="relative flex min-w-0 flex-1 items-center gap-3 rounded-md py-0.5 text-left">
        <SubjectIcon id={task.subject} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-1.5">
            <span className={cn("line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]", done ? "text-fg-muted line-through decoration-fg-muted/50" : "text-fg")}>{taskName(task)}</span>
            <Tooltip content={SOURCE_TEXT[task.source].long}>
              <span className="mt-[3px] inline-flex shrink-0" tabIndex={-1}>
                <SourceMark source={task.source} />
              </span>
            </Tooltip>
          </span>
          {/* Tek satır: ders · (soru görevinde "40 soru", diğerlerinde tür) · süre. Telefonda da kırılmaz. */}
          <span className="mt-0.5 block truncate text-meta text-fg-muted">
            {SUBJECTS[task.subject].name} · {task.type === "soru" ? taskQty(task) : TASK_TYPES[task.type].short}
            {task.type === "deneme" && task.targetQuestions ? ` · ${task.targetQuestions} soru` : ""} · {formatDuration(task.targetMinutes)}
            {showDay && dayLabel ? ` · ${dayLabel}` : ""}
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-2 sm:flex">
          {net !== null ? <span className="num text-meta font-medium text-fg-secondary">{formatNet(net)} net</span> : null}
          {task.status === "kismen" ? <Badge tone="warning">Kısmen</Badge> : task.status === "atlandi" ? <Badge tone="neutral">Atlandı</Badge> : null}
        </span>
        <ChevronRight className="size-4 shrink-0 text-fg-muted opacity-60 group-hover/row:opacity-100" aria-hidden />
        <span className="sr-only">, ayrıntıları aç</span>
      </button>
    </div>
  );
});
