"use client";

import Link from "next/link";
import { memo, startTransition, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CalendarClock, Info, ListChecks, MessageCircle, NotebookPen, Plus } from "lucide-react";
import { useStore } from "@/state/store";
import { activeCoaching, coachingOf, taskLocked } from "@/state/access";
import { CURRENT_WEEK, countedTasks, doneCount, pastWeeks, plannedMinutes, sharedNotes, solvedQuestions, studyMinutes, tasksInWeek, tasksOnDay, threadFor, unreadCount, weekProgress } from "@/state/selectors";
import { DEMO_TODAY, diffDays, greeting, relativeDay, weekDays } from "@/lib/dates";
import { formatDateLong, formatDayMonth, formatDuration, formatInt, formatPercent, formatTime, formatWeekday, formatWeekdayShort } from "@/lib/format";
import { cn } from "@/lib/cn";
import { COACHES, ELIF, ELIF_UPCOMING_EXAM, ELIF_WEEK_HISTORY, YKS_SAMPLE_DATE } from "@/data/elif";
import { SUBJECTS } from "@/data/subjects";
import type { SubjectId, Task } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Segmented } from "@/components/ui/segmented";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { WeekBars } from "@/components/charts/week-bars";
import { TaskRow, taskName } from "@/components/domain/task-row";
import { TaskSheet } from "@/components/domain/task-sheet";
import { TaskFormHost, type TaskFormHandle } from "@/components/domain/task-form";
import { SubjectIcon, subjectStyle } from "@/components/domain/subject";
import { ReflectionCard } from "@/components/domain/reflection-card";
import { NetProgressCard } from "@/components/domain/net-progress";
import { EndedCoachingNotice } from "./ended-coaching";
import { GoalCard } from "./goal-card";

/**
 * Görev tamamlama/geri alma. Dönen işlevin kimliği sabittir (güncel durum ref'ten okunur);
 * böylece memo'lu `TaskRow`/`PlanCard` satırları her işaretlemede yeniden oluşturulmaz (Faz 1.3, INP).
 */
export function useTaskToggle() {
  const { dispatch, state } = useStore();
  const toast = useToast();
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);
  return useCallback((t: Task) => {
    const prev = t;
    const nextStatus = t.status === "tamamlandi" ? "bekliyor" : "tamamlandi";
    // Faz 1.3 (INP): depo güncellemesi bir React geçişidir; sayfanın geri kalanı kesilebilir biçimde oluşturulur.
    // Anında geri bildirimi `CompleteToggle` verir (iyimser durum). "Geri al" da aynı yoldan gider.
    startTransition(() => {
      dispatch({ type: "task/patch", id: t.id, patch: { status: nextStatus, actualMinutes: nextStatus === "tamamlandi" ? (t.actualMinutes ?? t.targetMinutes) : undefined } });
    });
    const sameDay = countedTasks(stateRef.current, tasksOnDay(stateRef.current, t.studentId, t.date));
    const allDone = nextStatus === "tamamlandi" && sameDay.every((x) => x.id === t.id || x.status === "tamamlandi");
    toast({
      title: allDone ? "Günün tüm görevleri tamam" : nextStatus === "tamamlandi" ? "Görev tamamlandı" : "Görev yeniden bekliyor",
      description: allDone ? "Güzel bir gündü. Gün sonu notunu eklemek ister misin?" : t.targetQuestions && nextStatus === "tamamlandi" && !t.result ? `${taskName(t)} · Doğru/yanlış girmek için göreve dokun.` : taskName(t),
      action: { label: "Geri al", onClick: () => startTransition(() => dispatch({ type: "task/upsert", task: prev })) },
    });
  }, [dispatch, toast]);
}

function TodayHero({ tasks, weekTasks, solved }: { tasks: Task[]; weekTasks: Task[]; solved: number }) {
  const done = doneCount(tasks);
  const minutes = studyMinutes(tasks);
  const planned = plannedMinutes(tasks);
  const targetQ = tasks.reduce((s, t) => s + (t.type !== "deneme" ? (t.targetQuestions ?? 0) : 0), 0);
  const weekDone = doneCount(weekTasks);
  const pct = tasks.length ? done / tasks.length : 0;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-center sm:gap-7 sm:p-5">
        <div className="flex items-center gap-4">
          <ProgressRing value={done} max={Math.max(1, tasks.length)} label="Bugünün görevleri" valueText={`${tasks.length} görevden ${done} tanesi tamamlandı`} size={104} stroke={9}>
            <span className="num text-2xl font-semibold leading-none text-fg">
              {done}
              <span className="text-base font-medium text-fg-muted">/{tasks.length}</span>
            </span>
            <span className="mt-1 text-caption font-medium text-fg-muted">görev</span>
          </ProgressRing>
          <div className="sm:hidden">
            <p className="text-sm font-medium text-fg">{pct >= 1 ? "Bugün tamam!" : pct >= 0.5 ? "Yarıyı geçtin" : done > 0 ? "İyi başladın" : "Güne başlayalım"}</p>
            <p className="mt-0.5 text-meta text-fg-muted">{tasks.length - done > 0 ? `${tasks.length - done} görev kaldı` : "Kalan görev yok"}</p>
          </div>
        </div>
        <dl className="grid flex-1 grid-cols-3 gap-3 border-t border-line-subtle pt-4 sm:border-l sm:border-t-0 sm:pl-7 sm:pt-0">
          <div className="min-w-0">
            <dt className="text-meta text-fg-muted">Çalışma</dt>
            <dd className="num mt-1 text-lg font-semibold leading-tight text-fg sm:text-xl">{formatDuration(minutes)}</dd>
            <dd className="num mt-0.5 text-xs text-fg-muted">plan {formatDuration(planned)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-meta text-fg-muted">Çözülen soru</dt>
            <dd className="num mt-1 text-lg font-semibold leading-tight text-fg sm:text-xl">{formatInt(solved)}</dd>
            <dd className="num mt-0.5 text-xs text-fg-muted">hedef {formatInt(targetQ)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-meta text-fg-muted">Bu hafta</dt>
            <dd className="num mt-1 text-lg font-semibold leading-tight text-fg sm:text-xl">
              {weekDone}
              <span className="text-sm font-medium text-fg-muted">/{weekTasks.length}</span>
            </dd>
            <dd className="mt-0.5 text-xs text-fg-muted">görev tamam</dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

/**
 * Süren koçlukların okunmamış mesajı, yoksa son notu. Koçluğu biten koçun mesajı ve notu kendi sayfalarında durur, burada
 * öne çıkmaz.
 */
function CoachMessageCard() {
  const { state } = useStore();
  const running = state.relationships.filter((r) => r.studentId === "elif" && r.status === "active");
  const thread = running.map((r) => threadFor(state, "elif", r.coachId)).find((t) => t && unreadCount(t, "student") > 0);
  const coach = thread && COACHES[thread.coachId];
  const unread = thread ? unreadCount(thread, "student") : 0;
  const lastCoach = thread ? [...thread.messages].reverse().find((m) => m.from === "coach") : undefined;
  const note = sharedNotes(state, "elif").find((n) => coachingOf(state, n)?.status === "active");
  if (thread && coach && lastCoach) {
    return (
      <Card className="border-l-[3px] border-l-ctx-coach">
        <div className="flex gap-3 p-4 sm:p-5">
          <Avatar name={coach.name} tone="coach" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-sm font-semibold text-fg">{coach.name}</p>
              <span className="text-meta text-fg-muted">Koçun · bugün {formatTime(lastCoach.at)}</span>
              <Badge tone="primary" size="sm">
                {unread} yeni
              </Badge>
            </div>
            <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-fg-secondary">{lastCoach.text}</p>
            <div className="mt-3 flex gap-2">
              <Link href={`/ogrenci/mesajlar/${thread.id}`} className={buttonClass("secondary", "sm")}>
                <MessageCircle aria-hidden /> Yanıtla
              </Link>
            </div>
          </div>
        </div>
      </Card>
    );
  }
  if (!note) return null;
  return (
    <Card>
      <div className="flex gap-3 p-4 sm:p-5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ctx-coach-bg text-ctx-coach">
          <NotebookPen className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-fg">Koçundan haftalık not</p>
          <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-fg-secondary">{note.text}</p>
          <Link href="/ogrenci/koc-notlari" className="mt-2 inline-flex items-center gap-1 text-meta font-medium text-link hover:underline">
            Tüm notlar <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </Card>
  );
}

/** Ders başlığındaki özet: "2/3 · 1 sa 45 dk". Dersin bütün görevleri kilitli kaldıysa sayılacak görev yoktur. */
const groupSum = (counted: Task[]) => (counted.length ? `${doneCount(counted)}/${counted.length} · ${formatDuration(plannedMinutes(counted))}` : "Kilitli");

/** `tasks`: günün bütün görevleri; `counted`: sayılara girenler (bkz. countedTasks). Aradaki fark kilitli görevlerdir. */
function TodayTasks({ tasks, counted }: { tasks: Task[]; counted: Task[] }) {
  const { state } = useStore();
  const [view, setView] = useState<"order" | "subject">("order");
  const [openId, setOpenId] = useState<string | null>(null);
  // Görev formu kendi durumunu tutar (TaskFormHost); açmak görev listesini yeniden oluşturmaz (Faz 1.3, INP).
  const form = useRef<TaskFormHandle>(null);
  const toggle = useTaskToggle();
  const open = tasks.find((t) => t.id === openId) ?? null;
  const days = weekDays(CURRENT_WEEK);
  const waiting = tasks.length - counted.length;

  const groups = useMemo(() => {
    const m = new Map<SubjectId, Task[]>();
    for (const t of tasks) m.set(t.subject, [...(m.get(t.subject) ?? []), t]);
    return [...m.entries()];
  }, [tasks]);

  return (
    <section aria-labelledby="today-tasks" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 id="today-tasks" className="text-body font-semibold text-fg">
            Bugünün görevleri
          </h2>
          <span className="num text-meta text-fg-muted">
            {counted.length || !waiting ? `${doneCount(counted)}/${counted.length} tamamlandı` : null}
            {waiting ? `${counted.length ? ", " : ""}${waiting} kilitli` : null}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Segmented
            size="sm"
            label="Görev görünümü"
            value={view}
            onValueChange={setView}
            options={[
              { value: "order", label: "Sıra" },
              { value: "subject", label: "Derse göre" },
            ]}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => form.current?.open(DEMO_TODAY)}
          >
            <Plus aria-hidden /> Ekle
          </Button>
        </div>
      </div>
      <Card>
        {tasks.length === 0 ? (
          <EmptyState
            icon={<ListChecks />}
            title="Bugün için görev yok"
            description={`${activeCoaching(state, "elif") ? "Koçun henüz bugüne görev eklemedi. " : ""}Kendi görevini ekleyebilir ya da haftalık planına göz atabilirsin.`}
            action={
              <Button size="sm" onClick={() => form.current?.open(DEMO_TODAY)}>
                <Plus aria-hidden /> Görev ekle
              </Button>
            }
          />
        ) : view === "order" ? (
          <ul className="flex flex-col p-1.5 sm:p-2">
            {tasks.map((t) => (
              <li key={t.id}>
                <TaskRow task={t} locked={taskLocked(state, t)} onToggle={toggle} onOpen={setOpenId} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col divide-y divide-line-subtle">
            {groups.map(([subject, list]) => (
              <div key={subject} className="p-1.5 sm:p-2">
                <div className="flex items-center justify-between px-2 pb-1 pt-2">
                  <h3 className="flex items-center gap-2 text-meta font-semibold text-fg" style={subjectStyle(subject)}>
                    <span className="size-2 rounded-full bg-[var(--sc)]" aria-hidden />
                    {SUBJECTS[subject].name}
                  </h3>
                  <span className="num text-xs text-fg-muted">{groupSum(countedTasks(state, list))}</span>
                </div>
                <ul>
                  {list.map((t) => (
                    <li key={t.id}>
                      <TaskRow task={t} locked={taskLocked(state, t)} onToggle={toggle} onOpen={setOpenId} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>
      <TaskSheet
        task={open}
        open={!!open}
        onOpenChange={(v) => !v && setOpenId(null)}
        onEdit={(t) => {
          setOpenId(null);
          form.current?.open(t.date, t);
        }}
      />
      <TaskFormHost handle={form} studentId="elif" days={days} onOpenTask={(id) => setOpenId(id)} />
    </section>
  );
}

// Prop almaz ve depoyu okumaz: memo ile görev işaretlemede yeniden oluşturulmaz (Faz 1.3, INP).
const UpcomingExamCard = memo(function UpcomingExamCard() {
  const days = diffDays(ELIF_UPCOMING_EXAM.date, DEMO_TODAY);
  const yksDays = diffDays(YKS_SAMPLE_DATE, DEMO_TODAY);
  return (
    <Card>
      <CardHeader icon={<CalendarClock />} title="Yaklaşan deneme" action={<Badge tone="info">{relativeDay(ELIF_UPCOMING_EXAM.date) || `${days} gün sonra`}</Badge>} />
      <CardBody className="flex flex-col gap-3">
        <div>
          <p className="text-sm font-medium text-fg">{ELIF_UPCOMING_EXAM.name}</p>
          <p className="mt-0.5 text-meta text-fg-muted">
            {formatWeekday(ELIF_UPCOMING_EXAM.date)}, {formatDayMonth(ELIF_UPCOMING_EXAM.date)} · {ELIF_UPCOMING_EXAM.time} · {ELIF_UPCOMING_EXAM.place}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg bg-subtle px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-meta text-fg-secondary">YKS {ELIF.targetYear}&apos;e</p>
            <p className="num text-lg font-semibold text-fg">{yksDays} gün</p>
          </div>
          <Tooltip content={`Örnek tarih (${formatDateLong(YKS_SAMPLE_DATE)}). Resmî tarih ÖSYM takvimi açıklanınca güncellenir.`}>
            <button type="button" className="inline-flex items-center gap-1 rounded text-xs text-fg-muted hover:text-fg">
              <Info className="size-3.5" aria-hidden /> Örnek tarih
            </button>
          </Tooltip>
        </div>
      </CardBody>
    </Card>
  );
});

function WeeklySummaryCard({ weekTasks, solved, lastWeek }: { weekTasks: Task[]; solved: number; lastWeek: number }) {
  const days = weekDays(CURRENT_WEEK);
  const bars = days.map((d) => {
    const list = weekTasks.filter((t) => t.date === d);
    return {
      label: formatWeekdayShort(d).slice(0, 3),
      fullLabel: `${formatWeekday(d)}, ${formatDayMonth(d)}`,
      planned: list.length,
      done: doneCount(list),
      today: d === DEMO_TODAY,
      future: d > DEMO_TODAY,
    };
  });
  const { ratio } = weekProgress(weekTasks);
  return (
    <Card>
      <CardHeader title="Bu hafta" description={`${formatDayMonth(days[0]!)} – ${formatDayMonth(days[6]!)}`} action={<Link href="/ogrenci/plan" className="text-meta font-medium text-link hover:underline">Plan</Link>} />
      <CardBody className="flex flex-col gap-4">
        <WeekBars days={bars} caption="Bu haftanın günlük görev tamamlama durumu" />
        <dl className="grid grid-cols-3 gap-3 border-t border-line-subtle pt-3 text-meta">
          <div>
            <dt className="text-fg-muted">Tamamlama</dt>
            <dd className="num mt-0.5 font-semibold text-fg">{ratio !== null ? formatPercent(ratio) : "—"}</dd>
          </div>
          <div>
            <dt className="text-fg-muted">Süre</dt>
            <dd className="num mt-0.5 font-semibold text-fg">{formatDuration(studyMinutes(weekTasks))}</dd>
          </div>
          <div>
            <dt className="text-fg-muted">Soru</dt>
            <dd className="num mt-0.5 font-semibold text-fg">{formatInt(solved)}</dd>
          </div>
        </dl>
        <p className="text-xs text-fg-muted">
          Tamamlama, bugüne kadar planlanan görevlere göre hesaplanır (kısmen = yarım). Geçen hafta: <span className="num font-medium text-fg-secondary">{formatPercent(lastWeek)}</span>
        </p>
      </CardBody>
    </Card>
  );
}

function SubjectBreakdown({ tasks }: { tasks: Task[] }) {
  const rows = useMemo(() => {
    const m = new Map<SubjectId, { planned: number; done: number }>();
    for (const t of tasks) {
      const r = m.get(t.subject) ?? { planned: 0, done: 0 };
      r.planned += t.targetMinutes;
      if (t.status === "tamamlandi" || t.status === "kismen") r.done += t.actualMinutes ?? t.targetMinutes;
      m.set(t.subject, r);
    }
    return [...m.entries()].sort((a, b) => b[1].planned - a[1].planned);
  }, [tasks]);
  if (!rows.length) return null;
  return (
    <Card>
      <CardHeader title="Derslere göre bugün" description="Çalışılan / planlanan süre" />
      <CardBody>
        <ul className="flex flex-col gap-3">
          {rows.map(([s, r]) => (
            <li key={s} className="flex items-center gap-3" style={subjectStyle(s)}>
              <SubjectIcon id={s} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-meta">
                  <span className="truncate font-medium text-fg">{SUBJECTS[s].name}</span>
                  <span className="num shrink-0 text-fg-muted">
                    {formatDuration(r.done)} / {formatDuration(r.planned)}
                  </span>
                </div>
                <div
                  className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle"
                  role="progressbar"
                  aria-label={`${SUBJECTS[s].name} çalışma süresi`}
                  aria-valuemin={0}
                  aria-valuemax={r.planned}
                  aria-valuenow={Math.min(r.done, r.planned)}
                  aria-valuetext={`${formatDuration(r.done)} / ${formatDuration(r.planned)}`}
                >
                  <div className="h-full rounded-full bg-[var(--sc)] transition-[width] duration-300" style={{ width: `${Math.min(100, (r.done / r.planned) * 100)}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

export function TodayView() {
  const { state } = useStore();
  const tasks = tasksOnDay(state, "elif", DEMO_TODAY);
  const counted = countedTasks(state, tasks);
  const week = tasksInWeek(state, "elif", CURRENT_WEEK);
  const weekTasks = countedTasks(state, week);
  const [lastWeek] = pastWeeks(state, "elif", ELIF_WEEK_HISTORY.slice(-1));
  const firstName = ELIF.name.split(" ")[0];
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-meta font-medium text-fg-muted">
          {formatWeekday(DEMO_TODAY)}, {formatDateLong(DEMO_TODAY)}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-fg">
          {greeting()}, {firstName}
        </h1>
      </header>
      <EndedCoachingNotice />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <TodayHero tasks={counted} weekTasks={weekTasks} solved={solvedQuestions(tasks)} />
          {/* Telefonda hedef, günün özetinin hemen altında; geniş ekranda yan sütunun başında. */}
          <div className="lg:hidden">
            <GoalCard />
          </div>
          <CoachMessageCard />
          <TodayTasks tasks={tasks} counted={counted} />
          <NetProgressCard />
          <ReflectionCard />
        </div>
        <aside aria-label="Özet" className={cn("flex min-w-0 flex-col gap-6")}>
          <div className="hidden lg:block">
            <GoalCard />
          </div>
          <UpcomingExamCard />
          <SubjectBreakdown tasks={counted} />
          <WeeklySummaryCard weekTasks={weekTasks} solved={solvedQuestions(week)} lastWeek={lastWeek!.completion} />
        </aside>
      </div>
    </div>
  );
}
