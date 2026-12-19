import { DEMO_TODAY, daysSince, weekStart, addDays } from "@/lib/dates";
import { calcNet, totalNet } from "@/data/exam-defs";
import type { RosterEntry } from "@/data/roster";
import type { ExamResult, ExamType, Task, Thread } from "@/data/types";
import type { State } from "./store";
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

/** Bu hafta, bugüne kadar planlanmış görevlerin tamamlanma oranı (koç listesindeki metrik). */
export function weekCompletionSoFar(state: State, studentId: string): number {
  return completionRatio(dueSoFar(tasksInWeek(state, studentId, CURRENT_WEEK)));
}

export function examsOf(state: State, studentId: string, type?: ExamType): ExamResult[] {
  return state.exams
    .filter((e) => e.studentId === studentId && (!type || e.type === type))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface ExamSummary {
  last: ExamResult | null;
  lastNet: number | null;
  delta: number | null;
}

export function examSummary(state: State, studentId: string, type?: ExamType): ExamSummary {
  const list = examsOf(state, studentId, type);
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

export function riskFlags(state: State, s: RosterEntry, canReadExams: boolean): Flag[] {
  const flags: Flag[] = [];
  const idle = daysSince(s.lastActivity);
  if (idle >= FLAG_RULES.idleDays) flags.push({ kind: "idle", label: `${idle} gündür etkinlik yok`, detail: `Son etkinlik ${idle} gün önce. Eşik: ${FLAG_RULES.idleDays} gün.` });
  const week = dueSoFar(tasksInWeek(state, s.id, CURRENT_WEEK));
  const ratio = completionRatio(week);
  if (week.length >= 3 && ratio < FLAG_RULES.lowCompletion) flags.push({ kind: "lowCompletion", label: `Tamamlama %${Math.round(ratio * 100)}`, detail: `Bu hafta bugüne kadar planlanan görevlerin %${Math.round(ratio * 100)}'i tamamlandı. Eşik: %${FLAG_RULES.lowCompletion * 100}.` });
  if (canReadExams) {
    const sum = examSummary(state, s.id);
    if (sum.delta !== null && sum.delta <= -FLAG_RULES.netDrop) flags.push({ kind: "netDrop", label: `Net düşüşü ${sum.delta.toLocaleString("tr-TR", { minimumFractionDigits: 2 }).replace("-", "−")}`, detail: `Son iki aynı tür denemede net ${Math.abs(sum.delta).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} düştü. Eşik: ${FLAG_RULES.netDrop}.` });
  }
  const ordered = studentTasks(state, s.id)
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

export function pendingApprovals(state: State) {
  return state.approvals.filter((a) => a.status === "pending");
}
