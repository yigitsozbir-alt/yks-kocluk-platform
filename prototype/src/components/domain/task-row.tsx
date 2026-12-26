"use client";
import { memo, startTransition, useOptimistic } from "react";
import { Check, ChevronRight, Lock, Minus, PenLine, Slash } from "lucide-react";
import { SUBJECTS, TASK_TYPES } from "@/data/subjects";
import { STATUS_LABEL, taskMeta, taskName, taskQty, taskRecord } from "@/data/task-labels";
import type { Task } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import { calcNet } from "@/data/exam-defs";
import { formatNet } from "@/lib/format";
import { SubjectIcon } from "./subject";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";

export { STATUS_LABEL, taskMeta, taskName, taskQty, taskRecord };

export const SOURCE_TEXT = {
  coach: { short: "Koçun atadı", long: "Koçunun atadığı görev — adı, dersi, konusu, süresi ve açıklaması kilitli; durum, sonuç ve kendi notunu girebilirsin." },
  self: { short: "Kendi görevin", long: "Kendi eklediğin görev — içinde bulunduğun haftadaysa düzenleyebilir ya da silebilirsin." },
} as const;

/** Koçluğu biten koçun görevi: içeriği gibi durumu da kilitlidir (bkz. access.ts, taskLocked). */
const ENDED_TEXT = { short: "Biten koçluktan", long: "Sona eren koçluktan kalan görev: okuyabilirsin ama işaretleyemez ve değiştiremezsin." } as const;

/** Görevin kaynağı: kilit = koç atadı, kalem = kendi görevin. Simge görseldir; ad ekran okuyucuya metin olarak verilir. */
export function SourceMark({ source, ended, className }: { source: Task["source"]; ended?: boolean; className?: string }) {
  const Icon = source === "coach" ? Lock : PenLine;
  return (
    <span className={cn("inline-flex shrink-0 text-fg-muted", className)}>
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">, {ended ? ENDED_TEXT.short : SOURCE_TEXT[source].short}</span>
    </span>
  );
}

/** Tek dokunuşla tamamlama düğmesi — 44×44 px dokunma hedefi; durum metinle de verilir. */
/**
 * Tamamlama düğmesi. Faz 1.3 (INP): düğme **iyimser** durum gösterir. Basınca işaret hemen değişir
 * (`useOptimistic`, acil güncelleme: yalnızca bu düğme yeniden oluşturulur); depo güncellemesi ve ona bağlı
 * bütün sayfa (sayaçlar, halka, grafikler, bildirim) aynı React geçişinde (`startTransition`) arka planda,
 * kesilebilir biçimde oluşturulur. Geçiş bitince düğme yine deponun gerçek değerini gösterir.
 * Geçiş sürerken ikinci basış aynı hedef durumu yeniden ister (hedef, iyimser değerden değil `task`'tan
 * hesaplanır); böylece düğme ile depo birbirinden ayrışamaz.
 * `disabled`: görev kilitli (koçluğu biten koçun görevi). Durum okunur, değişmez; bekleyen görevin dairesinde kilit durur.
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
      aria-label={
        disabled
          ? `${taskName(task)}: ${STATUS_LABEL[task.status].toLocaleLowerCase("tr-TR")}, kilitli`
          : done
            ? `${taskName(task)}: tamamlandı. Tamamlanmadı olarak işaretle`
            : `${taskName(task)}: tamamlandı olarak işaretle`
      }
      className="group -m-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed"
    >
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full border-2 transition-colors duration-150",
          size === "sm" ? "size-[22px] [&_svg]:size-3.5" : "size-[26px]",
          done && "border-success-solid bg-success-solid text-on-solid",
          partial && "border-warning-solid bg-warning-bg text-warning",
          skipped && "border-line-strong bg-subtle text-fg-muted",
          !done && !partial && !skipped && (disabled ? "border-line-strong bg-subtle text-fg-muted" : "border-line-strong group-hover:border-success-solid group-hover:bg-success-bg"),
        )}
      >
        {done ? <Check className="anim-check size-4" strokeWidth={3} aria-hidden /> : partial ? <Minus className="size-4" strokeWidth={3} aria-hidden /> : skipped ? <Slash className="size-3.5" strokeWidth={2.5} aria-hidden /> : disabled ? <Lock className="size-3.5" aria-hidden /> : null}
      </span>
    </button>
  );
}

/**
 * Görev satırı. `memo` ile sarılıdır: bir görev işaretlenince yalnızca o satır yeniden oluşturulur
 * (değişmeyen görevler depoda aynı nesne kimliğini korur). Bunun için `onToggle` ve `onOpen` kimliği
 * sabit işlevler olmalıdır (ör. `useTaskToggle()` ve bir `useState` ayarlayıcısı); satır içinde yazılan
 * ok işlevleri memo'yu boşa çıkarır. Faz 1.3, INP (K8).
 * `locked`: koçluğu biten koçun görevi; satır ayrıntıyı açar ama görev işaretlenmez.
 */
export const TaskRow = memo(function TaskRow({ task, locked = false, onToggle, onOpen, showDay, dayLabel, compact }: { task: Task; locked?: boolean; onToggle: (task: Task) => void; onOpen: (id: string) => void; showDay?: boolean; dayLabel?: string; compact?: boolean }) {
  const done = task.status === "tamamlandi";
  const net = task.result ? calcNet(task.result) : null;
  return (
    <div className={cn("group/row flex items-center gap-3 rounded-lg px-2 transition-colors hover:bg-subtle", compact ? "py-1.5" : "py-2.5")}>
      <CompleteToggle task={task} disabled={locked} onToggle={() => onToggle(task)} />
      <button type="button" onClick={() => onOpen(task.id)} className="relative flex min-w-0 flex-1 items-center gap-3 rounded-md py-0.5 text-left">
        <SubjectIcon id={task.subject} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-1.5">
            <span className={cn("line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]", done ? "text-fg-muted line-through decoration-fg-muted/50" : "text-fg")}>{taskName(task)}</span>
            <Tooltip content={locked ? ENDED_TEXT.long : SOURCE_TEXT[task.source].long}>
              <span className="mt-[3px] inline-flex shrink-0" tabIndex={-1}>
                <SourceMark source={task.source} ended={locked} />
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
