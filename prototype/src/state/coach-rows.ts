/**
 * Koçun öğrenci listesindeki bir satır. React içermez: ekranlar ve birim testleri aynı kodu kullanır.
 * Satır yalnızca koçun görebildiği bilgiyi taşır. Kapalı bilgi satıra hiç girmez; ekran onu yanlışlıkla gösteremez.
 */
import { FULL_ROSTER, type RosterEntry } from "@/data/roster";
import type { Relationship, StudentProfile, Thread } from "@/data/types";
import { totalNet } from "@/data/exam-defs";
import { weekStart } from "@/lib/dates";
import { can, DEMO_COACH, relationshipOf } from "./access";
import type { State } from "./reducer";
import { coachTasks, examSummary, pastWeeks, riskFlags, unreadCount, visibleExams, weekCompletionSoFar, type Flag } from "./selectors";

export const COACH_ID = DEMO_COACH.id;

/** Mesaj durumu: okunmamış (öğrenci yazdı, koç okumadı) · yanıt bekliyor (okundu, yanıtlanmadı) · güncel · kapalı (paylaşım kapalı). */
export type MsgStatus = "unread" | "awaiting" | "ok" | "closed" | "none";
export const MSG_LABEL: Record<MsgStatus, string> = { unread: "Okunmamış", awaiting: "Yanıt bekliyor", ok: "Güncel", closed: "Kapalı", none: "—" };

export interface CoachRow {
  /** Koçluk başlamadan koçun bildiği tek şey: öğrencinin adı. */
  s: Pick<StudentProfile, "id" | "name">;
  /** Sınıf, alan, hedefler ve 18 yaş altı bilgisi. null: koçluk başlamadı. */
  profile: StudentProfile | null;
  /** Süren ilişki. Biten ilişki koç için yoktur; öğrenci listeden kalkar, sayfası açılmaz. */
  rel?: Relationship;
  active: boolean;
  canExams: boolean;
  canProgress: boolean;
  canPlan: boolean;
  canMessage: boolean;
  /** Bu haftanın tamamlama oranı. null: ilerleme kapalı (`canProgress` false) ya da günü gelen görev yok (ekranda "—"). */
  completion: number | null;
  /** Koçluğun sürdüğü önceki haftaların tamamlama oranları, eskiden yeniye. İlerleme kapalıysa boş. */
  history: number[];
  /** Öğrencinin son etkinliği. null: öğrenci ilerlemesini paylaşmıyor ya da koçluk başlamadı. */
  activityAt: string | null;
  lastNet: number | null;
  delta: number | null;
  tytNets: number[];
  /** Koçun okuyabildiği sohbet; okuyamıyorsa yoktur. */
  thread?: Thread;
  unread: number;
  msg: MsgStatus;
  flags: Flag[];
}

export function buildRow(state: State, entry: RosterEntry): CoachRow {
  const { id, name, grade, field, targetYear, targets, minor } = entry;
  const may = (action: Parameters<typeof can>[2]) => can(state, DEMO_COACH, action, id);
  const found = relationshipOf(state, id, COACH_ID);
  const rel = found?.status === "ended" ? undefined : found;
  const active = rel?.status === "active";
  const canProgress = may("progress.read");
  const tasks = canProgress ? coachTasks(state, DEMO_COACH, id, "progress.read") : [];
  const canRead = may("messages.read");
  const tyt = visibleExams(state, DEMO_COACH, id, "TYT");
  const { lastNet, delta } = examSummary(tyt);
  const thread = canRead ? state.threads.find((t) => t.studentId === id && t.coachId === COACH_ID) : undefined;
  const unread = thread ? unreadCount(thread, "coach") : 0;
  const lastMsg = thread?.messages.at(-1);
  const msg: MsgStatus = !active ? "none" : !canRead ? "closed" : !lastMsg ? "none" : unread > 0 ? "unread" : lastMsg.from === "student" ? "awaiting" : "ok";
  return {
    s: { id, name },
    profile: may("profile.read") ? { id, name, grade, field, targetYear, targets, minor } : null,
    rel,
    active,
    canExams: may("exams.read"),
    canProgress,
    canPlan: may("plans.manage"),
    canMessage: !!thread && may("messages.write"),
    completion: canProgress ? weekCompletionSoFar({ tasks }, id) : null,
    history: canProgress && rel ? pastWeeks({ tasks, relationships: state.relationships }, id, entry.weekHistory.filter((w) => w.weekStart >= weekStart(rel.since))).map((w) => w.completion) : [],
    activityAt: canProgress ? entry.lastActivity : null,
    lastNet,
    delta,
    tytNets: tyt.map((e) => totalNet(e.sections)),
    thread,
    unread,
    msg,
    flags: riskFlags(state, DEMO_COACH, entry),
  };
}

/** Koçun listesi: sona ermemiş ilişkisi olan öğrenciler. */
export function coachRows(state: State): CoachRow[] {
  return FULL_ROSTER.filter((s) => (relationshipOf(state, s.id, COACH_ID)?.status ?? "ended") !== "ended").map((s) => buildRow(state, s));
}
