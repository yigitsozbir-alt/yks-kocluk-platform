import { DEMO_TODAY, daysSince, newestFirst, weekStart, addDays } from "@/lib/dates";
import { EXAM_SECTIONS, calcNet, isBranch, totalNet, type ExamSection } from "@/data/exam-defs";
import type { RosterEntry } from "@/data/roster";
import type { AuditEvent, CoachNote, ExamCoverage, ExamResult, ExamType, Invitation, Task, Thread } from "@/data/types";
import { can, examsFrom, type Actor } from "./access";
import type { AccountCtx, ConsentRecord, State } from "./reducer";
import { hasStudentRecord } from "./task-guard";

export const CURRENT_WEEK = weekStart(DEMO_TODAY);

/*
 * Görevlerin iki ayrı kapsamı vardır (kullanıcı kararı, 17.12.2026). İkisi birbirinin yerine kullanılmaz.
 *
 * 1) ETKİN PLAN: studentTasks, tasksOnDay, tasksInWeek. Koçun plandan kaldırdığı görev (removedAt) burada yoktur.
 *    Haftalık plan, görev sayısı, tamamlama oranı, soru ve süre toplamları yalnızca bu kapsamdan hesaplanır.
 * 2) ÇALIŞMA KAYDI: workRecords. Öğrencinin gerçekten girdiği işaret, sonuç, süre ve not. Görev sonradan plandan
 *    kaldırılsa da kayıt buradadır ve hiçbir alanı değişmez. Genel çalışma geçmişi ya da toplam emek raporu
 *    yazılırsa bu kapsamı kullanır; etkin planın sayıları bu kapsamdan hesaplanmaz.
 *
 * removedTasks ekrandaki "Plandan kaldırılanlar" listesidir: bir haftada kaldırılan görevler, kayıtlarıyla.
 * Toplayıcılar (doneCount, studyMinutes, solvedQuestions, plannedMinutes) kapsam bilmez; hangi liste verilirse onu toplar.
 */

/** ETKİN PLAN: öğrencinin plandaki görevleri. Koçun plandan kaldırdığı görevler plana ve haftalık sayılara girmez. */
export function studentTasks(state: State, studentId: string, opts: { includeDrafts?: boolean } = {}): Task[] {
  return state.tasks.filter((t) => t.studentId === studentId && !t.removedAt && (opts.includeDrafts || !t.draft));
}

/** Koçun haftada plandan kaldırdığı görevler: öğrencinin kaydı korunur ve bu listede görünür. */
export function removedTasks(state: State, studentId: string, start: string): Task[] {
  const end = addDays(start, 6);
  return state.tasks.filter((t) => t.studentId === studentId && !!t.removedAt && t.date >= start && t.date <= end).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * ÇALIŞMA KAYDI: öğrencinin bir şey girdiği bütün görevler (işaret, sonuç, süre ya da not), tarih sırasıyla.
 * Plandan kaldırılan görevler DAHİLDİR; kaydı olmayan görevler ve taslaklar yoktur. Haftalık plan ve sayılar bunu
 * kullanmaz (bkz. yukarıdaki iki kapsam). Aralık verilirse yalnızca o günler (uçlar dahil).
 */
export function workRecords(state: State, studentId: string, range?: { start: string; end: string }): Task[] {
  return state.tasks
    .filter((t) => t.studentId === studentId && !t.draft && hasStudentRecord(t) && (!range || (t.date >= range.start && t.date <= range.end)))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** ETKİN PLAN: günün görevleri. */
export function tasksOnDay(state: State, studentId: string, day: string, opts: { includeDrafts?: boolean } = {}): Task[] {
  return studentTasks(state, studentId, opts).filter((t) => t.date === day);
}

/** ETKİN PLAN: haftanın görevleri. */
export function tasksInWeek(state: State, studentId: string, start: string, opts: { includeDrafts?: boolean } = {}): Task[] {
  const end = addDays(start, 6);
  return studentTasks(state, studentId, opts).filter((t) => t.date >= start && t.date <= end);
}

/** PROTOTİP KURALI: tamamlandı = 1, kısmen = 0,5, atlandı/bekliyor = 0. */
export function completionRatio(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const score = tasks.reduce((s, t) => s + (t.status === "tamamlandi" ? 1 : t.status === "kismen" ? 0.5 : 0), 0);
  return score / tasks.length;
}

export function doneCount(tasks: Task[]): number {
  return tasks.filter((t) => t.status === "tamamlandi").length;
}

export function studyMinutes(tasks: Task[]): number {
  return tasks.reduce((s, t) => s + (t.status === "tamamlandi" || t.status === "kismen" ? t.actualMinutes ?? t.targetMinutes : 0), 0);
}

export function plannedMinutes(tasks: Task[]): number {
  return tasks.reduce((s, t) => s + t.targetMinutes, 0);
}

export function solvedQuestions(tasks: Task[]): number {
  return tasks.reduce((s, t) => s + (t.result ? t.result.d + t.result.y : 0), 0);
}

/**
 * "Şu ana kadar" sayılan görevler: dünden önceki tüm görevler + bugünün işaretlenmiş olanları.
 * Bugün henüz bekleyen görevler oranı düşürmez (gün bitmeden öğrenciyi cezalandırmamak için).
 */
export function dueSoFar<T extends { date: string; status: string }>(tasks: T[]): T[] {
  return tasks.filter((t) => t.date < DEMO_TODAY || (t.date === DEMO_TODAY && t.status !== "bekliyor"));
}

/** Bir haftanın ilerlemesi. `done` ve `partial` yalnızca günü gelen görevlerden sayılır. */
export interface WeekProgress {
  total: number;
  due: number;
  done: number;
  partial: number;
  /** (done + partial × 0,5) ÷ due. null: günü gelen görev yok; ekran "—" yazar, ortalamaya katılmaz. */
  ratio: number | null;
}

/**
 * Haftalık yüzdenin tek tanımı; öğrenci, koç ve veli ekranları bunu kullanır. Bir haftanın plandaki görevlerini alır.
 * Geçmiş haftada bütün görevler sayılır; gelecek haftada günü gelen görev olmadığı için yüzde yoktur.
 */
export function weekProgress(weekTasks: Task[]): WeekProgress {
  const due = dueSoFar(weekTasks);
  return { total: weekTasks.length, due: due.length, done: doneCount(due), partial: due.filter((t) => t.status === "kismen").length, ratio: due.length ? completionRatio(due) : null };
}

const ONES = ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"];
const TENS = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"];

/** Yüzdenin yanındaki sayı: "6/7 görev, 1’i kısmen". Kısmen yapılanı söylemezse 6/7 ile %93 çelişkili görünürdü. */
export function progressLabel(p: WeekProgress): string {
  if (!p.due) return "Günü gelen görev yok";
  const suffix = ONES[p.partial % 10] || TENS[Math.floor(p.partial / 10) % 10] || "ü";
  return `${p.done}/${p.due} görev${p.partial ? `, ${p.partial}’${suffix} kısmen` : ""}`;
}

/** Bu haftanın yüzdesi (koç listesindeki ve veli özetindeki ölçü). null: günü gelen görev yok. */
export function weekCompletionSoFar(state: State, studentId: string): number | null {
  return weekProgress(tasksInWeek(state, studentId, CURRENT_WEEK)).ratio;
}

/**
 * Öğrencinin denemeleri, tarih sırasıyla. `coverage` verilmezse yalnızca tam denemeler gelir: net, ortalama, grafik ve
 * "Net düşüşü" hesapları tek dersin denemesini kendiliğinden dışarıda bırakır. Branş denemeleri açıkça istenir.
 */
export function examsOf(state: State, studentId: string, type?: ExamType, coverage: ExamCoverage = "tam"): ExamResult[] {
  return state.exams
    .filter((e) => e.studentId === studentId && (!type || e.type === type) && isBranch(e) === (coverage === "brans") && !state.deletedExams.includes(e.id))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Bakan kişinin görebildiği denemeler. Ekranlar denemeleri buradan alır; `examsOf` izin sormaz.
 * Koç, "ilişki öncesi denemeler" açık değilse yalnızca ilişkinin başladığı günden sonraki denemeleri görür.
 */
export function visibleExams(state: State, viewer: Actor, studentId: string, type?: ExamType, coverage?: ExamCoverage): ExamResult[] {
  if (!can(state, viewer, "exams.read", studentId)) return [];
  const from = examsFrom(state, viewer, studentId);
  const list = examsOf(state, studentId, type, coverage);
  return from === null ? list : list.filter((e) => e.date >= from);
}

export interface ExamSummary {
  last: ExamResult | null;
  lastNet: number | null;
  delta: number | null;
}

/** Son deneme, neti ve aynı türdeki bir önceki denemeye göre farkı. Liste tarih sırasıyla verilir. */
export function examSummary(list: ExamResult[]): ExamSummary {
  const last = list[list.length - 1] ?? null;
  if (!last) return { last: null, lastNet: null, delta: null };
  const prev = [...list].reverse().find((e) => e !== last && e.type === last.type);
  const lastNet = totalNet(last.sections);
  return { last, lastNet, delta: prev ? Math.round((lastNet - totalNet(prev.sections)) * 100) / 100 : null };
}

export function sectionNet(exam: ExamResult, key: string): number {
  const s = exam.sections[key];
  return s ? calcNet(s) : 0;
}

export interface BranchSummary {
  section: ExamSection;
  /** Eskiden yeniye. */
  exams: ExamResult[];
  last: number;
  best: number;
  avg3: number;
}

/** Bakan kişinin görebildiği branş denemeleri, derse göre. Her ders kendi içinde özetlenir; kaydı olmayan ders gelmez. */
export function branchSummary(state: State, viewer: Actor, studentId: string, type: ExamType): BranchSummary[] {
  const list = visibleExams(state, viewer, studentId, type, "brans");
  return EXAM_SECTIONS[type].flatMap((section) => {
    const exams = list.filter((e) => e.sections[section.key]);
    if (!exams.length) return [];
    const nets = exams.map((e) => sectionNet(e, section.key));
    const recent = nets.slice(-3);
    return [{ section, exams, last: nets[nets.length - 1]!, best: Math.max(...nets), avg3: recent.reduce((a, b) => a + b, 0) / recent.length }];
  });
}

export function unreadCount(thread: Thread, by: "student" | "coach"): number {
  const other = by === "student" ? "coach" : "student";
  return thread.messages.filter((m) => m.from === other && m.at > thread.readAt[by]).length;
}

/** Öğrencinin etkin koçuyla sohbeti (varsayılan koç: burak). */
export function threadFor(state: State, studentId: string, coachId = "burak"): Thread | undefined {
  return state.threads.find((t) => t.studentId === studentId && t.coachId === coachId);
}

/**
 * Deterministik dikkat işaretleri (PRD J7). Yapay zekâ veya tahmin yoktur; eşikler örnektir
 * ve üretimde koç/kurum tarafından ayarlanabilir olması önerilir [AÇIK KARAR].
 */
export const FLAG_RULES = {
  idleDays: 3,
  lowCompletion: 0.5,
  netDrop: 5,
  skipStreak: 3,
} as const;

export type FlagKind = "idle" | "lowCompletion" | "netDrop" | "skipStreak";
export interface Flag {
  kind: FlagKind;
  label: string;
  detail: string;
}

/** İşaretler yalnızca bakan kişinin görebildiği bilgiden türer: kapalı bir bilginin işareti, bilginin kendisini ele verirdi. */
export function riskFlags(state: State, viewer: Actor, s: Pick<RosterEntry, "id" | "lastActivity">): Flag[] {
  const flags: Flag[] = [];
  const progress = can(state, viewer, "progress.read", s.id);
  const idle = progress ? daysSince(s.lastActivity) : 0;
  if (idle >= FLAG_RULES.idleDays) flags.push({ kind: "idle", label: `${idle} gündür etkinlik yok`, detail: `Son etkinlik ${idle} gün önce. Eşik: ${FLAG_RULES.idleDays} gün.` });
  const week = progress ? dueSoFar(tasksInWeek(state, s.id, CURRENT_WEEK)) : [];
  const ratio = completionRatio(week);
  if (week.length >= 3 && ratio < FLAG_RULES.lowCompletion) flags.push({ kind: "lowCompletion", label: `Tamamlama %${Math.round(ratio * 100)}`, detail: `Bu hafta bugüne kadar planlanan görevlerin %${Math.round(ratio * 100)}'i tamamlandı. Eşik: %${FLAG_RULES.lowCompletion * 100}.` });
  const sum = examSummary(visibleExams(state, viewer, s.id));
  if (sum.delta !== null && sum.delta <= -FLAG_RULES.netDrop) flags.push({ kind: "netDrop", label: `Net düşüşü ${sum.delta.toLocaleString("tr-TR", { minimumFractionDigits: 2 }).replace("-", "−")}`, detail: `Son iki aynı tür denemede net ${Math.abs(sum.delta).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} düştü. Eşik: ${FLAG_RULES.netDrop}.` });
  const ordered = (progress ? studentTasks(state, s.id) : [])
    .filter((t) => t.date <= DEMO_TODAY && t.status !== "bekliyor")
    .sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0;
  for (let i = ordered.length - 1; i >= 0; i--) {
    if (ordered[i]!.status === "atlandi") streak++;
    else break;
  }
  if (streak >= FLAG_RULES.skipStreak) flags.push({ kind: "skipStreak", label: `Art arda ${streak} görev atlandı`, detail: `Son ${streak} görev "atlandı" olarak işaretlendi. Eşik: ${FLAG_RULES.skipStreak}.` });
  return flags;
}

/** Koçun öğrenciyle paylaştığı notlar, yeniden eskiye. Öğrenci ekranları notları buradan alır; özel not hiç gelmez. */
export function sharedNotes(state: Pick<State, "notes">, studentId: string): CoachNote[] {
  return state.notes.filter((n) => n.studentId === studentId && n.visibility === "shared").sort((a, b) => newestFirst(a.createdAt, b.createdAt));
}

/** Bir hesabın (kurum ya da bağımsız koç) denetim kaydı, yeniden eskiye. Başka hesabın olayı burada yer almaz. */
export function auditOf(state: Pick<State, "audit">, orgId: string): AuditEvent[] {
  return state.audit.filter((e) => e.orgId === orgId);
}

/** Hesabın bir amaç için verdiği son onay; hiç vermediyse undefined. */
export function lastConsent(state: Pick<State, "consents">, ctx: AccountCtx, purpose: ConsentRecord["purpose"]): ConsentRecord | undefined {
  return state.consents.find((c) => c.ctx === ctx && c.purpose === purpose);
}

/** Koçun sorumlu olduğu davetler. Başka koça devredilen davet (adı ve e-postasıyla) eski koçun listesinde kalmaz. */
export function coachInvites(state: Pick<State, "coachInvitations">, coachId: string): Invitation[] {
  return state.coachInvitations.filter((i) => i.coachId === coachId);
}

export function pendingApprovals(state: State) {
  return state.approvals.filter((a) => a.status === "pending");
}
