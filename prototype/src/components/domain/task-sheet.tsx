"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, MessageSquare, PenLine, Pencil, Trash2 } from "lucide-react";
import { Sheet, SheetClose, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/input";
import { RadioCards } from "@/components/ui/radio-cards";
import { Banner } from "@/components/ui/banner";
import { COACHES } from "@/data/elif";
import { SUBJECTS, TASK_TYPES } from "@/data/subjects";
import type { Relationship, Task, TaskStatus } from "@/data/types";
import { calcNet } from "@/data/exam-defs";
import { formatDateLong, formatDayMonth, formatDuration, formatNet, formatWeekday } from "@/lib/format";
import { SubjectChip } from "./subject";
import { STATUS_LABEL, SOURCE_TEXT, taskName } from "./task-row";
import { useStore } from "@/state/store";
import { activeCoaching, coachingOf, taskLocked } from "@/state/access";
import { STUDENT_WEEK_TEXT, studentCanEdit } from "@/state/task-guard";
import { useToast } from "@/components/ui/toast";

const toInt = (s: string) => {
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const STATUS_TONE = { bekliyor: "neutral", tamamlandi: "success", kismen: "warning", atlandi: "neutral" } as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="min-w-0 text-fg [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

function TaskFacts({ task, assigner }: { task: Task; assigner: string }) {
  return (
    <dl className="divide-y divide-line-subtle border-y border-line-subtle">
      {task.title ? <Row label="Görev adı">{task.title}</Row> : null}
      <Row label="Ders">
        <SubjectChip id={task.subject} />
      </Row>
      <Row label="Konu">{task.topic}</Row>
      <Row label="Tür">{TASK_TYPES[task.type].label}</Row>
      <Row label="Gün">
        {formatWeekday(task.date)}, {formatDayMonth(task.date)}
      </Row>
      <Row label="Tahmini süre">
        <span className="num">{formatDuration(task.targetMinutes)}</span>
      </Row>
      {task.targetQuestions ? (
        <Row label="Soru sayısı">
          <span className="num">{task.targetQuestions}</span>
        </Row>
      ) : null}
      <Row label="Atayan">{assigner}</Row>
      <Row label="Açıklama">{task.description ? <span className="whitespace-pre-line">{task.description}</span> : <span className="text-fg-muted">Açıklama yok</span>}</Row>
    </dl>
  );
}

/** Koçluğu biten koçun görevi (bkz. access.ts, taskLocked): bilgileri ve öğrencinin girdiği kayıt, yalnızca okunur. */
function LockedTaskSheet({ task, coaching, open, onOpenChange }: { task: Task; coaching: Relationship | undefined; open: boolean; onOpenChange: (v: boolean) => void }) {
  const coachName = COACHES[coaching?.coachId ?? ""]?.name ?? "Önceki koçun";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title={taskName(task)}
        description={`${SUBJECTS[task.subject].name} · ${TASK_TYPES[task.type].label}`}
        footer={
          <SheetClose asChild>
            <Button variant="secondary" className="max-sm:h-control-lg max-sm:min-h-control-lg">
              Kapat
            </Button>
          </SheetClose>
        }
      >
        {/* Gövdede düğme yok; kısa ekranda içerik kayar. Klavyeyle kaydırılabilsin diye bölge odak alır (koçun görev ayrıntısındaki gibi). */}
        <div role="region" aria-label="Görev ayrıntıları" tabIndex={0} className="flex flex-col gap-6 rounded-sm">
          <Banner tone="neutral" title="Bu görev kilitli">
            {coaching?.endedAt ? `${coachName} ile koçluğun ${formatDateLong(coaching.endedAt)} tarihinde sona erdi.` : "Bu koçluk sona erdi."} Görev ve girdiğin kayıt geçmiş olarak saklanır; değiştirilemez.
          </Banner>
          <section aria-labelledby="girdigin-kayit">
            <h3 id="girdigin-kayit" className="mb-1 text-sm font-semibold text-fg">
              Girdiğin kayıt
            </h3>
            <dl className="divide-y divide-line-subtle border-y border-line-subtle">
              <Row label="Durum">
                <Badge tone={STATUS_TONE[task.status]}>{STATUS_LABEL[task.status]}</Badge>
              </Row>
              {task.result ? (
                <Row label="Sonuç">
                  <span className="num">
                    {task.result.d} doğru, {task.result.y} yanlış, {task.result.b} boş; net{"\u00a0"}
                    {formatNet(calcNet(task.result))}
                  </span>
                </Row>
              ) : null}
              {task.actualMinutes ? (
                <Row label="Çalışma süresi">
                  <span className="num">{formatDuration(task.actualMinutes)}</span>
                </Row>
              ) : null}
              {task.note ? (
                <Row label="Notun">
                  <span className="whitespace-pre-line">{task.note}</span>
                </Row>
              ) : null}
            </dl>
          </section>
          <section aria-labelledby="gorev-bilgileri">
            <h3 id="gorev-bilgileri" className="mb-1 text-sm font-semibold text-fg">
              Görev bilgileri
            </h3>
            <TaskFacts task={task} assigner={coachName} />
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Görev ayrıntısı. İki bölüm: "Görev bilgileri" (koçun atadığı görevde ve başka haftadaki kendi görevinde kilitli) ve "Senin alanların"
 * (durum, D/Y/B, gerçek süre, kendi notun — her zaman düzenlenebilir). Koçluğu biten koçun görevi bunun yerine salt okunur
 * açılır. Kilidi durum deposu da uygular (task-guard, access); prototipte gerçek yetkilendirme yoktur.
 */
export function TaskSheet({ task, open, onOpenChange, onEdit }: { task: Task | null; open: boolean; onOpenChange: (v: boolean) => void; onEdit?: (t: Task) => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [status, setStatus] = useState<TaskStatus>("bekliyor");
  const [d, setD] = useState("");
  const [y, setY] = useState("");
  const [b, setB] = useState("");
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!task || !open) return;
    setStatus(task.status);
    setD(task.result ? String(task.result.d) : "");
    setY(task.result ? String(task.result.y) : "");
    setB(task.result ? String(task.result.b) : "");
    setMinutes(task.actualMinutes ? String(task.actualMinutes) : "");
    setNote(task.note ?? "");
    setError(null);
  }, [task, open]);

  if (!task) return null;
  const coach = task.source === "coach";
  const coaching = coach ? coachingOf(state, task) : undefined;
  if (taskLocked(state, task)) return <LockedTaskSheet task={task} coaching={coaching} open={open} onOpenChange={onOpenChange} />;
  const editable = studentCanEdit(task);
  const isQuestion = !!task.targetQuestions && task.type !== "deneme";
  const showResults = isQuestion && (status === "tamamlandi" || status === "kismen");
  const net = calcNet({ d: toInt(d), y: toInt(y), b: toInt(b) });
  const total = toInt(d) + toInt(y) + toInt(b);

  const save = () => {
    if (showResults && total === 0) {
      setError("Doğru, yanlış veya boş sayılarından en az birini gir ya da durumu “Bekliyor” olarak bırak.");
      return;
    }
    if (showResults && task.targetQuestions && total > task.targetQuestions * 2) {
      setError(`Toplam ${total} soru, hedefin (${task.targetQuestions}) çok üstünde. Sayıları kontrol eder misin?`);
      return;
    }
    const prev = task;
    dispatch({
      type: "task/patch",
      id: task.id,
      patch: {
        status,
        result: showResults ? { d: toInt(d), y: toInt(y), b: toInt(b) } : undefined,
        actualMinutes: status === "tamamlandi" || status === "kismen" ? toInt(minutes) || task.targetMinutes : undefined,
        note: note.trim() || undefined,
      },
    });
    onOpenChange(false);
    toast({ title: "Görev güncellendi", description: `${taskName(task)} · ${STATUS_LABEL[status].toLocaleLowerCase("tr-TR")}`, action: { label: "Geri al", onClick: () => dispatch({ type: "task/upsert", task: prev }) } });
  };

  const remove = () => {
    const prev = task;
    dispatch({ type: "task/delete", id: task.id });
    onOpenChange(false);
    toast({ title: "Görev silindi", description: taskName(task), tone: "info", action: { label: "Geri al", onClick: () => dispatch({ type: "task/upsert", task: prev }) } });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        deferBody
        open={open}
        title={taskName(task)}
        description={`${SUBJECTS[task.subject].name} · ${TASK_TYPES[task.type].label}`}
        footer={
          <>
            {editable ? (
              <Button variant="ghost" onClick={remove} className="text-danger! hover:text-danger! sm:mr-auto">
                <Trash2 aria-hidden /> Görevi sil
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Vazgeç
            </Button>
            <Button onClick={save}>Kaydet</Button>
          </>
        }
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={coach ? "coach" : "outline"} icon={coach ? <Lock /> : <PenLine />}>
              {SOURCE_TEXT[task.source].short}
            </Badge>
            <Badge tone={STATUS_TONE[task.status]}>{STATUS_LABEL[task.status]}</Badge>
          </div>

          {/* 1. Görev bilgileri */}
          <section aria-labelledby="gorev-bilgileri">
            <div className="mb-1 flex items-center justify-between gap-3">
              <h3 id="gorev-bilgileri" className="text-sm font-semibold text-fg">
                Görev bilgileri
              </h3>
              {!editable ? (
                <span className="inline-flex items-center gap-1 text-xs text-fg-muted">
                  <Lock className="size-3.5" aria-hidden /> Kilitli
                </span>
              ) : onEdit ? (
                <Button size="sm" variant="ghost" onClick={() => onEdit(task)}>
                  <Pencil aria-hidden /> Düzenle
                </Button>
              ) : null}
            </div>
            <TaskFacts task={task} assigner={coach ? `Koçun ${COACHES[coaching?.coachId ?? ""]?.name ?? ""}`.trim() : "Sen"} />
            {coach ? (
              <p className="mt-2.5 text-meta leading-relaxed text-fg-secondary">
                Bu bilgileri koçun belirledi; buradan değiştiremezsin. Görev sana uymuyorsa{" "}
                <Link href="/ogrenci/mesajlar" className="inline-flex items-center gap-1 font-medium text-link underline-offset-2 hover:underline">
                  <MessageSquare className="size-3.5" aria-hidden />
                  koçuna yaz
                </Link>
                .
              </p>
            ) : !editable ? (
              <p className="mt-2.5 text-meta leading-relaxed text-fg-secondary">{STUDENT_WEEK_TEXT}</p>
            ) : null}
          </section>

          {/* 2. Öğrencinin alanları */}
          <section aria-labelledby="senin-alanlarin" className="flex flex-col gap-5">
            <div>
              <h3 id="senin-alanlarin" className="text-sm font-semibold text-fg">
                Senin alanların
              </h3>
              <p className="mt-0.5 text-meta text-fg-muted">Durumu, sonucu ve kendi notunu her zaman değiştirebilirsin.</p>
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium text-fg">Durum</legend>
              <RadioCards<TaskStatus>
                label="Görev durumu"
                value={status}
                onValueChange={setStatus}
                columns="grid-cols-2"
                options={[
                  { value: "bekliyor", label: "Bekliyor" },
                  { value: "tamamlandi", label: "Tamamlandı" },
                  { value: "kismen", label: "Kısmen" },
                  { value: "atlandi", label: "Atlandı" },
                ]}
              />
            </fieldset>

            {task.type === "deneme" ? (
              <p className="rounded-lg bg-subtle px-3 py-2.5 text-meta text-fg-secondary">
                Deneme sonuçlarını{" "}
                <Link href="/ogrenci/denemeler" className="font-medium text-link underline-offset-2 hover:underline">
                  Denemeler
                </Link>{" "}
                sayfasından girersin; net grafiğin oradan beslenir.
              </p>
            ) : null}

            {showResults ? (
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1 text-sm font-medium text-fg">Sonuç</legend>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["Doğru", d, setD],
                    ["Yanlış", y, setY],
                    ["Boş", b, setB],
                  ].map(([label, val, set]) => (
                    <Field key={label as string} label={label as string}>
                      {(a) => <Input {...a} inputMode="numeric" pattern="[0-9]*" value={val as string} onChange={(e) => (set as (v: string) => void)(e.target.value.replace(/\D/g, "").slice(0, 3))} className="num text-center" />}
                    </Field>
                  ))}
                </div>
                <div className="flex items-center justify-between rounded-lg bg-subtle px-3 py-2.5 text-sm" aria-live="polite">
                  <span className="text-fg-secondary">
                    Net <span className="text-fg-muted">(doğru − yanlış ÷ 4, prototip varsayımı)</span>
                  </span>
                  <span className="num font-semibold text-fg">{formatNet(net)}</span>
                </div>
                {task.targetQuestions && total > 0 && total !== task.targetQuestions ? (
                  <p className="text-meta text-fg-muted">
                    Toplam {total} soru girdin; hedef {task.targetQuestions}.
                  </p>
                ) : null}
              </fieldset>
            ) : null}

            {status === "tamamlandi" || status === "kismen" ? (
              <Field label="Çalışma süren (dakika)" hint={`Boş bırakırsan tahmini süre (${task.targetMinutes} dk) kullanılır.`}>
                {(a) => <Input {...a} inputMode="numeric" value={minutes} placeholder={String(task.targetMinutes)} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))} className="num" />}
              </Field>
            ) : null}

            <Field label="Kendi notun" optional hint={`${note.length}/280 karakter.${activeCoaching(state, task.studentId) ? " Koçun, ilerleme paylaşımın açıkken görebilir." : ""}`}>
              {(a) => <Textarea {...a} value={note} maxLength={280} onChange={(e) => setNote(e.target.value)} placeholder="Örn. son 5 soruya vakit kalmadı" />}
            </Field>
          </section>

          {error ? (
            <Banner tone="danger" role="alert" title="Kaydedilemedi">
              {error}
            </Banner>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
