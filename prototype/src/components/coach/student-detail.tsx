"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, CalendarPlus, Check, ChevronLeft, ClipboardCopy, Copy, Download, Eye, EyeOff, FileUp, Lock, MessageCircle, NotebookPen, Pencil, Plus, Send, ShieldQuestion, Trash2, TriangleAlert } from "lucide-react";
import { useStore } from "@/state/store";
import { CURRENT_WEEK, completionRatio, doneCount, dueSoFar, examSummary, examsOf, removedTasks, solvedQuestions, studyMinutes, tasksInWeek } from "@/state/selectors";
import { EXTRA_IDS, findStudent } from "@/data/roster";
import { SCOPE_META, SCOPE_ORDER } from "@/data/scopes";
import type { ExamResult, ExamType, ScopeKey, ScopeState, Task, Template } from "@/data/types";
import { totalNet } from "@/data/exam-defs";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, Section } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Textarea } from "@/components/ui/input";
import { RadioCards } from "@/components/ui/radio-cards";
import { Segmented } from "@/components/ui/segmented";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { WeekBars, buildDayBars } from "@/components/charts/week-bars";
import { SubjectChip } from "@/components/domain/subject";
import { STATUS_LABEL, taskMeta, taskName } from "@/components/domain/task-row";
import { TaskForm } from "@/components/domain/task-form";
import { ExamForm } from "@/components/domain/exam-form";
import { OpenDecision } from "@/components/domain/open-decision";
import { ExamDetailSheet, ExamTypePanel } from "@/components/student/exams-view";
import { cn } from "@/lib/cn";
import { DEMO_TODAY, addDays, relativeTime, weekDays } from "@/lib/dates";
import { formatDayMonth, formatDayMonthShort, formatDuration, formatInt, formatNet, formatPercent, formatTime, formatWeekday } from "@/lib/format";
import { NetProgressCard } from "@/components/domain/net-progress";
import { COACH_ID, buildRow } from "./rows";
import { DeltaText, FlagChip, subLine } from "./coach-home";
import { ProgramUploadDialog, WeekTable, downloadWeekXlsx } from "./program-file";
import { CoachTaskSheet, useCoachTaskRemoval } from "./coach-task-sheet";

export type DetailTab = "ozet" | "plan" | "denemeler" | "notlar" | "mesajlar" | "kapsam";

const TABS: { value: DetailTab; label: string }[] = [
  { value: "ozet", label: "Özet" },
  { value: "plan", label: "Plan" },
  { value: "denemeler", label: "Denemeler" },
  { value: "notlar", label: "Notlar" },
  { value: "mesajlar", label: "Mesajlar" },
  { value: "kapsam", label: "Kapsam" },
];

/**
 * `?sekme=` adres parametresini istemcide okur ve sekmeyi seçer. Sayfa sunucuda parametre okumaz; böylece
 * hem normal derlemede hem statik dışa aktarmada (önizleme) tek bir statik sayfa üretilir.
 * `useSearchParams` statik üretimde istemciye ertelendiği için kendi `Suspense` sınırında durur; sayfanın
 * geri kalanı sunucuda üretilmeye devam eder. Adresle doğrudan açılışta sayfa önce "Özet" ile gelir,
 * etkileşim hazır olunca istenen sekmeye geçer; uygulama içi bağlantılarda geçiş boyamadan önce yapılır.
 */
function TabFromUrl({ onTab }: { onTab: (t: DetailTab) => void }) {
  const sekme = useSearchParams().get("sekme");
  useLayoutEffect(() => {
    if (sekme && TABS.some((t) => t.value === sekme)) onTab(sekme as DetailTab);
  }, [sekme, onTab]);
  return null;
}

export function StudentDetail({ id, initialTab = "ozet" }: { id: string; initialTab?: DetailTab }) {
  const { state, dispatch } = useStore();
  const s = findStudent(id);
  const row = useMemo(() => (s ? buildRow(state, s) : null), [state, s]);
  const [tab, setTab] = useState<DetailTab>(TABS.some((t) => t.value === initialTab) ? initialTab : "ozet");

  // Ek 75 sentetik öğrenci yalnızca "100 öğrenci" ölçeğinde koçun listesindedir.
  if (s && EXTRA_IDS.has(id) && state.coachScale !== "large") {
    return (
      <EmptyState
        icon={<EyeOff />}
        titleAs="h1"
        title="Bu öğrenci 100 öğrencilik örnekte"
        description={`${s.name}, prototipin ek sentetik öğrencilerinden. Sayfa yenilenince örnek varsayılan kadroya döner; görmek için 100 öğrencilik örneği aç.`}
        action={<Button onClick={() => dispatch({ type: "coach/scale", scale: "large" })}>100 öğrencilik örneği aç</Button>}
      />
    );
  }
  if (!s || !row || !row.rel) {
    return (
      <EmptyState
        icon={<EyeOff />}
        titleAs="h1"
        title="Bu öğrenciyi göremiyorsun"
        description="Öğrenci listende değil ya da ilişki sona ermiş olabilir."
        action={
          <Button asChild variant="secondary">
            <Link href="/koc">Öğrencilere dön</Link>
          </Button>
        }
      />
    );
  }
  const scopes = row.rel.scopes;

  return (
    <div>
      <Suspense fallback={null}>
        <TabFromUrl onTab={setTab} />
      </Suspense>
      <Link href="/koc" className="-ml-1 mb-3 inline-flex h-8 items-center gap-1 rounded-md pl-0.5 pr-2 text-meta font-medium text-fg-muted hover:bg-hover hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Öğrenciler
      </Link>
      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Avatar name={s.name} size="lg" tone="student" />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">{s.name}</h1>
            <p className="text-sm text-fg-secondary">
              {subLine(row)} · {s.targets.join(", ")} · {s.targetYear} YKS
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {s.minor ? <Badge tone="neutral" size="sm">18 yaş altı</Badge> : null}
              {row.active ? <Badge tone="success" size="sm">Etkin ilişki</Badge> : <Badge tone="warning" size="sm" icon={<ShieldQuestion />}>Veli onayı bekleniyor</Badge>}
              {row.rel?.origin === "auto" ? <Badge tone="neutral" size="sm">Sistem atadı</Badge> : null}
              <span className="text-xs text-fg-muted">Son etkinlik: {relativeTime(s.lastActivity)}</span>
            </div>
          </div>
        </div>
        {row.active ? (
          <div className="flex gap-2">
            {row.thread && scopes.messages === "on" ? (
              <Button asChild variant="secondary">
                <Link href={`/koc/mesajlar/${row.thread.id}`}>
                  <MessageCircle aria-hidden /> Mesaj
                </Link>
              </Button>
            ) : null}
            {scopes["plans.manage"] === "on" ? (
              <Button onClick={() => setTab("plan")}>
                <CalendarPlus aria-hidden /> Planla
              </Button>
            ) : null}
          </div>
        ) : null}
      </header>

      {!row.active ? (
        <Banner tone="warning" title="İlişki henüz etkin değil" className="mb-5">
          {row.rel?.origin === "auto"
            ? "Öğrenci koç istedi ve “Öğrenci arıyorum” açık olduğu için sistem seni atadı; 18 yaşından küçük olduğu için velisinin de onaylaması gerekiyor."
            : "Öğrenci daveti kabul etti; 18 yaşından küçük olduğu için velisinin de onaylaması gerekiyor."}{" "}
          Onaylanana kadar plan, ilerleme ve deneme verilerini göremezsin.
        </Banner>
      ) : null}

      <Tabs value={row.active ? tab : "kapsam"} onValueChange={(v) => setTab(v as DetailTab)}>
        <TabsList className="scrollbar-none -mx-4 scroll-px-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label="Öğrenci bölümleri">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} disabled={!row.active && t.value !== "kapsam"}>
              {t.label}
              {t.value === "mesajlar" && row.unread ? <span className="num ml-1.5 rounded-full bg-primary px-1.5 text-caption text-on-primary">{row.unread}</span> : null}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="pt-5">
          <TabsContent value="ozet">
            <SummaryTab id={id} onTab={setTab} />
          </TabsContent>
          <TabsContent value="plan">{scopes["plans.manage"] === "on" ? <PlanEditor id={id} name={s.name} progress={scopes["progress.read"] === "on"} /> : <Locked scope="plans.manage" />}</TabsContent>
          <TabsContent value="denemeler">{scopes["exams.read"] === "on" ? <ExamsTab id={id} canWrite={scopes["exams.write"] === "on"} pendingWrite={scopes["exams.write"] === "pending_guardian"} /> : <Locked scope="exams.read" />}</TabsContent>
          <TabsContent value="notlar">
            <NotesTab id={id} />
          </TabsContent>
          <TabsContent value="mesajlar">{scopes.messages === "on" ? <MessagesTab id={id} /> : <Locked scope="messages" />}</TabsContent>
          <TabsContent value="kapsam">
            <ScopeTab id={id} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

function Locked({ scope }: { scope: keyof typeof SCOPE_META }) {
  return (
    <div className="rounded-card border border-dashed border-line">
      <EmptyState icon={<Lock />} title={`${SCOPE_META[scope].label} paylaşılmıyor`} description="Öğrenci bu bilgiyi seninle paylaşmayı seçmedi. Paylaşımı yalnızca öğrenci açabilir; istersen mesajla nedenini anlatabilirsin." />
    </div>
  );
}

/* ---------------- Özet ---------------- */

function SummaryTab({ id, onTab }: { id: string; onTab: (t: DetailTab) => void }) {
  const { state } = useStore();
  const s = findStudent(id)!;
  const row = buildRow(state, s);
  const scopes = row.rel!.scopes;
  if (!row.active) return null;
  const week = tasksInWeek(state, id, CURRENT_WEEK);
  const soFar = dueSoFar(week);
  const history = [...s.weekHistory.map((w) => w.completion), completionRatio(soFar)];
  const reflections = scopes["reflections.read"] === "on" ? state.reflections.filter(() => id === "elif") : [];
  const note = state.notes.filter((n) => n.studentId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const tyt = examSummary(state, id, "TYT");
  const ayt = examSummary(state, id, "AYT");
  const recentExams = row.canExams ? [...examsOf(state, id)].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5) : [];
  const msgs = scopes.messages === "on" ? (row.thread?.messages.slice(-2) ?? []) : [];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-5">
        {row.flags.length ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-meta font-medium text-fg-secondary">Dikkat:</span>
            {row.flags.map((f) => (
              <FlagChip key={f.kind} flag={f} />
            ))}
          </div>
        ) : null}

        {/* Akademik özet: dört sayı; paylaşılmayan değer "Kapalı" olarak görünür, boş bırakılmaz */}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line-subtle bg-line-subtle sm:grid-cols-4" aria-label="Akademik özet">
          <Kpi label="Bu hafta tamamlama" value={row.canProgress ? formatPercent(completionRatio(soFar)) : null} sub={row.canProgress ? `${doneCount(soFar)}/${soFar.length} görev` : undefined} />
          <Kpi label="Son TYT neti" value={row.canExams ? (tyt.lastNet !== null ? formatNet(tyt.lastNet) : "—") : null} sub={row.canExams ? <DeltaText delta={row.delta} /> : undefined} />
          <Kpi label="Son AYT neti" value={row.canExams ? (ayt.lastNet !== null ? formatNet(ayt.lastNet) : "—") : null} sub={row.canExams && ayt.last ? formatDayMonthShort(ayt.last.date) : undefined} />
          <Kpi label="Bu hafta çalışma" value={row.canProgress ? formatDuration(studyMinutes(week)) : null} sub={row.canProgress ? `${formatInt(solvedQuestions(week))} soru` : undefined} />
        </dl>

        <Card>
          <CardHeader
            title="Bu hafta"
            description={`${formatDayMonth(CURRENT_WEEK)} – ${formatDayMonth(addDays(CURRENT_WEEK, 6))}`}
            action={
              scopes["plans.manage"] === "on" ? (
                <Button size="sm" variant="ghost" onClick={() => onTab("plan")}>
                  Planı aç <ArrowRight aria-hidden />
                </Button>
              ) : null
            }
          />
          <CardBody className="space-y-4">
            {row.canProgress ? (
              <WeekBars days={buildDayBars(week, CURRENT_WEEK, DEMO_TODAY)} caption={`${s.name} bu hafta günlük görev tamamlama`} />
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-fg-muted">
                <Lock className="size-4" aria-hidden /> İlerleme paylaşımı kapalı.
              </p>
            )}
          </CardBody>
        </Card>

        {row.canExams ? (
          <NetProgressCard studentId={id} allLink={null} headingLevel={2} emptyDescription="Öğrenci ilk denemesini girdiğinde (ya da sen girdiğinde) net gelişimi burada görünür." />
        ) : (
          <Card>
            <CardHeader title="Net gelişimi" icon={<Lock />} />
            <CardBody>
              <p className="text-sm text-fg-muted">Öğrenci deneme sonuçlarını seninle paylaşmıyor. Paylaşımı yalnızca öğrenci açabilir.</p>
            </CardBody>
          </Card>
        )}

        {row.canExams && recentExams.length ? (
          <Card>
            <CardHeader
              title="Deneme geçmişi"
              description="Son 5 deneme, yeniden eskiye"
              action={
                <Button size="sm" variant="ghost" onClick={() => onTab("denemeler")}>
                  Tümü <ArrowRight aria-hidden />
                </Button>
              }
            />
            <ul className="divide-y divide-line-subtle border-t border-line-subtle">
              {recentExams.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-2.5 text-meta sm:px-5">
                  <Badge tone={e.type === "TYT" ? "primary" : "info"} size="sm">
                    {e.type}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate text-fg">{e.name}</span>
                  <span className="shrink-0 text-fg-muted">{formatDayMonthShort(e.date)}</span>
                  <span className="num w-14 shrink-0 text-right font-semibold text-fg">{formatNet(totalNet(e.sections))}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        <Card>
          <CardHeader title="Haftalık tamamlama eğilimi" description="Son 7 hafta (bu hafta dahil, bugüne kadar)" />
          <CardBody className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            {row.canProgress ? (
              <>
                <ol className="flex items-end gap-2" aria-label="Haftalık tamamlama oranları">
                  {history.map((v, i) => (
                    <li key={i} className="flex flex-col items-center gap-1">
                      <span className="num text-caption text-fg-muted">{Math.round(v * 100)}</span>
                      <span className={cn("block w-6 rounded-bar", i === history.length - 1 ? "bg-chart-1" : "bg-chart-muted")} style={{ height: Math.max(4, v * 64) }} aria-hidden />
                      <span className="sr-only">
                        {i === history.length - 1 ? "Bu hafta" : `${history.length - 1 - i} hafta önce`}: %{Math.round(v * 100)}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="text-meta text-fg-muted sm:max-w-44 sm:text-right">Değerler yüzde; son çubuk bu hafta.</p>
              </>
            ) : (
              <p className="text-sm text-fg-muted">İlerleme paylaşımı kapalı.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Gün sonu notları" icon={scopes["reflections.read"] === "on" ? <Eye /> : <EyeOff />} />
          <CardBody>
            {scopes["reflections.read"] !== "on" ? (
              <p className="text-sm text-fg-muted">Öğrenci gün sonu notlarını paylaşmıyor. Bu varsayılan ayardır.</p>
            ) : reflections.length === 0 ? (
              <p className="text-sm text-fg-muted">Bu hafta not yok.</p>
            ) : (
              <ul className="space-y-2">
                {reflections.map((r) => (
                  <li key={r.date} className="text-sm text-fg">
                    <span className="text-fg-muted">{formatWeekday(r.date)}:</span> enerji {r.energy}/5 — {r.note}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-5" aria-label="Paylaşım, mesajlar ve notlar">
        <VisibilityCard scopes={scopes} onTab={onTab} />

        <Card>
          <CardHeader title="Son mesajlar" level={3} icon={<MessageCircle />} />
          <CardBody>
            {scopes.messages !== "on" ? (
              <p className="flex items-center gap-1.5 text-sm text-fg-muted">
                <Lock className="size-4" aria-hidden /> Mesajlaşma kapalı.
              </p>
            ) : msgs.length === 0 ? (
              <p className="text-sm text-fg-muted">Henüz mesaj yok.</p>
            ) : (
              <ul className="space-y-2.5">
                {msgs.map((m) => (
                  <li key={m.id} className="text-meta">
                    <p className="text-xs text-fg-muted">
                      {m.from === "coach" ? "Sen" : s.name.split(" ")[0]} · {relativeTime(m.at)}
                    </p>
                    <p className="line-clamp-2 text-fg">{m.text}</p>
                  </li>
                ))}
              </ul>
            )}
            {scopes.messages === "on" && row.thread ? (
              <Link href={`/koc/mesajlar/${row.thread.id}`} className="mt-3 inline-flex items-center gap-1 text-meta font-medium text-link hover:underline">
                Sohbeti aç{row.unread ? ` (${row.unread} okunmamış)` : ""} <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Son not" level={3} icon={<NotebookPen />} />
          <CardBody>
            {note ? (
              <>
                <p className="text-sm leading-relaxed text-fg">{note.text}</p>
                <p className="mt-2 text-xs text-fg-muted">
                  {note.visibility === "shared" ? "Öğrenciyle paylaşıldı" : "Yalnızca koç"} · {formatDayMonth(note.createdAt)}
                </p>
              </>
            ) : (
              <p className="text-sm text-fg-muted">Henüz not yok.</p>
            )}
            <button type="button" onClick={() => onTab("notlar")} className="mt-3 inline-flex items-center gap-1 text-meta font-medium text-link hover:underline">
              Tüm notlar <ArrowRight className="size-3.5" aria-hidden />
            </button>
          </CardBody>
        </Card>
      </aside>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string | null; sub?: ReactNode }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-meta text-fg-muted">{label}</dt>
      <dd className="mt-1">
        {value === null ? (
          <span className="inline-flex items-center gap-1 text-sm text-fg-muted">
            <Lock className="size-3.5" aria-hidden /> Kapalı<span className="sr-only"> (öğrenci paylaşmıyor)</span>
          </span>
        ) : (
          <span className="num block text-xl font-semibold text-fg">{value}</span>
        )}
        {value !== null && sub ? <span className="mt-0.5 block text-xs text-fg-muted">{sub}</span> : null}
      </dd>
    </div>
  );
}

/**
 * Görebildiklerin / görmediklerin: kapsamlardan türetilir. Ayrıca kapsamdan bağımsız olarak koça hiç
 * gösterilmeyen veriler listelenir. Prototipte bu yalnızca görünüm; gerçek erişim denetimi yoktur.
 */
function VisibilityCard({ scopes, onTab }: { scopes: Record<ScopeKey, ScopeState>; onTab: (t: DetailTab) => void }) {
  const on = SCOPE_ORDER.filter((k) => scopes[k] === "on");
  const off = SCOPE_ORDER.filter((k) => scopes[k] !== "on");
  return (
    <Card>
      <CardHeader title="Paylaşım kapsamı" level={3} icon={<Eye />} description="Öğrenci belirler; sen yalnızca isteyebilirsin." />
      <CardBody className="space-y-4 text-meta">
        <div>
          <h4 className="mb-1.5 font-medium text-fg">Görebildiklerin</h4>
          <ul className="space-y-1">
            {on.map((k) => (
              <li key={k} className="flex items-start gap-2 text-fg-secondary">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                {SCOPE_META[k].label}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-1.5 font-medium text-fg">Görmediğin bilgiler</h4>
          <ul className="space-y-1">
            {off.map((k) => (
              <li key={k} className="flex items-start gap-2 text-fg-secondary">
                <EyeOff className="mt-0.5 size-3.5 shrink-0 text-fg-muted" aria-hidden />
                <span>
                  {SCOPE_META[k].label}
                  <span className="text-fg-muted"> · {scopes[k] === "pending_guardian" ? "veli onayı bekliyor" : SCOPE_META[k].unavailable ? "kullanılamıyor" : "kapalı"}</span>
                </span>
              </li>
            ))}
            <li className="flex items-start gap-2 text-fg-secondary">
              <EyeOff className="mt-0.5 size-3.5 shrink-0 text-fg-muted" aria-hidden />
              <span>
                Öğrencinin yapay zekâ yardımcısıyla konuşmaları<span className="text-fg-muted"> · yalnızca öğrenci görür</span>
              </span>
            </li>
            <li className="flex items-start gap-2 text-fg-secondary">
              <EyeOff className="mt-0.5 size-3.5 shrink-0 text-fg-muted" aria-hidden />
              <span>
                Başka koçlarla yazışmaları<span className="text-fg-muted"> · sohbetler katılımcıya özeldir</span>
              </span>
            </li>
          </ul>
        </div>
        <button type="button" onClick={() => onTab("kapsam")} className="inline-flex items-center gap-1 font-medium text-link hover:underline">
          Kapsam ayrıntısı <ArrowRight className="size-3.5" aria-hidden />
        </button>
      </CardBody>
    </Card>
  );
}

/* ---------------- Plan düzenleyici ---------------- */

function PlanEditor({ id, name, progress }: { id: string; name: string; progress: boolean }) {
  const { state, dispatch, nextId } = useStore();
  const toast = useToast();
  const [week, setWeek] = useState<"this" | "next">("next");
  const start = week === "this" ? CURRENT_WEEK : addDays(CURRENT_WEEK, 7);
  const days = weekDays(start);
  // Plandan kaldırılan görevler planda yer almaz; öğrencinin kaydı korunur ve haftanın altındaki listede görünür.
  const tasks = state.tasks.filter((t) => t.studentId === id && !t.removedAt && t.date >= start && t.date <= days[6]!).sort((a, b) => a.date.localeCompare(b.date));
  const removed = removedTasks(state, id, start);
  const removal = useCoachTaskRemoval(name);
  const drafts = tasks.filter((t) => t.draft);
  const needsReview = drafts.filter((t) => t.review?.length).length;
  const assignable = drafts.length - needsReview;
  const [view, setView] = useState<"gunler" | "tablo">("gunler");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formDay, setFormDay] = useState(days[0]!);
  const [editing, setEditing] = useState<Task | null>(null);
  const [tplOpen, setTplOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  // Görev ayrıntısı: kartın tamamı (ya da tablodaki satır) açar. Görev depodan okunur; silinince panel kendiliğinden kapanır.
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = detailId ? (state.tasks.find((t) => t.id === detailId) ?? null) : null;
  const selectableDays = days.filter((d) => d >= DEMO_TODAY);
  // Geçmiş bir günde bekleyen görevi düzenlerken kendi günü de seçeneklerde kalır.
  const formDays = editing && !selectableDays.includes(editing.date) ? [editing.date, ...selectableDays] : selectableDays.length ? selectableDays : days;
  const openEdit = (t: Task) => {
    setDetailId(null);
    setEditing(t);
    setFormDay(t.date);
    setFormOpen(true);
  };

  const copyPrevious = () => {
    const prevStart = addDays(start, -7);
    const prev = state.tasks.filter((t) => t.studentId === id && t.date >= prevStart && t.date < start && !t.draft && !t.removedAt);
    if (!prev.length) {
      toast({ title: "Önceki haftada kopyalanacak görev yok", tone: "warning" });
      return;
    }
    const copies: Task[] = prev
      .filter((t) => addDays(t.date, 7) >= DEMO_TODAY)
      .map((t) => ({ id: nextId("t"), studentId: id, date: addDays(t.date, 7), subject: t.subject, type: t.type, title: t.title, topic: t.topic, description: t.description, targetQuestions: t.targetQuestions, targetMinutes: t.targetMinutes, status: "bekliyor", source: "coach", draft: true }));
    dispatch({ type: "task/addMany", tasks: copies });
    toast({ title: `${copies.length} görev taslak olarak eklendi`, description: "Atayana kadar öğrenci görmez.", tone: "success" });
  };

  const applyTemplate = (tpl: Template) => {
    const list: Task[] = tpl.tasks
      .map((tt) => ({ tt, date: days[tt.day]! }))
      .filter(({ date }) => date >= DEMO_TODAY)
      .map(({ tt, date }) => ({ id: nextId("t"), studentId: id, date, subject: tt.subject, type: tt.type, topic: tt.topic, targetQuestions: tt.targetQuestions, targetMinutes: tt.targetMinutes, status: "bekliyor", source: "coach", draft: true }));
    dispatch({ type: "task/addMany", tasks: list });
    setTplOpen(false);
    toast({ title: `“${tpl.name}” uygulandı`, description: `${list.length} taslak görev eklendi${list.length < tpl.tasks.length ? " (geçmiş günler atlandı)" : ""}.`, tone: "success" });
  };

  const exportWeek = async () => {
    const n = await downloadWeekXlsx(tasks, name, start);
    if (n) toast({ title: "Excel dosyası indirildi", description: `${n} görev aktarıldı. Dosyayı düzenleyip “Dosyadan yükle” ile geri yükleyebilirsin.`, tone: "success" });
    else toast({ title: "Bu haftada aktarılacak koç görevi yok", tone: "warning" });
  };

  // Dosyadan yüklenen görevler başka haftaya düştüyse o hafta açılır.
  const onImported = (dates: string[]) => {
    const other = week === "this" ? addDays(CURRENT_WEEK, 7) : CURRENT_WEEK;
    const inCurrent = dates.some((d) => d >= start && d <= days[6]!);
    const inOther = dates.some((d) => d >= other && d <= addDays(other, 6));
    if (!inCurrent && inOther) setWeek(week === "this" ? "next" : "this");
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Hafta"
            value={week}
            onValueChange={setWeek}
            options={[
              { value: "this", label: "Bu hafta" },
              { value: "next", label: `Gelecek hafta · ${formatDayMonthShort(addDays(CURRENT_WEEK, 7))}` },
            ]}
          />
          <Segmented
            label="Görünüm"
            value={view}
            onValueChange={setView}
            options={[
              { value: "gunler", label: "Günler" },
              { value: "tablo", label: "Tablo" },
            ]}
          />
          <Button
            size="sm"
            className="ml-auto"
            onClick={() => {
              setEditing(null);
              setFormDay(selectableDays[0] ?? days[0]!);
              setFormOpen(true);
            }}
            disabled={selectableDays.length === 0}
          >
            <Plus aria-hidden /> Görev ekle
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setTplOpen(true)}>
            <ClipboardCopy aria-hidden /> Şablondan uygula
          </Button>
          <Button variant="secondary" size="sm" onClick={copyPrevious}>
            <Copy aria-hidden /> Önceki haftayı kopyala
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setUploadOpen(true)} disabled={selectableDays.length === 0}>
            <FileUp aria-hidden /> Dosyadan yükle
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void exportWeek()}>
            <Download aria-hidden /> Excel’e aktar
          </Button>
        </div>
      </div>

      {drafts.length ? (
        <Banner
          tone={needsReview ? "warning" : "info"}
          title={`${drafts.length} taslak görev`}
          action={
            <Button size="sm" onClick={() => setAssignOpen(true)} disabled={!assignable}>
              <Send aria-hidden /> Öğrenciye ata
            </Button>
          }
        >
          {needsReview ? (
            <>
              {needsReview} taslakta seçim gerekiyor (dosyadan okunamayan ders, gün ya da sayı); düzeltilene kadar atanmaz.{" "}
            </>
          ) : null}
          Taslaklar yalnızca sende görünür. Atadığında {name} planında görür; görevlerin içeriğini yalnızca sen değiştirebilirsin, ilerlemeyi öğrenci işaretler.
        </Banner>
      ) : null}

      {view === "tablo" ? <WeekTable tasks={tasks} start={start} studentId={id} onOpenTask={(t) => setDetailId(t.id)} onRemoveTask={(t) => removal.ask(t)} /> : null}

      <div className={cn("grid gap-3 md:grid-cols-2 xl:grid-cols-4", view === "tablo" && "hidden")}>
        {days.map((d) => {
          const list = tasks.filter((t) => t.date === d);
          const past = d < DEMO_TODAY;
          return (
            <section key={d} aria-label={`${formatWeekday(d)} ${formatDayMonth(d)}`} className={cn("flex flex-col rounded-card border bg-surface", d === DEMO_TODAY ? "border-primary/50" : "border-line-subtle")}>
              <div className="flex items-center justify-between border-b border-line-subtle px-3 py-2">
                <p className="text-sm font-medium text-fg">
                  {formatWeekday(d)} <span className="font-normal text-fg-muted">{formatDayMonthShort(d)}</span>
                </p>
                {!past ? (
                  <IconButton
                    size="sm"
                    label={`${formatWeekday(d)} gününe görev ekle`}
                    icon={<Plus />}
                    onClick={() => {
                      setEditing(null);
                      setFormDay(d);
                      setFormOpen(true);
                    }}
                  />
                ) : null}
              </div>
              <ul className="flex-1 divide-y divide-line-subtle">
                {list.length === 0 ? <li className="px-3 py-3 text-meta text-fg-muted">{past ? "Görev yok" : "Boş gün"}</li> : null}
                {list.map((t) => (
                  // Kartın tamamı ayrıntıyı açar (görev adındaki düğme kartı kaplar); taslak düğmeleri onun üstünde durur.
                  <li key={t.id} className="group relative flex items-start gap-2 px-3 py-2.5 transition-colors hover:bg-subtle">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SubjectChip id={t.subject} />
                        {t.review?.length ? (
                          <Badge tone="warning" size="sm">
                            Seçim gerekiyor
                          </Badge>
                        ) : t.draft ? (
                          <Badge tone="info" size="sm">
                            Taslak
                          </Badge>
                        ) : t.source === "self" ? (
                          <Badge tone="outline" size="sm">
                            Öğrencinin
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-fg">
                        <button
                          type="button"
                          data-gorev-ac
                          aria-label={`${taskName(t) || "Konu yazılmamış"}, ayrıntıları aç`}
                          onClick={() => setDetailId(t.id)}
                          className="rounded-sm text-left after:absolute after:inset-0"
                        >
                          {taskName(t) || "Konu yazılmamış"}
                        </button>
                      </p>
                      {t.title ? <p className="text-xs text-fg-secondary">{t.topic}</p> : null}
                      <p className="text-xs text-fg-muted">
                        {taskMeta(t)} · <span className={cn(t.status === "tamamlandi" && "text-success", t.status === "atlandi" && "text-danger")}>{STATUS_LABEL[t.status]}</span>
                      </p>
                      {t.review?.map((r) => (
                        <p key={r} className="mt-0.5 flex items-start gap-1 text-xs text-fg-secondary">
                          <TriangleAlert className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
                          {r}
                        </p>
                      ))}
                    </div>
                    {t.draft ? (
                      <div className="relative z-10 flex">
                        <IconButton
                          size="sm"
                          className="max-sm:size-control-lg"
                          label={t.review?.length ? "Taslağı düzelt" : "Taslağı düzenle"}
                          icon={<Pencil />}
                          onClick={() => openEdit(t)}
                        />
                        <IconButton size="sm" className="max-sm:size-control-lg" label="Taslağı sil" icon={<Trash2 />} onClick={() => removal.ask(t)} />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {removed.length ? (
        <section aria-labelledby="plandan-kaldirilanlar" className="rounded-card border border-line-subtle bg-surface">
          <div className="px-4 pt-3">
            <h3 id="plandan-kaldirilanlar" className="text-sm font-semibold text-fg">
              Plandan kaldırılanlar
            </h3>
            <p className="text-meta text-fg-muted">Öğrencinin girdiği kayıtlar korunur; bu görevler haftalık sayılara katılmaz. Açıp plana geri alabilirsin.</p>
          </div>
          <ul className="mt-2 divide-y divide-line-subtle border-t border-line-subtle">
            {removed.map((t) => (
              <li key={t.id} className="relative flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors hover:bg-subtle">
                <SubjectChip id={t.subject} />
                <button type="button" data-gorev-ac aria-label={`${taskName(t) || "Konu yazılmamış"}, ayrıntıları aç`} onClick={() => setDetailId(t.id)} className="min-w-0 rounded-sm text-left text-sm text-fg after:absolute after:inset-0">
                  {taskName(t) || "Konu yazılmamış"}
                </button>
                <span className="text-xs text-fg-muted">
                  {formatWeekday(t.date)} {formatDayMonthShort(t.date)}
                </span>
                <span className="text-xs text-fg-secondary">{STATUS_LABEL[t.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <TaskForm open={formOpen} onOpenChange={setFormOpen} initial={editing} studentId={id} days={formDays} defaultDay={formDay} mode="coach" />
      {removal.dialog}

      <CoachTaskSheet task={detail} open={!!detail} onOpenChange={(v) => !v && setDetailId(null)} onEdit={openEdit} studentName={name} progress={progress} />

      <ProgramUploadDialog key={id} open={uploadOpen} onOpenChange={setUploadOpen} studentId={id} name={name} start={start} onImported={onImported} />

      <Dialog open={tplOpen} onOpenChange={setTplOpen}>
        <DialogContent title="Şablondan uygula" description="Şablondaki görevler seçili haftaya taslak olarak eklenir. Geçmiş günler atlanır." size="lg">
          <ul className="space-y-2">
            {state.templates.map((tpl) => (
              <li key={tpl.id} className="flex flex-col gap-2 rounded-lg border border-line-subtle p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium text-fg">
                    {tpl.name}
                    <Badge tone={tpl.owner === "org" ? "org" : "coach"} size="sm">
                      {tpl.owner === "org" ? "Kurum" : "Benim"}
                    </Badge>
                  </p>
                  <p className="text-meta text-fg-muted">
                    {tpl.audience} · {tpl.tasks.length} görev
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => applyTemplate(tpl)}>
                  Uygula
                </Button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent
          size="sm"
          title={`${assignable} görevi ata`}
          description={`${name} bu görevleri planında görecek ve bildirim alacak (prototip: bildirim gönderilmez).${needsReview ? ` Seçim bekleyen ${needsReview} taslak atanmaz.` : ""}`}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary">Vazgeç</Button>
              </DialogClose>
              <Button
                onClick={() => {
                  dispatch({ type: "task/assignDrafts", studentId: id });
                  setAssignOpen(false);
                  toast({ title: "Plan atandı", description: `${assignable} görev ${name} planına eklendi.`, tone: "success" });
                }}
              >
                Ata
              </Button>
            </>
          }
        />
      </Dialog>
    </div>
  );
}

/* ---------------- Denemeler ---------------- */

function ExamsTab({ id, canWrite, pendingWrite }: { id: string; canWrite: boolean; pendingWrite: boolean }) {
  const [type, setType] = useState<ExamType>("TYT");
  const [open, setOpen] = useState<ExamResult | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Segmented
          label="Deneme türü"
          value={type}
          onValueChange={setType}
          options={[
            { value: "TYT", label: "TYT" },
            { value: "AYT", label: "AYT" },
            { value: "YDT", label: "YDT" },
          ]}
        />
        <div className="flex items-center gap-2 sm:ml-auto">
          {pendingWrite ? <span className="text-meta text-fg-muted">Deneme girme izni veli onayı bekliyor</span> : !canWrite ? <span className="text-meta text-fg-muted">Deneme girme izni kapalı</span> : null}
          <Button size="sm" variant="secondary" disabled={!canWrite} onClick={() => setFormOpen(true)}>
            <Plus aria-hidden /> Deneme gir
          </Button>
        </div>
      </div>
      <ExamTypePanel type={type} studentId={id} onOpen={setOpen} />
      <ExamDetailSheet exam={open} onOpenChange={(v) => !v && setOpen(null)} canDelete={false} readOnlyNote="Deneme kayıtları öğrenciye aittir; koç silemez." />
      {canWrite ? <ExamForm open={formOpen} onOpenChange={setFormOpen} defaultType={type} studentId={id} enteredBy="coach" onSaved={(e) => setType(e.type)} /> : null}
    </div>
  );
}

/* ---------------- Notlar ---------------- */

function NotesTab({ id }: { id: string }) {
  const { state, dispatch, nextId } = useStore();
  const toast = useToast();
  const [text, setText] = useState("");
  const [vis, setVis] = useState<"shared" | "private">("shared");
  const [err, setErr] = useState<string | null>(null);
  const notes = state.notes.filter((n) => n.studentId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Section title="Notlar" description="Paylaşılan notları öğrenci görür; özel notlar yalnızca sende ve kurum ayarına göre yöneticilerde görünür.">
        {notes.length === 0 ? (
          <div className="rounded-card border border-dashed border-line">
            <EmptyState compact icon={<NotebookPen />} title="Henüz not yok" description="Haftalık değerlendirmeni yazarak başlayabilirsin." />
          </div>
        ) : (
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.id} className="rounded-card border border-line-subtle bg-surface p-4">
                <div className="mb-2 flex items-center gap-2">
                  <Badge tone={n.visibility === "shared" ? "primary" : "neutral"} size="sm" icon={n.visibility === "shared" ? <Eye /> : <EyeOff />}>
                    {n.visibility === "shared" ? "Öğrenciyle paylaşıldı" : "Özel"}
                  </Badge>
                  <span className="text-xs text-fg-muted">
                    {formatDayMonth(n.createdAt)} {formatTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-fg">{n.text}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Card as="div" className="h-fit">
        <CardHeader title="Yeni not" level={3} />
        <CardBody>
          <form
            noValidate
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim().length < 3) return setErr("Notu yaz (en az 3 karakter).");
              dispatch({ type: "note/add", note: { id: nextId("n"), studentId: id, weekStart: CURRENT_WEEK, text: text.trim(), visibility: vis, createdAt: new Date().toISOString() } });
              setText("");
              toast({ title: vis === "shared" ? "Not paylaşıldı" : "Özel not kaydedildi", tone: "success" });
            }}
          >
            <label htmlFor="yeni-not" className="sr-only">
              Not
            </label>
            <Textarea id="yeni-not" value={text} maxLength={1000} onChange={(e) => {
                setText(e.target.value);
                setErr(null);
              }} aria-invalid={err ? true : undefined} aria-describedby={err ? "not-hata" : undefined} placeholder="Bu haftanın değerlendirmesi…" />
            {err ? (
              <p id="not-hata" className="text-meta text-danger">
                {err}
              </p>
            ) : null}
            <RadioCards<"shared" | "private">
              label="Görünürlük"
              value={vis}
              onValueChange={setVis}
              columns="grid-cols-1"
              options={[
                { value: "shared", label: "Öğrenciyle paylaş", description: "Öğrencinin “Koç notları” sayfasında görünür." },
                { value: "private", label: "Özel", description: "Öğrenci görmez." },
              ]}
            />
            <p className="text-xs text-fg-muted">
              <OpenDecision code="Q-09" note="Özel notların öğrenciye ve kurum yöneticilerine görünürlüğü ile saklama süresi açık karardır." />
            </p>
            <Button type="submit" className="w-full">
              Kaydet
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}

/* ---------------- Mesajlar ---------------- */

function MessagesTab({ id }: { id: string }) {
  const { state } = useStore();
  const thread = state.threads.find((t) => t.studentId === id && t.coachId === COACH_ID);
  const last = thread?.messages.slice(-3) ?? [];
  return (
    <div className="max-w-2xl space-y-3">
      {last.length === 0 ? (
        <p className="text-sm text-fg-muted">Henüz mesaj yok.</p>
      ) : (
        <ul className="space-y-2">
          {last.map((m) => (
            <li key={m.id} className={cn("rounded-xl px-3.5 py-2.5 text-sm", m.from === "coach" ? "ml-8 bg-primary text-on-primary" : "mr-8 border border-line-subtle bg-subtle text-fg")}>
              <span className="sr-only">{m.from === "coach" ? "Sen: " : "Öğrenci: "}</span>
              {m.text}
              <span className={cn("mt-1 block text-caption", m.from === "coach" ? "text-on-primary/80" : "text-fg-muted")}>{relativeTime(m.at)}</span>
            </li>
          ))}
        </ul>
      )}
      {thread ? (
        <Button asChild>
          <Link href={`/koc/mesajlar/${thread.id}`}>
            <MessageCircle aria-hidden /> Sohbeti aç
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

/* ---------------- Kapsam ---------------- */

function ScopeTab({ id }: { id: string }) {
  const { state } = useStore();
  const toast = useToast();
  const rel = state.relationships.find((r) => r.studentId === id && r.coachId === COACH_ID && r.status !== "ended");
  if (!rel) return null;
  return (
    <div className="max-w-3xl space-y-4">
      <p className="text-sm text-fg-secondary">Paylaşım kapsamını öğrenci belirler. Daraltma anında geçerli olur; genişletme öğrencinin (18 yaş altındaysa velisinin de) onayını gerektirir.</p>
      <ul className="divide-y divide-line-subtle overflow-hidden rounded-card border border-line-subtle bg-surface">
        {SCOPE_ORDER.map((k) => {
          const v = rel.scopes[k];
          const meta = SCOPE_META[k];
          return (
            <li key={k} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg">{meta.label}</p>
                <p className="text-meta text-fg-muted">{meta.coach}</p>
              </div>
              <div className="flex items-center gap-2">
                {v === "on" ? (
                  <Badge tone="success" size="sm">
                    Açık
                  </Badge>
                ) : v === "pending_guardian" ? (
                  <Badge tone="warning" size="sm">
                    Veli onayı bekliyor
                  </Badge>
                ) : (
                  <Badge tone="neutral" size="sm">
                    Kapalı
                  </Badge>
                )}
                {v === "off" && !meta.unavailable && rel.status === "active" ? (
                  <Button size="sm" variant="ghost" onClick={() => toast({ title: "İstek hazırlandı (prototip)", description: `Öğrenciye “${meta.label}” paylaşımı için istek gönderilmiş gibi davranıldı. Hiçbir şey gönderilmedi.`, tone: "info" })}>
                    İste
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-meta text-fg-muted">Prototipte kapsamlar yalnızca görünümü değiştirir; gerçek bir erişim denetimi yoktur.</p>
    </div>
  );
}
