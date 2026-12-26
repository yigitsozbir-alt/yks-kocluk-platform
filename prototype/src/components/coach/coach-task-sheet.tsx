"use client";
import { useCallback, useState, type ReactNode } from "react";
import { Lock, Pencil, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import { Sheet, SheetClose, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { TASK_TYPES } from "@/data/subjects";
import type { Task } from "@/data/types";
import { calcNet } from "@/data/exam-defs";
import { formatDayMonth, formatDuration, formatNet, formatWeekday } from "@/lib/format";
import { useStore } from "@/state/store";
import { SubjectChip } from "@/components/domain/subject";
import { STATUS_LABEL, taskName } from "@/components/domain/task-row";
import { LOCK_TEXT, coachCanEdit, coachCanPlan, coachRemoveKind, lockedForCoach } from "@/state/task-guard";

const STATUS_TONE = { bekliyor: "neutral", tamamlandi: "success", kismen: "warning", atlandi: "neutral" } as const;
const BTN_PHONE = "max-sm:h-control-lg max-sm:min-h-control-lg";

/**
 * Koçun "sil" işlemi, her yerde aynı onay penceresiyle (görev ayrıntısı, gün kartındaki ve tablodaki taslak çöp kutusu).
 * Öğrencinin kaydı olmayan görev silinir. Kaydı olan görev (kısmen, atlandı ya da notlu) silinmez, plandan kaldırılır:
 * öğrencinin girdiği kayıt korunur ve görev "Plandan kaldırılanlar" listesinden geri alınabilir. Kural: task-guard.
 */
export function useCoachTaskRemoval(studentName: string, progress: boolean): { ask: (t: Task, onDone?: () => void) => void; dialog: ReactNode } {
  const { dispatch } = useStore();
  const toast = useToast();
  const [pending, setPending] = useState<{ task: Task; onDone?: () => void } | null>(null);
  const ask = useCallback((task: Task, onDone?: () => void) => setPending({ task, onDone }), []);
  const task = pending?.task ?? null;
  const name = task ? taskName(task) || "Konu yazılmamış" : "";
  const kind = task ? coachRemoveKind(task) : "sil";
  const draft = !!task?.draft;
  const title = kind === "kaldir" ? "Görevi plandan kaldır" : draft ? "Taslağı sil" : "Görevi sil";
  const action = kind === "kaldir" ? "Plandan kaldır" : draft ? "Taslağı sil" : "Görevi sil";
  const description =
    kind === "kaldir"
      ? `“${name}” ${studentName} planından kaldırılır. Öğrencinin girdiği kayıt silinmez: görev haftanın altındaki “Plandan kaldırılanlar” listesinde kalır, istersen plana geri alırsın.`
      : draft
        ? `“${name}” taslağı silinir. Öğrenci bu taslağı görmedi.`
        : `“${name}” ${studentName} planından silinir; öğrenci artık görmez.${progress ? " Öğrenci bu görevde henüz bir şey girmedi." : ""}`;

  const confirm = () => {
    if (!pending) return;
    const prev = pending.task;
    if (kind === "kaldir") {
      dispatch({ type: "task/coachRemove", id: prev.id, at: new Date().toISOString() });
      toast({
        title: "Görev plandan kaldırıldı",
        description: "Öğrencinin kaydı korunuyor.",
        tone: "info",
        action: { label: "Geri al", onClick: () => dispatch({ type: "task/coachRestore", id: prev.id }) },
      });
    } else {
      dispatch({ type: "task/coachDelete", id: prev.id });
      toast({
        title: draft ? "Taslak silindi" : "Görev silindi",
        description: draft ? name : `“${name}” ${studentName} planından silindi.`,
        tone: "info",
        action: { label: "Geri al", onClick: () => dispatch({ type: "task/upsert", task: prev }) },
      });
    }
    setPending(null);
    pending.onDone?.();
  };

  const dialog = (
    <Dialog open={!!pending} onOpenChange={(v) => !v && setPending(null)}>
      <DialogContent
        size="sm"
        modalStrict
        title={title}
        description={description}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary" className={BTN_PHONE}>
                Vazgeç
              </Button>
            </DialogClose>
            <Button variant="danger" onClick={confirm} className={BTN_PHONE}>
              {action}
            </Button>
          </>
        }
      />
    </Dialog>
  );
  return { ask, dialog };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="min-w-0 text-fg [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/**
 * Koçun Plan ekranındaki görev ayrıntısı. Görev bilgileri, durum ve (ilerleme paylaşımı açıksa) öğrencinin girdiği sonuç.
 * Düzenlenebilir görevde (koçun eklediği, tamamlanmamış) "Görevi düzenle" ve onaylı sil ya da plandan kaldır;
 * plandan kaldırılmış görevde "Plana geri al"; ötekilerde ve geçmiş haftada nedenini söyleyen salt okunur görünüm.
 * İlerleme paylaşımı kapalıysa durum yazılmaz ve öğrencinin kayıt girdiği görev bütünüyle salt okunur olur.
 * Koç tamamlanma durumunu ve öğrencinin girdiği hiçbir alanı değiştiremez.
 */
export function CoachTaskSheet({
  task,
  open,
  onOpenChange,
  onEdit,
  studentName,
  progress,
}: {
  task: Task | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onEdit: (t: Task) => void;
  studentName: string;
  /** Öğrencinin "Görev ilerlemesi" paylaşımı açık mı: durum, sonuç, çalışma süresi ve not yalnızca o zaman görünür. */
  progress: boolean;
}) {
  const { dispatch } = useStore();
  const toast = useToast();
  const removal = useCoachTaskRemoval(studentName, progress);
  if (!task) return removal.dialog;
  const hidden = lockedForCoach(task, progress);
  const editable = coachCanEdit(task) && !hidden;
  const removed = !!task.removedAt;
  const past = !coachCanPlan(task.date);
  const draft = !!task.draft;
  const name = taskName(task) || "Konu yazılmamış";
  const editLabel = draft ? (task.review?.length ? "Taslağı düzelt" : "Taslağı düzenle") : "Görevi düzenle";
  const kind = coachRemoveKind(task);
  const deleteLabel = kind === "kaldir" ? "Plandan kaldır" : draft ? "Taslağı sil" : "Görevi sil";
  const result = progress && task.result ? task.result : null;
  const marked = task.status !== "bekliyor";

  const restore = () => {
    dispatch({ type: "task/coachRestore", id: task.id });
    toast({ title: "Görev plana geri alındı", description: name, tone: "success" });
  };

  const explain = past
    ? removed
      ? "Görev plandan kaldırıldı ve haftası geçti; plana geri alınamaz. Öğrencinin girdiği kayıt korunuyor."
      : draft
        ? "Taslak atanmadan haftası geçti. Öğrenci bu taslağı görmedi; taslak değiştirilemez ve atanamaz."
        : LOCK_TEXT.pastWeek
    : task.source === "self"
      ? `Bu görevi ${studentName} kendisi ekledi. Yalnızca görüntüleyebilirsin; düzenlemek ya da silmek öğrencinin elinde.`
      : removed
        ? "Görev plandan kaldırıldı. Öğrencinin girdiği kayıt korunuyor; görev planda ve haftalık sayılarda yer almıyor."
        : hidden
          ? LOCK_TEXT.hidden
        : task.status === "tamamlandi"
          ? "Öğrenci bu görevi tamamladı. Geçmiş korunur: görev düzenlenemez ve silinemez."
          : marked
            ? `Öğrenci bu görevi “${STATUS_LABEL[task.status]}” olarak işaretledi. Düzenleyebilirsin; gün, ders ve tür değişmez, öğrencinin kaydı korunur.`
            : draft
              ? "Taslak yalnızca sende görünür; öğrenci, sen atayınca görür."
              : kind === "kaldir"
                ? "Öğrencinin bu görevde bir kaydı var. Düzenlersen kayıt korunur; plandan kaldırırsan da silinmez."
                : `${progress ? "Öğrenci henüz işaretlemedi. " : ""}Değişikliği öğrenci planında hemen görür.`;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          title={name}
          description={`${formatWeekday(task.date)}, ${formatDayMonth(task.date)}`}
          footer={
            editable ? (
              <>
                <Button variant="ghost" onClick={() => removal.ask(task, () => onOpenChange(false))} className={`text-danger! hover:text-danger! sm:mr-auto ${BTN_PHONE}`}>
                  <Trash2 aria-hidden /> {deleteLabel}
                </Button>
                <Button onClick={() => onEdit(task)} className={BTN_PHONE}>
                  <Pencil aria-hidden /> {editLabel}
                </Button>
              </>
            ) : removed && task.source === "coach" && !past ? (
              <>
                <SheetClose asChild>
                  <Button variant="secondary" className={`sm:mr-auto ${BTN_PHONE}`}>
                    Kapat
                  </Button>
                </SheetClose>
                <Button onClick={restore} className={BTN_PHONE}>
                  <RotateCcw aria-hidden /> Plana geri al
                </Button>
              </>
            ) : (
              <SheetClose asChild>
                <Button variant="secondary" className={BTN_PHONE}>
                  Kapat
                </Button>
              </SheetClose>
            )
          }
        >
          {/* Gövdede düğme yok; kısa ekranda içerik kayar. Klavyeyle kaydırılabilsin diye bölge odak alır (mesaj geçmişindeki gibi). */}
          <div role="region" aria-label="Görev ayrıntıları" tabIndex={0} className="flex flex-col gap-5 rounded-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              {task.review?.length ? (
                <Badge tone="warning">Seçim gerekiyor</Badge>
              ) : draft ? (
                <Badge tone="info">Taslak</Badge>
              ) : progress ? (
                <Badge tone={STATUS_TONE[task.status]}>{STATUS_LABEL[task.status]}</Badge>
              ) : (
                <Badge tone="neutral">Durum paylaşılmıyor</Badge>
              )}
              {removed ? <Badge tone="outline">Plandan kaldırıldı</Badge> : null}
              {task.source === "self" ? <Badge tone="outline">Öğrencinin</Badge> : null}
            </div>

            {task.review?.length ? (
              <ul className="space-y-1">
                {task.review.map((r) => (
                  <li key={r} className="flex items-start gap-1.5 text-sm text-fg-secondary">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <dl className="divide-y divide-line-subtle border-y border-line-subtle">
              {task.title ? <Row label="Görev adı">{task.title}</Row> : null}
              <Row label="Ders">
                <SubjectChip id={task.subject} />
              </Row>
              <Row label="Konu">{task.topic || <span className="text-fg-muted">Konu yazılmamış</span>}</Row>
              <Row label="Tür">{TASK_TYPES[task.type].label}</Row>
              <Row label="Tahmini süre">
                <span className="num">{formatDuration(task.targetMinutes)}</span>
              </Row>
              {task.targetQuestions ? (
                <Row label="Soru sayısı">
                  <span className="num">{task.targetQuestions}</span>
                </Row>
              ) : null}
              <Row label="Ekleyen">{task.source === "coach" ? "Sen" : studentName}</Row>
              <Row label="Açıklama">{task.description ? <span className="whitespace-pre-line">{task.description}</span> : <span className="text-fg-muted">Açıklama yok</span>}</Row>
            </dl>

            {progress && (result || task.actualMinutes || task.note) ? (
              <section aria-labelledby="ogrencinin-girdigi">
                <h3 id="ogrencinin-girdigi" className="mb-1 text-sm font-semibold text-fg">
                  Öğrencinin girdiği
                </h3>
                <dl className="divide-y divide-line-subtle border-y border-line-subtle">
                  {result ? (
                    <Row label="Sonuç">
                      <span className="num">
                        {result.d} doğru, {result.y} yanlış, {result.b} boş; net {formatNet(calcNet(result))}
                      </span>
                    </Row>
                  ) : null}
                  {task.actualMinutes ? (
                    <Row label="Çalışma süresi">
                      <span className="num">{formatDuration(task.actualMinutes)}</span>
                    </Row>
                  ) : null}
                  {task.note ? (
                    <Row label="Notu">
                      <span className="whitespace-pre-line">{task.note}</span>
                    </Row>
                  ) : null}
                </dl>
              </section>
            ) : null}

            <p className="flex items-start gap-1.5 text-meta leading-relaxed text-fg-secondary">
              {editable ? null : <Lock className="mt-0.5 size-3.5 shrink-0 text-fg-muted" aria-hidden />}
              <span>{explain} Durumu yalnızca öğrenci işaretler.</span>
            </p>
          </div>
        </SheetContent>
      </Sheet>
      {removal.dialog}
    </>
  );
}
