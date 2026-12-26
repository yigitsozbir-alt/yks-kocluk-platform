"use client";

import { NotebookPen } from "lucide-react";
import { useStore } from "@/state/store";
import { coachingOf } from "@/state/access";
import { COACHES } from "@/data/elif";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { OpenDecision } from "@/components/domain/open-decision";
import { addDays } from "@/lib/dates";
import { formatDayMonth, formatDayMonthShort, formatTime } from "@/lib/format";
import { CURRENT_WEEK, sharedNotes } from "@/state/selectors";

/** Öğrenci yalnızca paylaşılan notları görür. Koçun özel notlarının öğrenciye görünürlüğü Q-09 ile açık karardır. */
export function CoachNotesView() {
  const { state } = useStore();
  const notes = sharedNotes(state, "elif");

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Koç notları" description="Koçunun seninle paylaştığı haftalık değerlendirmeler." back={{ href: "/ogrenci/daha-fazla", label: "Daha fazla", mobileOnly: true }} />
      {notes.length === 0 ? (
        <EmptyState icon={<NotebookPen />} title="Henüz not yok" description="Koçun haftalık bir not paylaştığında burada görünür." />
      ) : (
        <ol className="relative space-y-6 border-l border-line-subtle pl-6">
          {notes.map((n) => {
            const coachName = COACHES[coachingOf(state, n)?.coachId ?? ""]?.name ?? "Koçun";
            const isCurrent = n.weekStart === CURRENT_WEEK || n.weekStart === addDays(CURRENT_WEEK, -7);
            return (
              <li key={n.id} className="relative">
                <span className={`absolute -left-[29px] top-1.5 size-2.5 rounded-full ring-4 ring-canvas ${isCurrent ? "bg-primary" : "bg-line-strong"}`} aria-hidden />
                <article aria-labelledby={`not-${n.id}`}>
                  <h2 id={`not-${n.id}`} className="text-meta font-medium text-fg-muted">
                    {formatDayMonthShort(n.weekStart)} – {formatDayMonth(addDays(n.weekStart, 6))} haftası
                  </h2>
                  <div className="mt-2 rounded-card border border-line-subtle bg-surface p-4 shadow-card">
                    <p className="whitespace-pre-line text-body leading-relaxed text-fg">{n.text}</p>
                    <p className="mt-3 flex items-center gap-2 text-xs text-fg-muted">
                      <Avatar name={coachName} size="xs" tone="coach" />
                      {coachName} · <time dateTime={n.createdAt}>{formatDayMonth(n.createdAt)} {formatTime(n.createdAt)}</time>
                      {n.editedAt ? <span>(düzeltildi: {formatDayMonth(n.editedAt)} {formatTime(n.editedAt)})</span> : null}
                    </p>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-8 text-meta leading-relaxed text-fg-muted">
        Koçunun kendi çalışma notları burada görünmez. <OpenDecision code="Q-09" note="Koçun öğrenciyle paylaşmadığı (kurum içi) notların öğrenciye görünürlüğü ve saklama süresi açık karardır." />
      </p>
    </div>
  );
}
