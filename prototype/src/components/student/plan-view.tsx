"use client";

import { memo, useMemo, useRef, useState } from "react";
import { CalendarX2, Check, ChevronLeft, ChevronRight, Filter, Lock, PenLine, Plus } from "lucide-react";
import { useStore } from "@/state/store";
import { activeCoaching, taskLocked } from "@/state/access";
import { CURRENT_WEEK, countedTasks, doneCount, plannedMinutes, removedTasks, studyMinutes, tasksInWeek, weekProgress } from "@/state/selectors";
import { DEMO_TODAY, addDays, weekDays } from "@/lib/dates";
import { formatDayMonth, formatDuration, formatPercent, formatWeekday, formatWeekdayShort, dateFromISODay } from "@/lib/format";
import { cn } from "@/lib/cn";
import { SUBJECTS, SUBJECT_ORDER, TASK_TYPES } from "@/data/subjects";
import type { SubjectId, Task } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import { TaskRow, CompleteToggle, SourceMark, STATUS_LABEL, taskName, taskQty } from "@/components/domain/task-row";
import { TaskSheet } from "@/components/domain/task-sheet";
import { TaskFormHost, type TaskFormHandle } from "@/components/domain/task-form";
import { SUBJECT_ICON, SubjectChip, subjectStyle } from "@/components/domain/subject";
import { LockedTasksNote } from "./ended-coaching";
import { useTaskToggle } from "./today-view";
import { ALT_EYLEM } from "@/components/ui/toast";

type View = "week" | "day" | "list";

function weekLabel(start: string) {
  const end = addDays(start, 6);
  const y = dateFromISODay(end).getUTCFullYear();
  return `${formatDayMonth(start)} – ${formatDayMonth(end)} ${y}`;
}

/**
 * Pano kartı. Başlık kartın tüm genişliğini kullanır (en çok 3 satır); ders üst satırda, tür ve
 * miktar alt satırda. Tamamlama düğmesi sağ altta ayrı bir düğmedir; kartın geri kalanı ayrıntıyı açar.
 * `locked`: koçluğu biten koçun görevi; ayrıntısı açılır, işaretlenmez.
 */
// memo: yalnızca değişen görevin kartı yeniden oluşturulur; işleyiciler kimliği sabit işlevlerdir (Faz 1.3, INP).
const PlanCard = memo(function PlanCard({ task, locked, onOpen, onToggle }: { task: Task; locked: boolean; onOpen: (id: string) => void; onToggle: (task: Task) => void }) {
  const done = task.status === "tamamlandi";
  const Icon = SUBJECT_ICON[task.subject];
  return (
    <div
      style={subjectStyle(task.subject)}
      className={cn("group relative rounded-lg border transition-colors", done ? "border-transparent bg-subtle" : "border-line-subtle bg-surface shadow-xs hover:border-line")}
    >
      <span className={cn("absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-[var(--sc)]", done && "opacity-40")} aria-hidden />
      <button type="button" onClick={() => onOpen(task.id)} className="block w-full rounded-lg py-2 pl-3 pr-2 text-left">
        <span className="flex items-center gap-1 text-caption font-medium text-[var(--sc)]">
          <Icon className="size-3 shrink-0" strokeWidth={2.25} aria-hidden />
          <span className="min-w-0 truncate">{SUBJECTS[task.subject].name}</span>
          <SourceMark source={task.source} ended={locked} className="ml-auto" />
        </span>
        <span className={cn("mt-1 line-clamp-3 text-meta font-medium leading-snug [overflow-wrap:break-word]", done ? "text-fg-muted line-through decoration-fg-muted/60" : "text-fg")}>{taskName(task)}</span>
        {/* Soru görevinde "40 soru" türü zaten söyler; diğerlerinde tür + süre. Parçalar arasında kırılır, parça içinde kırılmaz. */}
        <span className="mt-1.5 flex min-h-5 flex-wrap items-center gap-x-1 pr-7 text-caption text-fg-muted [&>span]:whitespace-nowrap">
          {task.type === "soru" ? (
            <span className="num">{taskQty(task)}</span>
          ) : (
            <>
              <span>{TASK_TYPES[task.type].short}</span>
              <span className="num">· {taskQty(task)}</span>
            </>
          )}
          {task.status === "kismen" ? <span className="font-medium text-warning">· Kısmen</span> : task.status === "atlandi" ? <span className="font-medium">· Atlandı</span> : null}
        </span>
        <span className="sr-only">{done ? ", tamamlandı" : ""}, ayrıntıları aç</span>
      </button>
      <div className="absolute bottom-1 right-1">
        <CompleteToggle task={task} disabled={locked} onToggle={() => onToggle(task)} size="sm" />
      </div>
    </div>
  );
});

/** Günün görevleri: sayılara girenler ve bunların dışında kalan kilitli görevlerin sayısı (bkz. countedTasks). */
interface DayTasks {
  all: Task[];
  waiting: number;
}

/** Günün sayılarının okunuşu: "3 görev, 2 tamamlandı, 1 kilitli". */
function daySummary({ all, waiting }: DayTasks): string {
  if (!all.length && waiting) return `${waiting} kilitli görev`;
  return `${all.length} görev, ${doneCount(all)} tamamlandı${waiting ? `, ${waiting} kilitli` : ""}`;
}

/** Gün başlığı: ad, tarih, bugün işareti, tamamlanan/toplam, planlanan süre ve mini ilerleme. */
function DayHead({ day, all, waiting, compact }: DayTasks & { day: string; compact?: boolean }) {
  const today = day === DEMO_TODAY;
  const done = doneCount(all);
  const ratio = all.length ? done / all.length : 0;
  return (
    <div className={cn(compact ? "px-1.5 pb-1 pt-1" : "flex flex-wrap items-center gap-x-3 gap-y-1")}>
      <div className="flex items-center gap-1.5">
        <h2 className={cn("font-semibold text-fg", compact ? "text-meta" : "text-sm")}>
          {compact ? (
            <>
              <span aria-hidden>
                {formatWeekdayShort(day)} <span className="num font-normal text-fg-muted">{dateFromISODay(day).getUTCDate()}</span>
              </span>
              <span className="sr-only">
                {formatWeekday(day)}, {formatDayMonth(day)}
              </span>
            </>
          ) : (
            <>
              {formatWeekday(day)}, {formatDayMonth(day)}
            </>
          )}
        </h2>
        {today ? (
          <Badge tone="primary" size="sm">
            Bugün
          </Badge>
        ) : null}
        {compact ? (
          <span className="num ml-auto text-caption text-fg-muted">
            <span aria-hidden>{all.length || !waiting ? `${done}/${all.length}` : <Lock className="size-3" />}</span>
            <span className="sr-only">{daySummary({ all, waiting })}</span>
          </span>
        ) : null}
      </div>
      {all.length ? (
        <div className={cn("flex items-center gap-2", compact ? "mt-1.5" : "ml-auto")}>
          <span className={cn("h-1 overflow-hidden rounded-full bg-line-subtle", compact ? "flex-1" : "w-16")} aria-hidden>
            <span className="block h-full rounded-full bg-success-solid" style={{ width: `${ratio * 100}%` }} />
          </span>
          <span className="num text-caption text-fg-muted sm:text-xs">
            {compact ? null : (
              <>
                {done}/{all.length} görev{waiting ? `, ${waiting} kilitli` : ""} ·{" "}
              </>
            )}
            {formatDuration(plannedMinutes(all))}
          </span>
        </div>
      ) : waiting && !compact ? (
        <span className="num ml-auto text-caption text-fg-muted sm:text-xs">{waiting} kilitli görev</span>
      ) : null}
    </div>
  );
}

/**
 * Kilit ve kalem simgelerinin anlamı her zaman görünür (simge tek başına anlam taşımaz). `editable`: içinde bulunulan hafta.
 * `ended`: haftada koçluğu biten koçun görevi var; `coach`: haftada süren koçluğun görevi var ya da olabilir.
 */
function Legend({ editable, coach, ended }: { editable: boolean; coach: boolean; ended: boolean }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-fg-secondary" aria-label="Simgelerin anlamı">
      {coach ? (
        <li className="flex items-center gap-1.5">
          <Lock className="size-3.5 shrink-0 text-fg-muted" aria-hidden />
          <span>
            <span className="font-medium text-fg">Koçun atadı:</span> içerik kilitli; durum, sonuç ve not girebilirsin
          </span>
        </li>
      ) : null}
      {ended ? (
        <li className="flex items-center gap-1.5">
          <Lock className="size-3.5 shrink-0 text-fg-muted" aria-hidden />
          <span>
            <span className="font-medium text-fg">Biten koçluktan:</span> yalnızca okunur
          </span>
        </li>
      ) : null}
      <li className="flex items-center gap-1.5">
        <PenLine className="size-3.5 shrink-0 text-fg-muted" aria-hidden />
        <span>
          <span className="font-medium text-fg">Kendi görevin:</span> {editable ? "düzenleyebilir, silebilirsin" : "durum, sonuç ve not girebilirsin"}
        </span>
      </li>
      <li className="flex items-center gap-1.5">
        <span className="inline-flex size-3.5 items-center justify-center rounded-full bg-success-solid text-on-solid" aria-hidden>
          <Check className="size-2.5" strokeWidth={3.5} />
        </span>
        <span>Tamamlandı</span>
      </li>
    </ul>
  );
}

export function PlanView() {
  const { state } = useStore();
  const toggle = useTaskToggle();
  const [week, setWeek] = useState(CURRENT_WEEK);
  const [day, setDay] = useState(DEMO_TODAY);
  const [view, setView] = useState<View>("week");
  const [filter, setFilter] = useState<SubjectId | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  // Görev formu kendi durumunu tutar (TaskFormHost); açmak bu ekranı yeniden oluşturmaz (Faz 1.3, INP).
  const form = useRef<TaskFormHandle>(null);

  const days = weekDays(week);
  const allWeek = tasksInWeek(state, "elif", week);
  // Koçun plandan kaldırdığı görevler planda yer almaz; öğrencinin girdiği kayıtlar silinmez ve aşağıda listelenir.
  const removed = removedTasks(state, "elif", week);
  const weekTasks = filter === "all" ? allWeek : allWeek.filter((t) => t.subject === filter);
  const open = state.tasks.find((t) => t.id === openId) ?? null;
  const selectedDay = days.includes(day) ? day : days[0]!;
  const dayTasks = weekTasks.filter((t) => t.date === selectedDay);
  const subjectsInWeek = useMemo(() => SUBJECT_ORDER.filter((s) => allWeek.some((t) => t.subject === s)), [allWeek]);
  // Öğrenci yalnızca içinde bulunduğu haftayı planlar (bkz. task-guard); öteki haftalarda ekleme yerleri görünmez.
  const isCurrent = week === CURRENT_WEEK;
  const isPast = week < CURRENT_WEEK;
  const filtered = filter !== "all";
  // Koçluğu biten koçun kalan görevleri planda kilitli durur ama hiçbir sayıya girmez.
  const counted = countedTasks(state, allWeek);
  const ofDay = (d: string): DayTasks => {
    const all = counted.filter((t) => t.date === d);
    return { all, waiting: allWeek.filter((t) => t.date === d).length - all.length };
  };
  const locked = allWeek.filter((t) => taskLocked(state, t)).length;
  const coached = !!activeCoaching(state, "elif");
  const progress = weekProgress(counted);
  const doneInWeek = doneCount(counted);

  const shift = (n: number) => {
    const w = addDays(week, n * 7);
    setWeek(w);
    setDay(w === CURRENT_WEEK ? DEMO_TODAY : w);
  };
  const backToThisWeek = () => {
    setWeek(CURRENT_WEEK);
    setDay(DEMO_TODAY);
  };

  const openAdd = (onDay: string = selectedDay) => {
    form.current?.open(days.includes(onDay) ? onDay : days[0]!);
  };

  const empty = (
    <EmptyState
      icon={<CalendarX2 />}
      title={isPast ? "Bu haftaya ait kayıt yok" : "Bu hafta için plan yok"}
      description={
        isPast
          ? "Örnek veride yalnızca 30 Kasım – 13 Aralık haftaları ayrıntılı olarak bulunuyor."
          : isCurrent
            ? coached
              ? "Koçun bu haftanın planını henüz atamadı. İstersen kendi görevlerini ekleyerek başlayabilirsin."
              : "Kendi görevlerini ekleyerek başlayabilirsin."
            : "Bu haftaya henüz görev atanmadı. Kendi görevlerini hafta başlayınca ekleyebilirsin."
      }
      action={
        isCurrent ? (
          <Button size="sm" onClick={() => openAdd(days[0]!)}>
            <Plus aria-hidden /> Görev ekle
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={backToThisWeek}>
            Bu haftaya dön
          </Button>
        )
      }
    />
  );

  const dayEmpty = (
    <EmptyState
      compact
      icon={<CalendarX2 />}
      title={filtered ? "Bu derste görev yok" : "Bu gün boş"}
      description={filtered ? "Süzgeci kaldırarak tüm görevleri görebilirsin." : isCurrent ? "Dinlenme günü ya da kendi görevini ekleyebilirsin." : undefined}
      action={
        filtered ? (
          <Button size="sm" variant="outline" onClick={() => setFilter("all")}>
            Süzgeci kaldır
          </Button>
        ) : isCurrent ? (
          <Button size="sm" variant="outline" onClick={() => openAdd(selectedDay)}>
            <Plus aria-hidden /> Görev ekle
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <div>
      <PageHeader
        title="Plan"
        description={`Haftalık programın. Kilitli görevleri ${coached ? "" : "eski "}koçun atadı; kalemle gösterilenleri sen ekledin.`}
        actions={
          // Kutu her haftada durur: telefonda hafta değiştirince üst alan kaymaz.
          <div className="hidden md:block">
            {isCurrent ? (
              <Button onClick={() => openAdd()}>
                <Plus aria-hidden /> Görev ekle
              </Button>
            ) : null}
          </div>
        }
      />

      {/* Hafta gezinme ve özet */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1">
          <IconButton label="Önceki hafta" variant="outline" icon={<ChevronLeft />} onClick={() => shift(-1)} />
          <p className="num min-w-0 flex-1 px-2 text-center text-sm font-semibold text-fg sm:min-w-52 sm:flex-none" aria-live="polite">
            {weekLabel(week)}
          </p>
          <IconButton label="Sonraki hafta" variant="outline" icon={<ChevronRight />} onClick={() => shift(1)} />
          {!isCurrent ? (
            <Button variant="ghost" size="sm" className="ml-1" onClick={backToThisWeek}>
              Bu hafta
            </Button>
          ) : null}
        </div>
        {counted.length ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-meta text-fg-secondary">
            <span className="flex items-center gap-3">
              <span>
                <span className="num font-semibold text-fg">{doneInWeek}</span>/{progress.total} görev
              </span>
              {/* Çubuk haftanın tamamını, sağdaki yüzde bugüne kadarını gösterir; ikisi ayrı sayıdır. */}
              <ProgressBar className="w-32" value={doneInWeek} max={progress.total} label="Haftanın görevleri" valueText={`${progress.total} görevden ${doneInWeek} tanesi tamamlandı`} />
            </span>
            <span>
              <span className="num font-semibold text-fg">{formatDuration(studyMinutes(counted))}</span> / {formatDuration(plannedMinutes(counted))}
            </span>
            {isCurrent || isPast ? (
              <span>
                {isCurrent ? "Bugüne kadar" : "Tamamlama"} <span className="num font-semibold text-fg">{progress.ratio !== null ? formatPercent(progress.ratio) : "—"}</span>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {allWeek.length ? (
        <>
          <LockedTasksNote tasks={allWeek} />
          {!isCurrent ? <p className="mb-3 text-meta text-fg-secondary">Görev eklemek ve düzenlemek yalnızca içinde bulunduğun haftada açık.</p> : null}
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Filter className="size-4 shrink-0 text-fg-muted" aria-hidden />
              <div className="scrollbar-none -mx-1 flex min-w-0 flex-1 scroll-px-1 items-center gap-1.5 overflow-x-auto px-1 py-0.5" role="group" aria-label="Derse göre süz">
                <button
                  type="button"
                  aria-pressed={filter === "all"}
                  onClick={() => setFilter("all")}
                  className={cn("h-7 shrink-0 rounded-md border px-2.5 text-xs font-medium", filter === "all" ? "border-fg bg-fg text-fg-inverse" : "border-line bg-surface text-fg-secondary hover:bg-subtle")}
                >
                  Tüm dersler
                </button>
                {subjectsInWeek.map((s) => (
                  <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(filter === s ? "all" : s)} className={cn("shrink-0 rounded-md outline-offset-1", filter === s && "outline-2 outline-[var(--sc)]")} style={subjectStyle(s)}>
                    <SubjectChip id={s} />
                  </button>
                ))}
              </div>
            </div>
            {/* Pano yalnızca geniş ekranda (≥1280 px) anlamlı; daha dar ekranda gün ve liste görünümü. */}
            <div className="shrink-0 xl:hidden">
              <Segmented
                size="sm"
                label="Plan görünümü"
                value={view === "list" ? "list" : "day"}
                onValueChange={(v) => setView(v)}
                options={[
                  { value: "day", label: "Gün" },
                  { value: "list", label: "Liste" },
                ]}
              />
            </div>
            <div className="hidden shrink-0 xl:block">
              <Segmented
                size="sm"
                label="Plan görünümü"
                value={view}
                onValueChange={setView}
                options={[
                  { value: "week", label: "Hafta" },
                  { value: "day", label: "Gün" },
                  { value: "list", label: "Liste" },
                ]}
              />
            </div>
          </div>
          <Legend editable={isCurrent} ended={locked > 0} coach={!locked || allWeek.some((t) => t.source === "coach" && !taskLocked(state, t))} />
        </>
      ) : null}

      {!allWeek.length ? (
        <Card>{empty}</Card>
      ) : view === "list" ? (
        /* Liste: haftanın tamamı günlere göre gruplu; telefonda da tek bakışta hafta. */
        <Card className="divide-y divide-line-subtle">
          {days.map((d) => {
            const list = weekTasks.filter((t) => t.date === d);
            return (
              <section key={d} aria-label={`${formatWeekday(d)}, ${formatDayMonth(d)}`}>
                <div className={cn("px-4 py-3", d === DEMO_TODAY && "bg-primary-subtle")}>
                  <DayHead day={d} {...ofDay(d)} />
                </div>
                {list.length ? (
                  <ul className="px-1.5 pb-2 sm:px-2">
                    {list.map((t) => (
                      <li key={t.id}>
                        <TaskRow task={t} locked={taskLocked(state, t)} onToggle={toggle} onOpen={setOpenId} compact />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex items-center justify-between gap-3 px-4 pb-3 text-meta text-fg-muted">
                    <p>{filtered ? "Bu derste görev yok." : "Görev yok."}</p>
                    {!filtered && isCurrent ? (
                      <Button size="sm" variant="ghost" onClick={() => openAdd(d)} aria-label={`${formatWeekday(d)} gününe görev ekle`}>
                        <Plus aria-hidden /> Ekle
                      </Button>
                    ) : null}
                  </div>
                )}
              </section>
            );
          })}
        </Card>
      ) : (
        <>
          {/* Hafta panosu (≥1280 px). Sütunlar daralırsa pano yatay kayar; başlıklar kısalmaz. */}
          <div className={cn("hidden", view === "week" && "xl:block")}>
            <div className="-mx-1 overflow-x-auto px-1 pb-1">
              <div className="grid min-w-[58rem] grid-cols-[repeat(7,minmax(0,1fr))] gap-2">
                {days.map((d) => {
                  const list = weekTasks.filter((t) => t.date === d);
                  const today = d === DEMO_TODAY;
                  return (
                    <section
                      key={d}
                      aria-label={`${formatWeekday(d)}, ${formatDayMonth(d)}`}
                      className={cn(
                        "flex min-w-0 flex-col gap-1.5 rounded-xl p-1.5",
                        today ? "bg-primary-subtle ring-1 ring-primary-subtle-line" : "bg-subtle/60",
                      )}
                    >
                      <DayHead day={d} {...ofDay(d)} compact />
                      {list.length ? (
                        <ul className="flex flex-col gap-1.5">
                          {list.map((t) => (
                            <li key={t.id}>
                              <PlanCard task={t} locked={taskLocked(state, t)} onOpen={setOpenId} onToggle={toggle} />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="px-1.5 py-3 text-center text-xs text-fg-muted">{filtered ? "Bu derste görev yok" : "Görev yok"}</p>
                      )}
                      {isCurrent ? (
                        <button
                          type="button"
                          onClick={() => openAdd(d)}
                          className="flex h-8 items-center justify-center gap-1 rounded-lg text-xs text-fg-muted hover:bg-surface hover:text-fg"
                          aria-label={`${formatWeekday(d)} gününe görev ekle`}
                        >
                          <Plus className="size-3.5" aria-hidden /> Ekle
                        </button>
                      ) : null}
                    </section>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Gün görünümü: telefon/tablet varsayılanı, masaüstünde seçilebilir */}
          <div className={cn(view === "week" && "xl:hidden")}>
            <div role="group" aria-label="Gün seç" className="scrollbar-none -mx-4 mb-3 flex scroll-px-4 gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-7 sm:px-0">
              {days.map((d) => {
                const { all, waiting } = ofDay(d);
                const done = doneCount(all);
                const ratio = all.length ? done / all.length : 0;
                const sel = d === selectedDay;
                const today = d === DEMO_TODAY;
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={sel}
                    onClick={() => setDay(d)}
                    className={cn(
                      "relative flex min-w-[3.25rem] flex-1 flex-col items-center gap-1 rounded-xl border px-1 py-2 transition-colors",
                      sel ? "border-primary bg-primary text-on-primary" : today ? "border-primary/60 bg-surface text-fg hover:bg-subtle" : "border-line-subtle bg-surface text-fg hover:bg-subtle",
                    )}
                  >
                    <span className={cn("text-caption font-medium", sel ? "text-on-primary" : today ? "text-link" : "text-fg-muted")} aria-hidden>
                      {today ? "Bugün" : formatWeekdayShort(d)}
                    </span>
                    <span className="num text-base font-semibold leading-none" aria-hidden>
                      {dateFromISODay(d).getUTCDate()}
                    </span>
                    <span className={cn("num text-caption leading-none", sel ? "text-on-primary" : "text-fg-muted")} aria-hidden>
                      {all.length ? `${done}/${all.length}` : waiting ? <Lock className="size-3" /> : "–"}
                    </span>
                    <span className={cn("h-1 w-6 overflow-hidden rounded-full", sel ? "bg-on-primary/30" : "bg-subtle")} aria-hidden>
                      <span className={cn("block h-full rounded-full", sel ? "bg-on-primary" : "bg-success-solid")} style={{ width: `${ratio * 100}%` }} />
                    </span>
                    <span className="sr-only">
                      {today ? "Bugün, " : ""}
                      {formatWeekday(d)}, {formatDayMonth(d)}, {daySummary({ all, waiting })}
                    </span>
                  </button>
                );
              })}
            </div>
            <Card>
              <div className="border-b border-line-subtle px-4 py-3">
                <DayHead day={selectedDay} {...ofDay(selectedDay)} />
              </div>
              {dayTasks.length ? (
                <ul className="p-1.5 sm:p-2">
                  {dayTasks.map((t) => (
                    <li key={t.id}>
                      <TaskRow task={t} locked={taskLocked(state, t)} onToggle={toggle} onOpen={setOpenId} />
                    </li>
                  ))}
                </ul>
              ) : (
                dayEmpty
              )}
              {dayTasks.length && isCurrent ? (
                <div className="hidden border-t border-line-subtle px-4 py-2 md:block">
                  <Button size="sm" variant="ghost" onClick={() => openAdd(selectedDay)} aria-label={`${formatWeekday(selectedDay)} gününe görev ekle`}>
                    <Plus aria-hidden /> Ekle
                  </Button>
                </div>
              ) : null}
            </Card>
          </div>
        </>
      )}

      {removed.length ? (
        <Card className="mt-4">
          <section aria-labelledby="kaldirilan-gorevler">
            <div className="border-b border-line-subtle px-4 py-3">
              <h2 id="kaldirilan-gorevler" className="text-sm font-semibold text-fg">
                {removed.every((t) => taskLocked(state, t)) ? "Eski koçunun" : "Koçunun"} plandan kaldırdığı görevler
              </h2>
              <p className="text-meta text-fg-muted">Girdiğin kayıtlar silinmedi. Bu görevler haftalık sayılara katılmaz.</p>
            </div>
            <ul className="divide-y divide-line-subtle">
              {removed.map((t) => (
                <li key={t.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <SubjectChip id={t.subject} />
                    <p className="min-w-0 text-sm font-medium text-fg [overflow-wrap:anywhere]">{taskName(t)}</p>
                    <span className="text-xs text-fg-muted">
                      {formatWeekday(t.date)}, {formatDayMonth(t.date)}
                    </span>
                  </div>
                  <dl className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-meta">
                    <div className="flex gap-1.5">
                      <dt className="text-fg-muted">Durum</dt>
                      <dd className="text-fg-secondary">{STATUS_LABEL[t.status]}</dd>
                    </div>
                    {t.result ? (
                      <div className="flex gap-1.5">
                        <dt className="text-fg-muted">Sonuç</dt>
                        <dd className="num text-fg-secondary">
                          {t.result.d} doğru, {t.result.y} yanlış, {t.result.b} boş
                        </dd>
                      </div>
                    ) : null}
                    {t.actualMinutes ? (
                      <div className="flex gap-1.5">
                        <dt className="text-fg-muted">Çalışma süresi</dt>
                        <dd className="num text-fg-secondary">{formatDuration(t.actualMinutes)}</dd>
                      </div>
                    ) : null}
                    {t.note ? (
                      <div className="flex basis-full gap-1.5">
                        <dt className="shrink-0 text-fg-muted">Notun</dt>
                        <dd className="min-w-0 whitespace-pre-line text-fg-secondary [overflow-wrap:anywhere]">{t.note}</dd>
                      </div>
                    ) : null}
                  </dl>
                </li>
              ))}
            </ul>
          </section>
        </Card>
      ) : null}

      {/* Telefonda başparmak bölgesinde birincil eylem */}
      {isCurrent ? (
        <Button {...ALT_EYLEM} onClick={() => openAdd()} size="lg" className="fixed bottom-[calc(env(safe-area-inset-bottom)+5rem)] right-4 z-20 rounded-full pl-4 pr-5 shadow-lg md:hidden">
          <Plus aria-hidden /> Görev ekle
        </Button>
      ) : null}

      <TaskSheet
        task={open}
        open={!!open}
        onOpenChange={(v) => !v && setOpenId(null)}
        onEdit={(t) => {
          setOpenId(null);
          form.current?.open(t.date, t);
        }}
      />
      <TaskFormHost
        handle={form}
        studentId="elif"
        days={weekDays(CURRENT_WEEK)} // bildirimden açılan görev başka haftadayken de düzenlenebilir
        onSaved={(t) => {
          setDay(t.date);
          if (filter !== "all" && filter !== t.subject) setFilter("all");
        }}
        onOpenTask={(id) => setOpenId(id)}
      />
    </div>
  );
}
