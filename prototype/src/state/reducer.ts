/**
 * Prototip durumunun saf bölümü: başlangıç verisi, işlemler ve reducer. React'e bağlı değildir; bu yüzden birim
 * testleri (tests/birim) onu tarayıcı açmadan çalıştırabilir. React bağlamı store.tsx'tedir.
 * Tüm değişiklikler yalnızca tarayıcı sekmesinin belleğindedir. Buradaki denetimler gerçek bir yetkilendirme
 * sağlamaz: gerçek üründe aynı kurallar sunucuda uygulanır.
 */
import { DEMO_NOW, DEMO_TODAY } from "@/lib/dates";
import { NOTICE_VERSION } from "@/lib/notice";
import { TERMS_VERSION } from "@/lib/terms";
import { COACHES, ELIF_NOTES, ELIF_REFLECTIONS, ELIF, ELIF_GOAL, ORG_KAVSAK } from "@/data/elif";
import { ALL_EXAMS, ALL_RELATIONSHIPS, ALL_TASKS, ALL_THREADS, EXTRA_DATA, EXTRA_IDS, findStudent } from "@/data/roster";
import { AUTO_SCOPES } from "@/data/matching";
import { asBranch, asFull, branchSection, isBranch } from "@/data/exam-defs";
import { COACH_INVITATIONS, COACH_NOTE_RETENTION_LABEL, GUARDIAN_APPROVALS, INITIAL_SEATS, MEMBERS, MEMBER_INVITATIONS, ORG_STUDENTS, ORG_STUDENT_INVITATIONS, RETENTION_ITEMS, ROLE_LABEL, TEMPLATES, AUDIT_EVENTS } from "@/data/org";
import { SCOPE_META } from "@/data/scopes";
import type {
  AuditEvent,
  CoachChange,
  CoachChangeReason,
  CoachNote,
  EndedBy,
  ExamResult,
  GuardianApproval,
  Invitation,
  Member,
  MemberRole,
  Reflection,
  Relationship,
  ScopeKey,
  Task,
  Template,
  Thread,
} from "@/data/types";
import type { OrgStudentRow, RetentionItem } from "@/data/org";
import type { ExamType } from "@/data/types";
import { can, canConvertExam, coachingOf, DEMO_COACH, DEMO_STUDENT, examsFrom, relationshipOf, scopeState, taskLocked, withScope, type AccessAction, type Actor } from "./access";
import { endedRelationship, endInputErrors, type EndInput } from "./relationship-end";
import { coachTasks } from "./selectors";
import { applyCoachAction, applyMark, applyStudentSave, coachCanPlan, importRemovableIds, lockedForCoach, studentCanEdit, weekDrafts, type CoachTaskAction, type StudentRecord } from "./task-guard";

export interface OrgSettings {
  name: string;
  defaultScopes: ScopeKey[];
  /** Veri modelindeki `admin_student_visibility`; varsayılanı açık karar (Q-08) */
  adminVisibility: "assigned_only" | "all";
  /** Kurum aboneliğindeki koltuk sayısı (örnek) */
  seats: number;
  requireStaffMfa: boolean;
  weeklyDigest: boolean;
  /** Koç başına öğrenci sınırı; kayıt yoksa ya da null ise belirlenmedi (açık karar) */
  coachCapacity: Record<string, number | null>;
  /** Toplu raporlarda gösterilecek en küçük grup (açık karar; öneri 5) */
  reportMinGroup: number;
  /** Kurum içi koç notlarının ilişki bittikten sonra saklanacağı gün sayısı (SECURITY §12.1 `coach_note_retention_days`; açık karar Q-09) */
  coachNoteRetentionDays: number;
}

/** Hesap bağlamı; components/shell/nav-config.ts içindeki `Ctx` ile aynı değerler. */
export type AccountCtx = "student" | "coach" | "org" | "guardian";

/** Kayıtta verilen onay (veri modelindeki `consent_records`). Yalnızca eklenir; eski kayıt değişmez ve silinmez. */
export interface ConsentRecord {
  id: string;
  ctx: AccountCtx;
  purpose: "privacy_notice_ack" | "terms_acceptance" | "marketing_email";
  /** Aydınlatma metni yalnızca "okundu" olarak kaydedilir; bu bir rıza değildir. */
  decision: "acknowledged" | "granted";
  /** Gösterilen metnin sürümü; bir metne bağlı olmayan izinde null */
  version: string | null;
  at: string;
}

/** Koç notunun en kısa uzunluğu (karakter). */
export const NOTE_MIN = 3;

/**
 * Öğrencinin kendi belirlediği YKS hedefi. Uygulama bu hedeften sıralama veya yerleşme TAHMİNİ
 * üretmez; yalnızca öğrencinin hedef netleriyle kendi deneme netleri arasındaki farkı gösterir.
 */
export interface YksGoal {
  exams: ExamType[];
  university: string;
  department: string;
  /** Öğrencinin hedeflediği başarı sırası (isteğe bağlı, yalnızca not olarak gösterilir) */
  targetRank: number | null;
  targetNets: Partial<Record<ExamType, number>>;
}

export interface AcademicProfile {
  grade: string;
  field: string;
  targetYear: number;
  targets: string[];
  weeklyHours: number;
  strong: string[];
  weak: string[];
  goal: YksGoal;
}

export interface State {
  tasks: Task[];
  exams: ExamResult[];
  /**
   * Öğrencinin sildiği denemelerin kimlikleri. Kayıt `exams` içindeki yerinde kalır ama hiçbir ekrana verilmez
   * (selectors.examsOf); "Geri al" böylece aynı günün denemeleri arasındaki sırayı da geri getirir.
   */
  deletedExams: string[];
  threads: Thread[];
  reflections: Reflection[];
  relationships: Relationship[];
  approvals: GuardianApproval[];
  notes: CoachNote[];
  templates: Template[];
  coachInvitations: Invitation[];
  memberInvitations: Invitation[];
  orgInvitations: Invitation[];
  members: Member[];
  orgStudents: OrgStudentRow[];
  /** Bütün hesapların denetim olayları, yeniden eskiye. Ekranlar kendi hesabınınkini `auditOf` ile okur. */
  audit: AuditEvent[];
  orgSettings: OrgSettings;
  profile: AcademicProfile;
  /** Prototip: koç panelinde örnek öğrenci sayısı (25 gerçekçi kadro, 100 ölçek denemesi). */
  /** Koç listesi örnek ölçeği: varsayılan kadro ya da 100 öğrencilik yoğun liste (yalnızca prototip). */
  coachScale: "base" | "large";
  guardianLevelPreview: "L1" | "L2";
  /**
   * Koç panelindeki koçun "Öğrenci arıyorum" seçeneği. Açıkken, kendisi kaydolup "Bana koç atansın" diyen öğrenciler
   * bu koça atanabilir; kapatınca yeni atama gelmez, mevcut öğrenciler etkilenmez. Örnek koç açık başlar.
   */
  acceptingStudents: boolean;
  /** Koçun ana ekranında kapattığı "Yeni öğrenci atandı" uyarıları (ilişki kimlikleri). Yalnızca bellekte. */
  dismissedAutoNotices: string[];
  /** Öğrencinin kapattığı "koçluk sona erdi" duyuruları: biten koçlukların kimlikleri. */
  dismissedEndNotices: string[];
  /** Öğrencinin "Koçumu değiştir" kayıtları (neden ve not koça gösterilmez). Yalnızca bellekte. */
  coachChanges: CoachChange[];
  /**
   * Hesap silme talepleri (PRD J14): talep bekleme süresi boyunca iptal edilebilir. Bekleme süresinin uzunluğu
   * açık karardır; prototip bir bitiş tarihi hesaplamaz ve hiçbir şeyi silmez.
   */
  deletionRequests: Partial<Record<AccountCtx, { requestedAt: string }>>;
  /** Kayıtta kabul edilen metinler, yeniden eskiye. Örnek hesaplar kayıt ekranından geçmediği için boş başlar. */
  consents: ConsentRecord[];
  /** Kurumun saklama süresi kapsamındaki kayıt grupları (/kurum/saklama) */
  retention: RetentionItem[];
  /** Artan sayaç: yeni kayıt kimlikleri için */
  seq: number;
}

export const initialState: State = {
  tasks: ALL_TASKS,
  exams: ALL_EXAMS,
  deletedExams: [],
  threads: ALL_THREADS,
  reflections: ELIF_REFLECTIONS,
  relationships: ALL_RELATIONSHIPS,
  approvals: GUARDIAN_APPROVALS,
  notes: ELIF_NOTES,
  templates: TEMPLATES,
  coachInvitations: COACH_INVITATIONS,
  memberInvitations: MEMBER_INVITATIONS,
  orgInvitations: ORG_STUDENT_INVITATIONS,
  members: MEMBERS,
  orgStudents: ORG_STUDENTS,
  audit: AUDIT_EVENTS,
  orgSettings: {
    name: "Kavşak Eğitim",
    defaultScopes: ["profile.basic", "plans.manage", "progress.read", "exams.read", "messages"],
    adminVisibility: "assigned_only",
    seats: INITIAL_SEATS,
    requireStaffMfa: true,
    weeklyDigest: true,
    coachCapacity: { burak: 30, pinar: 25 },
    reportMinGroup: 5,
    coachNoteRetentionDays: 90,
  },
  profile: {
    grade: ELIF.grade,
    field: ELIF.field,
    targetYear: ELIF.targetYear,
    targets: ELIF.targets,
    weeklyHours: ELIF.weeklyHours,
    strong: ELIF.strong,
    weak: ELIF.weak,
    goal: ELIF_GOAL,
  },
  guardianLevelPreview: "L1",
  acceptingStudents: true,
  dismissedAutoNotices: [],
  dismissedEndNotices: [],
  coachChanges: [],
  coachScale: "base",
  deletionRequests: {},
  consents: [],
  retention: RETENTION_ITEMS,
  seq: 1,
};

export type Action =
  // Öğrencinin işlemleri: içerik yalnızca bu haftadaki kendi görevinde, işaret bilgisi her haftada değişir (bkz. task-guard).
  // Koçluğu biten koçun görevinde hiçbiri uygulanmaz (bkz. access.ts, taskLocked).
  // Koçun yeni taslağı ve silmeyi geri alması da "task/upsert" ile gelir; bunlar plan iznine bağlıdır ve geçmiş haftaya yazılmaz.
  | { type: "task/upsert"; task: Task }
  | { type: "task/patch"; id: string; patch: Partial<StudentRecord> }
  | { type: "task/delete"; id: string }
  // Koçun işlemleri: öğrencinin kaydını hiçbir koşulda silmez ya da değiştirmez (bkz. task-guard).
  | CoachTaskAction
  | { type: "task/addMany"; tasks: Task[] }
  /** `week`: koçun baktığı haftanın pazartesisi. Öteki haftaların taslakları yerinde kalır. */
  | { type: "task/assignDrafts"; studentId: string; week: string }
  /** Dosyadan program: `removeIds` (aynı haftaların bekleyen koç görevleri) kalkar, `tasks` eklenir — tek adımda. */
  | { type: "task/import"; studentId: string; removeIds: string[]; tasks: Task[]; kind: "xlsx" | "csv" | "pdf"; assigned: number }
  | { type: "exam/add"; exam: ExamResult }
  | { type: "exam/delete"; id: string }
  /** Silinen denemeyi olduğu gibi geri getirir. Kayıt eylemle verilmez; bu yoldan yeni deneme girilemez. */
  | { type: "exam/restore"; id: string }
  /** Kaydın türünü değiştirir (tam ya da branş); girilen sayılar aynen kalır. `subject`: branşa çevrilirken dersi. */
  | { type: "exam/coverage"; id: string; coverage: "tam"; by: "student" | "coach" }
  | { type: "exam/coverage"; id: string; coverage: "brans"; subject: string; by: "student" | "coach" }
  | { type: "message/send"; threadId: string; from: "student" | "coach"; text: string }
  | { type: "thread/read"; threadId: string; by: "student" | "coach" }
  | { type: "reflection/save"; reflection: Reflection }
  | { type: "scope/set"; relationshipId: string; scope: ScopeKey; value: "on" | "off"; requiresGuardian: boolean; actor: string }
  /** Öğrenci koçluğunu bitirir; onay bekleyeni de. */
  | { type: "relationship/end"; relationshipId: string }
  /** Koç, süren koçluğunu gerekçesiyle bitirir. Girdi eksikse hiçbir şey olmaz (bkz. relationship-end). */
  | ({ type: "relationship/coachEnd"; relationshipId: string } & EndInput)
  /** Öğrenci "Bana koç atansın" dedi; seçilen koçla ilişki kurulur. 18 yaşından küçükse veli onayı bekler. */
  | { type: "relationship/autoAssign"; studentId: string; studentFirstName: string; coachId: string; coachName: string; minor: boolean }
  /**
   * Bağımsız ya da sistemin atadığı koçta "Koçumu değiştir": eski ilişki hemen biter, seçilen koçla yeni ilişki kurulur
   * (18 yaşından küçükse veli onayı bekler). Kurum ilişkisinde bunun yerine "coachChange/request" kullanılır.
   */
  | { type: "coachChange/auto"; relationshipId: string; reason: CoachChangeReason; note?: string; studentFirstName: string; toCoachId: string; toCoachName: string; minor: boolean }
  /** Kurum aracılığıyla kurulan ilişkide "Koçumu değiştir": istek kuruma gider; ilişki, kurum yeni koç atayana kadar sürer. */
  | { type: "coachChange/request"; relationshipId: string; reason: CoachChangeReason; note?: string }
  | { type: "coachChange/withdraw"; id: string }
  | { type: "coach/accepting"; value: boolean }
  | { type: "coach/dismissAutoNotice"; relationshipId: string }
  | { type: "student/dismissEndNotice"; relationshipId: string }
  | { type: "approval/resolve"; id: string; approve: boolean }
  /** Notun yazılma anını durum verir. */
  | { type: "note/add"; note: Omit<CoachNote, "createdAt" | "editedAt"> }
  | { type: "note/edit"; id: string; text: string; visibility: CoachNote["visibility"] }
  | { type: "template/upsert"; template: Template }
  | { type: "template/delete"; id: string }
  | { type: "invitation/add"; invitation: Invitation }
  | { type: "orgInvitation/add"; invitation: Invitation }
  | { type: "coach/capacity"; coachId: string; capacity: number | null }
  | { type: "invitation/revoke"; id: string }
  | { type: "invitation/resend"; id: string }
  /** Koçluktan ayrılan üyenin öğrencileri varsa `transferTo` zorunludur: etkin bir başka koç. */
  | { type: "member/role"; id: string; role: MemberRole; transferTo?: string }
  | { type: "member/remove"; id: string; transferTo?: string }
  | { type: "member/suspend"; id: string; suspended: boolean }
  | { type: "orgStudent/reassign"; id: string; coachId: string }
  | { type: "orgSettings/patch"; patch: Partial<OrgSettings> }
  | { type: "profile/patch"; patch: Partial<AcademicProfile> }
  | { type: "coach/scale"; scale: "base" | "large" }
  | { type: "guardian/levelPreview"; level: "L1" | "L2" }
  | { type: "account/requestDeletion"; ctx: AccountCtx }
  | { type: "account/cancelDeletion"; ctx: AccountCtx }
  | { type: "account/consent"; ctx: AccountCtx; marketing: boolean }
  | { type: "retention/setCoachNoteDays"; days: number; actor: string }
  | { type: "retention/purge"; ids: string[]; actor: string }
  | { type: "reset" };

const SCOPE_TEXT: Partial<Record<ScopeKey, string>> = {
  "exams.write": "Koçun deneme sonucu girebilmesi",
  "reflections.read": "Koçun gün sonu notlarını görebilmesi",
  "history.past_exams": "Koçun ilişki öncesi denemeleri görebilmesi",
  "ai_insights.use": "Koçun yapay zekâ asistanını kullanabilmesi",
};

const OPENED_AT = Date.now();

/** Prototipin sabit saati, sayfa açıldığından beri geçen süre kadar ilerlemiş olarak. */
function nowIso() {
  return new Date(DEMO_NOW.getTime() + Math.max(0, Date.now() - OPENED_AT)).toISOString();
}

/** Yeni mesajın zamanı: şimdi, ama sohbetteki son mesajdan sonra. Örnek mesajların bir kısmı sabit saatten geç yazılmıştır. */
function nextMessageAt(thread: Thread): string {
  const now = nowIso();
  const last = Date.parse(thread.messages.at(-1)?.at ?? now);
  return last < Date.parse(now) ? now : new Date(last + 1).toISOString();
}

/** Kurum panelindeki işlemlerin yazıldığı hesap (prototipte tek örnek kurum). */
const ORG_ID = ORG_KAVSAK.id;
/** Kurum panelini kullanan örnek yönetici. */
const ORG_ADMIN = "Derya Şen";

const ORG_SETTING_LABEL: Record<keyof OrgSettings, string> = {
  name: "Kurum adı",
  defaultScopes: "Davetlerde önerilen paylaşımlar",
  adminVisibility: "Yönetici görünürlüğü",
  seats: "Koltuk sayısı",
  requireStaffMfa: "Personel için iki aşamalı doğrulama",
  weeklyDigest: "Haftalık kurum özeti",
  coachCapacity: "Koçların öğrenci sınırı",
  reportMinGroup: "Raporlardaki en küçük grup",
  coachNoteRetentionDays: "Koç notu saklama süresi",
};

/**
 * Denetim olayları yalnızca buradan yazılır. Olay sahibinin hesabına gider: ilişkiyle ilgili olay ilişkinin hesabına
 * (kurum ya da bağımsız koç), kurumun kendi işlemi kuruma. Sahibi bilinmeyen olay hiçbir kurumun kaydına yazılmaz.
 * Birden çok olay oluş sırasıyla verilir.
 */
function logged(state: State, orgId: string | undefined, ...events: Omit<AuditEvent, "id" | "at" | "orgId">[]): AuditEvent[] {
  if (!orgId) return state.audit;
  const at = nowIso();
  return [...events.map((e, i) => ({ ...e, id: `a-new-${state.seq}${i ? `-${i + 1}` : ""}`, at, orgId })).reverse(), ...state.audit];
}

/** Öğrenci devralabilecek koç: üye, koç rolünde ve askıda değil. */
const activeCoach = (state: State, id: string | undefined) => state.members.find((m) => m.id === id && m.role === "coach" && m.status === "active");

/** Biten bir ilişki için bekleyen veli onayı artık anlamsızdır; velinin bekleyen listesinden kalkar. */
function dropPendingFor(approvals: GuardianApproval[], relationshipId: string): GuardianApproval[] {
  return approvals.filter((a) => !(a.relationshipId === relationshipId && a.status === "pending"));
}

/**
 * Koçluğu bitirmenin tek yolu; öğrencinin, koçun, "Koçumu değiştir"in ve velinin reddinin ortak adımı. Koçluk kaydı ve
 * ona bağlı bekleyen istekler birlikte değişir. Görev, deneme, not ve mesajlara dokunulmaz: kilitlenmeleri koçluğun
 * bitmiş olmasından gelir.
 *
 * Kurum aracılığıyla kurulan koçlukta kurum yalnızca koçluğun bittiğini ve kimin bitirdiğini görür; neden ve not kurumun
 * listesine de denetim kaydına da yazılmaz. Kurumun listesi ayrı bir kayıttır: yalnızca bu öğrencinin bu koçtaki satırı biter.
 */
function endCoaching(state: State, rel: Relationship, by: EndedBy, input?: EndInput): Pick<State, "relationships" | "approvals" | "coachChanges" | "orgStudents" | "audit"> {
  const ended = endedRelationship(rel, by, nowIso(), input);
  const student = findStudent(rel.studentId)?.name ?? "Öğrenci";
  const coach = COACHES[rel.coachId]?.name ?? "Koç";
  const byCoach = by === "coach";
  return {
    relationships: state.relationships.map((r) => (r === rel ? ended : r)),
    approvals: dropPendingFor(state.approvals, rel.id),
    coachChanges: state.coachChanges.map((c) => (c.relationshipId === rel.id && c.status === "pending" ? { ...c, status: "withdrawn" } : c)),
    orgStudents: rel.orgId === ORG_ID ? state.orgStudents.map((s) => (s.id === rel.studentId && s.coachId === rel.coachId ? { ...s, status: "ended" } : s)) : state.orgStudents,
    // Velinin reddi kendi olayını yazar (bkz. approval/resolve).
    audit:
      by === "guardian"
        ? state.audit
        : logged(state, rel.orgId, {
            actor: byCoach ? coach : student,
            action: byCoach ? "İlişki koç tarafından bitirildi" : "İlişki öğrenci tarafından bitirildi",
            target: byCoach ? student : coach,
            category: "iliski",
            result: "basarili",
          }),
  };
}

/*
 * Yetki denetimi burada ikinci kez yapılır: ekran düğmeyi gizlemeyi unutsa da izinsiz işlem uygulanmaz ve aynı durum
 * döner. Prototipte koç panelini tek bir örnek koç kullanır; koçun işlemleri onun adına denetlenir.
 */
const coachMay = (state: State, action: AccessAction, studentId: string) => can(state, DEMO_COACH, action, studentId);

/** Koçun bu iş için izinli olduğu süren koçluğu; izin yoksa yoktur. */
const coachingFor = (state: State, action: AccessAction, studentId: string) => (coachMay(state, action, studentId) ? relationshipOf(state, studentId, DEMO_COACH.id) : undefined);

/** Koçun yeni görevi ya da notu, yazıldığı koçluğun kimliğini alır. Başka bir koçluğun kaydı bu koçluğa geçemez (null). */
function inCoaching<T extends { relationshipId?: string }>(rel: Relationship | undefined, rec: T): T | null {
  if (!rel || (rec.relationshipId && rec.relationshipId !== rel.id)) return null;
  return rec.relationshipId ? rec : { ...rec, relationshipId: rel.id };
}

/** Koçun yeni görevi: plan izni açık olmalı ve gün geçmiş haftaya düşmemeli. Uymuyorsa null. */
const newCoachTask = (state: State, t: Task): Task | null => (coachCanPlan(t.date) ? inCoaching(coachingFor(state, "plans.manage", t.studentId), t) : null);

/** Sohbetin iki tarafından biri: işlem, sohbetin kendi öğrencisi ya da kendi koçu adına yapılır. */
const threadActor = (th: Thread, side: "student" | "coach"): Actor => ({ role: side, id: side === "student" ? th.studentId : th.coachId });

export function reducer(state: State, action: Action): State {
  const next = { ...state, seq: state.seq + 1 };
  switch (action.type) {
    case "task/upsert": {
      const cur = state.tasks.find((t) => t.id === action.task.id);
      if (cur && taskLocked(state, cur)) return state;
      // Yeni koç görevi plan izni ister. Var olan görevin yeniden yazılması öğrencinin "Geri al"ıdır; koçun iznine bağlı değildir.
      const fromCoach = !cur && action.task.source === "coach";
      const task = fromCoach ? newCoachTask(state, action.task) : applyStudentSave(cur, action.task);
      if (!task) return state;
      return { ...next, tasks: cur ? state.tasks.map((t) => (t === cur ? task : t)) : [...state.tasks, task] };
    }
    case "task/patch": {
      const cur = state.tasks.find((t) => t.id === action.id);
      if (!cur || taskLocked(state, cur)) return state;
      return { ...next, tasks: state.tasks.map((t) => (t === cur ? applyMark(t, action.patch) : t)) };
    }
    case "task/delete": {
      const cur = state.tasks.find((t) => t.id === action.id);
      return cur && studentCanEdit(cur) ? { ...next, tasks: state.tasks.filter((t) => t !== cur) } : state;
    }
    case "task/coachEdit":
    case "task/coachDelete":
    case "task/coachRemove":
    case "task/coachRestore": {
      const cur = state.tasks.find((t) => t.id === action.id);
      const rel = cur && coachingFor(state, "plans.manage", cur.studentId);
      // Koç yalnızca bu koçluğun görevine dokunur; önceki koçluğunki, koçu aynı kişi olsa da kapalıdır.
      if (!cur || !rel || coachingOf(state, cur) !== rel) return state;
      if (action.type !== "task/coachRestore" && lockedForCoach(cur, coachMay(state, "progress.read", cur.studentId))) return state;
      // Kaydı koruyamayan işlem hiç uygulanmaz; arayüz aynı denetimi önceden yapar ve nedenini söyler.
      const tasks = applyCoachAction(state.tasks, action);
      return tasks === state.tasks ? state : { ...next, tasks };
    }
    case "task/addMany": {
      const tasks = action.tasks.map((t) => (t.source === "coach" ? newCoachTask(state, t) : studentCanEdit(t) ? t : null)).filter((t) => t !== null);
      if (tasks.length !== action.tasks.length) return state;
      return { ...next, tasks: [...state.tasks, ...tasks] };
    }
    case "task/assignDrafts": {
      if (!coachMay(state, "plans.manage", action.studentId)) return state;
      // Yalnızca o haftanın atanabilir taslakları. Seçim bekleyen (review) ve günü geçmiş taslaklar koç düzeltene kadar taslakta kalır.
      const ready = new Set(weekDrafts(coachTasks(state, DEMO_COACH, action.studentId), action.studentId, action.week).ready);
      if (!ready.size) return state;
      return {
        ...next,
        tasks: state.tasks.map((t) => (ready.has(t) ? { ...t, draft: false } : t)),
        audit: logged(state, relationshipOf(state, action.studentId, DEMO_COACH.id)?.orgId, { actor: "Burak Aydın", action: "Haftalık plan atandı", target: `${action.studentId === "elif" ? "Elif Aksoy" : "Öğrenci"} · taslak görevler`, category: "iliski", result: "basarili" }),
      };
    }
    case "task/import": {
      const rel = coachingFor(state, "plans.manage", action.studentId);
      // Aynı içe aktarma ikinci kez gelirse (çift tık, yeniden gönderme) hiçbir şey değişmez: görev kimlikleri önizlemeye özgüdür.
      const ids = new Set(state.tasks.map((t) => t.id));
      if (action.tasks.some((t) => ids.has(t.id))) return state;
      // Görevler yalnızca seçili öğrenciye eklenir; kaldırılacaklar da yalnızca onun görevlerinden seçilir.
      const tasks = action.tasks.map((t) => (t.studentId === action.studentId ? newCoachTask(state, t) : null)).filter((t) => t !== null);
      if (!rel || tasks.length !== action.tasks.length) return state;
      // Öğrencinin kaydı olan görev (işaret, sonuç, süre ya da not) dosyayla değiştirilirken de silinmez.
      const remove = importRemovableIds(coachTasks(state, DEMO_COACH, action.studentId), action.studentId, action.removeIds);
      const who = action.studentId === "elif" ? "Elif Aksoy" : "Öğrenci";
      const what = action.kind === "pdf" ? "PDF" : action.kind === "csv" ? "CSV" : "Excel";
      return {
        ...next,
        tasks: [...state.tasks.filter((t) => !remove.has(t.id)), ...tasks],
        audit: logged(state, rel.orgId, {
          actor: "Burak Aydın",
          action: action.assigned ? "Dosyadan program atandı" : "Dosyadan program taslağa eklendi",
          target: `${who} · ${what} dosyası · ${action.tasks.length} görev${remove.size ? `, ${remove.size} görev değişti` : ""}`,
          category: "iliski",
          result: "basarili",
        }),
      };
    }
    case "exam/add": {
      // Branş kaydı tek ve geçerli bir dersten oluşur. Tam denemeye ek kural yoktur.
      if (isBranch(action.exam) && !branchSection(action.exam)) return state;
      if (action.exam.enteredBy === "coach") {
        // Koç, göremeyeceği kadar eski bir denemeyi de giremez.
        const from = examsFrom(state, DEMO_COACH, action.exam.studentId);
        if (!coachMay(state, "exams.write", action.exam.studentId) || (from && action.exam.date < from)) return state;
      }
      return { ...next, exams: [...state.exams, action.exam] };
    }
    case "exam/delete":
      if (state.deletedExams.includes(action.id) || !state.exams.some((e) => e.id === action.id)) return state;
      return { ...next, deletedExams: [...state.deletedExams, action.id] };
    case "exam/restore":
      return state.deletedExams.includes(action.id) ? { ...next, deletedExams: state.deletedExams.filter((id) => id !== action.id) } : state;
    case "exam/coverage": {
      const cur = state.exams.find((e) => e.id === action.id);
      if (!cur || state.deletedExams.includes(cur.id) || !canConvertExam(state, action.by === "coach" ? DEMO_COACH : DEMO_STUDENT, cur)) return state;
      const exam = action.coverage === "brans" ? asBranch(cur, action.subject) : asFull(cur);
      return exam ? { ...next, exams: state.exams.map((e) => (e === cur ? exam : e)) } : state;
    }
    case "message/send": {
      const thread = state.threads.find((th) => th.id === action.threadId);
      if (!thread || !can(state, threadActor(thread, action.from), "messages.write", thread.studentId, thread.coachId)) return state;
      const at = nextMessageAt(thread);
      return {
        ...next,
        threads: state.threads.map((th) =>
          th.id === action.threadId
            ? {
                ...th,
                messages: [...th.messages, { id: `msg-${state.seq}`, threadId: th.id, from: action.from, text: action.text, at }],
                readAt: { ...th.readAt, [action.from]: at },
              }
            : th,
        ),
      };
    }
    case "thread/read": {
      const thread = state.threads.find((th) => th.id === action.threadId);
      if (!thread || !can(state, threadActor(thread, action.by), "messages.read", thread.studentId, thread.coachId)) return state;
      return {
        ...next,
        threads: state.threads.map((th) => {
          if (th.id !== action.threadId) return th;
          // En yeni zaman yazılır: mesajlar sırasız gelse de sohbet okunmuş sayılır, ekran okundu bilgisini yeniden göndermez.
          const newest = th.messages.reduce((at, m) => (m.at > at ? m.at : at), th.readAt[action.by]);
          return { ...th, readAt: { ...th.readAt, [action.by]: newest } };
        }),
      };
    }
    case "reflection/save":
      return { ...next, reflections: [...state.reflections.filter((r) => r.date !== action.reflection.date), action.reflection] };
    case "scope/set": {
      const rel = state.relationships.find((r) => r.id === action.relationshipId);
      const meta = SCOPE_META[action.scope];
      const narrowing = action.value === "off";
      // Biten ilişkide, zorunlu ya da kullanıma kapalı paylaşımda ve değişiklik getirmeyen istekte hiçbir şey yapılmaz.
      if (!rel || rel.status === "ended" || meta.required || meta.unavailable || narrowing === (scopeState(rel, action.scope) === "off")) return state;
      const withdrawn = narrowing && scopeState(rel, action.scope) === "pending_guardian";
      const value = narrowing ? "off" : action.requiresGuardian ? "pending_guardian" : "on";
      let approvals = state.approvals;
      if (narrowing) {
        approvals = approvals.map((a) => (a.status === "pending" && a.relationshipId === rel.id && a.scope === action.scope ? { ...a, status: "withdrawn", resolvedAt: nowIso() } : a));
      } else if (action.requiresGuardian) {
        approvals = [
          {
            id: `ap-new-${state.seq}`,
            kind: "scope_expansion",
            title: SCOPE_TEXT[action.scope] ?? `“${meta.label}” paylaşımının açılması`,
            detail: `Elif, koçuyla “${meta.label}” paylaşımını açmak istiyor. Onaylamazsanız paylaşım kapalı kalır.`,
            requestedAt: nowIso(),
            status: "pending",
            relationshipId: rel.id,
            scope: action.scope,
          },
          ...approvals,
        ];
      }
      return {
        ...next,
        approvals,
        relationships: state.relationships.map((r) => (r.id === rel.id ? withScope(r, action.scope, value) : r)),
        audit: logged(state, rel.orgId, {
          actor: action.actor,
          action: withdrawn ? "Kapsam genişletme isteği geri çekildi" : narrowing ? "Paylaşım kapsamı daraltıldı" : action.requiresGuardian ? "Kapsam genişletme istendi (veli onayı bekliyor)" : "Paylaşım kapsamı genişletildi",
          target: `${meta.label} · ${COACHES[rel.coachId]?.name ?? "Koç"}`,
          category: "iliski",
          result: "basarili",
        }),
      };
    }
    // Koçluk bir kez biter: ilk bitiş geçerlidir, sonraki istek hiçbir şeyi değiştirmez.
    case "relationship/end": {
      const rel = state.relationships.find((r) => r.id === action.relationshipId && r.status !== "ended");
      if (!rel || !can(state, { role: "student", id: rel.studentId }, "relationship.end", rel.studentId, rel.coachId)) return state;
      return { ...next, ...endCoaching(state, rel, "student") };
    }
    case "relationship/coachEnd": {
      const rel = state.relationships.find((r) => r.id === action.relationshipId);
      if (!rel || coachingFor(state, "relationship.end", rel.studentId) !== rel || Object.keys(endInputErrors(action)).length) return state;
      return { ...next, ...endCoaching(state, rel, "coach", action) };
    }
    case "relationship/autoAssign": {
      if (state.relationships.some((r) => r.studentId === action.studentId && r.coachId === action.coachId && r.status !== "ended")) return state;
      const id = `rel-${action.studentId}-${action.coachId}-${state.seq}`;
      const rel: Relationship = {
        id,
        studentId: action.studentId,
        coachId: action.coachId,
        orgId: `${action.coachId}-solo`,
        status: action.minor ? "pending_guardian" : "active",
        since: DEMO_TODAY,
        billing: "student_pays",
        scopes: { ...AUTO_SCOPES },
        origin: "auto",
      };
      const approval: GuardianApproval = {
        id: `ap-new-${state.seq}`,
        kind: "relationship_activation",
        title: `${action.coachName} ile koçluk ilişkisi`,
        detail: `${action.studentFirstName} koç istedi; öğrenci arayan koçlar arasından ${action.coachName} atandı. Onaylarsanız koçluk başlar.`,
        requestedAt: nowIso(),
        status: "pending",
        relationshipId: id,
      };
      return { ...next, relationships: [...state.relationships, rel], approvals: action.minor ? [approval, ...state.approvals] : state.approvals };
    }
    case "coachChange/auto": {
      const old = state.relationships.find((r) => r.id === action.relationshipId && r.status !== "ended");
      // Aynı koçla (eskisi ya da öğrencinin öteki koçu) ikinci bir süren ilişki açılmaz.
      if (!old || state.relationships.some((r) => r.studentId === old.studentId && r.coachId === action.toCoachId && r.status !== "ended")) return state;
      const id = `rel-${old.studentId}-${action.toCoachId}-${state.seq}`;
      const rel: Relationship = {
        id,
        studentId: old.studentId,
        coachId: action.toCoachId,
        orgId: `${action.toCoachId}-solo`,
        status: action.minor ? "pending_guardian" : "active",
        since: DEMO_TODAY,
        billing: "student_pays",
        scopes: { ...AUTO_SCOPES },
        origin: "auto",
      };
      // Veliye nedenin kendisi gösterilmez; yalnızca koçun değiştiği ve kimin atandığı yazılır.
      const approval: GuardianApproval = {
        id: `ap-new-${state.seq}`,
        kind: "relationship_activation",
        title: `${action.toCoachName} ile koçluk ilişkisi`,
        detail: `${action.studentFirstName} koçunu değiştirdi; öğrenci arayan koçlar arasından ${action.toCoachName} atandı. Onaylarsanız koçluk başlar.`,
        requestedAt: nowIso(),
        status: "pending",
        relationshipId: id,
      };
      const change: CoachChange = {
        id: `cc-${state.seq}`,
        studentId: old.studentId,
        relationshipId: old.id,
        fromCoachId: old.coachId,
        reason: action.reason,
        note: action.note,
        at: nowIso(),
        route: "auto",
        status: "done",
        toCoachId: action.toCoachId,
      };
      const ended = endCoaching(state, old, "student");
      return {
        ...next,
        ...ended,
        relationships: [...ended.relationships, rel],
        approvals: action.minor ? [approval, ...ended.approvals] : ended.approvals,
        coachChanges: [change, ...ended.coachChanges],
      };
    }
    case "coachChange/request": {
      const rel = state.relationships.find((r) => r.id === action.relationshipId && r.status !== "ended");
      if (!rel || state.coachChanges.some((c) => c.relationshipId === rel.id && c.status === "pending")) return state;
      const change: CoachChange = {
        id: `cc-${state.seq}`,
        studentId: rel.studentId,
        relationshipId: rel.id,
        fromCoachId: rel.coachId,
        reason: action.reason,
        note: action.note,
        at: nowIso(),
        route: "org",
        status: "pending",
      };
      return { ...next, coachChanges: [change, ...state.coachChanges] };
    }
    case "coachChange/withdraw":
      return state.coachChanges.some((c) => c.id === action.id && c.status === "pending")
        ? { ...next, coachChanges: state.coachChanges.map((c) => (c.id === action.id ? { ...c, status: "withdrawn" } : c)) }
        : state;
    case "coach/accepting":
      return { ...next, acceptingStudents: action.value };
    case "coach/dismissAutoNotice":
      return state.dismissedAutoNotices.includes(action.relationshipId) ? state : { ...next, dismissedAutoNotices: [...state.dismissedAutoNotices, action.relationshipId] };
    case "student/dismissEndNotice":
      return state.dismissedEndNotices.includes(action.relationshipId) ? state : { ...next, dismissedEndNotices: [...state.dismissedEndNotices, action.relationshipId] };
    case "approval/resolve": {
      const ap = state.approvals.find((a) => a.id === action.id);
      // Onay bir kez sonuçlanır: yanıtlanmış ya da öğrencinin geri çektiği istek yeniden sonuçlandırılamaz.
      if (!ap || ap.status !== "pending") return state;
      const resolved: GuardianApproval = { ...ap, status: action.approve ? "approved" : "declined", resolvedAt: nowIso() };
      const apRel = state.relationships.find((r) => r.id === ap.relationshipId);
      const approvals = state.approvals.map((a) => (a.id === ap.id ? resolved : a));
      const audit = logged(state, apRel?.orgId, { actor: "Ayşe Aksoy (veli)", action: action.approve ? "Veli onayı verildi" : "Veli onayı reddedildi", target: ap.title, category: "iliski", result: "basarili" });
      // Reddedilen koçluk başlamadan biter.
      if (ap.kind === "relationship_activation" && !action.approve && apRel?.status === "pending_guardian") return { ...next, ...endCoaching({ ...state, approvals }, apRel, "guardian"), audit };
      return {
        ...next,
        // Reddedilen koçluk kurulmaz; ona bağlı öteki bekleyen istekler de kalkar.
        approvals: ap.kind === "relationship_activation" && ap.relationshipId && !action.approve ? dropPendingFor(approvals, ap.relationshipId) : approvals,
        relationships:
          ap.relationshipId && ap.scope
            ? state.relationships.map((r) => (r.id === ap.relationshipId && ap.scope ? withScope(r, ap.scope, action.approve ? "on" : "off") : r))
            : ap.relationshipId && ap.kind === "relationship_activation"
              ? // Koçluk ilişkisi onayı: onaylanan ilişki o gün başlar (yalnızca bekleyen ilişki için).
                state.relationships.map((r) => (r.id === ap.relationshipId && r.status === "pending_guardian" ? { ...r, status: "active" as const, since: DEMO_TODAY } : r))
              : state.relationships,
        audit,
      };
    }
    case "note/add": {
      const text = action.note.text.trim();
      const note = inCoaching(coachingFor(state, "notes.share", action.note.studentId), action.note);
      if (!note || text.length < NOTE_MIN) return state;
      return { ...next, notes: [{ ...note, text, createdAt: nowIso() }, ...state.notes] };
    }
    case "note/edit": {
      const note = state.notes.find((n) => n.id === action.id);
      const text = action.text.trim();
      const rel = note && coachingFor(state, "notes.share", note.studentId);
      if (!note || !rel || coachingOf(state, note) !== rel || text.length < NOTE_MIN) return state;
      if (text === note.text && action.visibility === note.visibility) return state;
      // "Düzeltildi" yalnızca metin değişince yazılır; notu paylaşmak ya da özele almak düzeltme değildir.
      const edited: CoachNote = { ...note, visibility: action.visibility, ...(text === note.text ? {} : { text, editedAt: nowIso() }) };
      return { ...next, notes: state.notes.map((n) => (n === note ? edited : n)) };
    }
    case "template/upsert": {
      const exists = state.templates.some((t) => t.id === action.template.id);
      return { ...next, templates: exists ? state.templates.map((t) => (t.id === action.template.id ? action.template : t)) : [action.template, ...state.templates] };
    }
    case "template/delete":
      return { ...next, templates: state.templates.filter((t) => t.id !== action.id) };
    case "invitation/add":
      return action.invitation.kind === "member"
        ? {
            ...next,
            memberInvitations: [action.invitation, ...state.memberInvitations],
            audit: logged(state, ORG_ID, { actor: action.invitation.invitedBy, action: "Üye davet edildi", target: action.invitation.displayName ?? action.invitation.email, category: "uyelik", result: "basarili" }),
          }
        : { ...next, coachInvitations: [{ ...action.invitation, coachId: DEMO_COACH.id }, ...state.coachInvitations] };
    case "orgInvitation/add":
      return {
        ...next,
        orgInvitations: [action.invitation, ...state.orgInvitations],
        audit: logged(state, ORG_ID, { actor: action.invitation.invitedBy, action: "Öğrenci daveti gönderildi", target: action.invitation.displayName ?? "Yeni öğrenci", category: "iliski", result: "basarili" }),
      };
    case "coach/capacity":
      return { ...next, orgSettings: { ...state.orgSettings, coachCapacity: { ...state.orgSettings.coachCapacity, [action.coachId]: action.capacity } } };
    case "invitation/revoke":
      return {
        ...next,
        coachInvitations: state.coachInvitations.map((i) => (i.id === action.id ? { ...i, status: "revoked" } : i)),
        memberInvitations: state.memberInvitations.map((i) => (i.id === action.id ? { ...i, status: "revoked" } : i)),
        orgInvitations: state.orgInvitations.map((i) => (i.id === action.id ? { ...i, status: "revoked" } : i)),
      };
    case "invitation/resend": {
      const sentAt = nowIso();
      const expiresAt = new Date(Date.parse(sentAt) + 7 * 86_400_000).toISOString();
      const upd = (i: Invitation) => (i.id === action.id ? { ...i, status: "pending" as const, sentAt, expiresAt } : i);
      return { ...next, coachInvitations: state.coachInvitations.map(upd), memberInvitations: state.memberInvitations.map(upd), orgInvitations: state.orgInvitations.map(upd) };
    }
    case "member/role":
    case "member/remove": {
      const m = state.members.find((x) => x.id === action.id);
      const role = action.type === "member/role" ? action.role : null;
      // Sahiplik devri ayrı bir akıştır: bu işlemlerle sahip çıkarılamaz, rolü değişmez ve kimse sahip yapılamaz.
      if (!m || m.role === "owner" || role === "owner" || role === m.role) return state;
      // Koçluktan ayrılan üyenin öğrencileri koçsuz kalamaz: devralacak etkin bir başka koç yoksa işlem uygulanmaz.
      const students = state.orgStudents.filter((s) => s.coachId === m.id && s.status !== "ended");
      const heir = activeCoach(state, action.transferTo === m.id ? undefined : action.transferTo);
      if (students.length && !heir) return state;
      const moved = new Set(students.map((s) => s.id));
      // Kabul edilebilecek davet de devrolur (süresi dolan yeniden gönderilebilir); devralan yoksa koç, öğrenci katılınca atanır.
      const pass = (i: Invitation) => (i.coachId === m.id && (i.status === "pending" || i.status === "expired") ? { ...i, coachId: heir?.id ?? null } : i);
      const done = { actor: ORG_ADMIN, result: "basarili" } as const;
      return {
        ...next,
        coachInvitations: state.coachInvitations.map(pass),
        orgInvitations: state.orgInvitations.map(pass),
        members: role ? state.members.map((x) => (x.id === m.id ? { ...x, role } : x)) : state.members.filter((x) => x.id !== m.id),
        orgStudents: heir && moved.size ? state.orgStudents.map((s) => (moved.has(s.id) ? { ...s, coachId: heir.id } : s)) : state.orgStudents,
        audit: logged(
          state,
          ORG_ID,
          ...(heir && moved.size ? [{ ...done, action: "İlişki devredildi", target: `${moved.size} öğrenci · ${m.name} → ${heir.name}`, category: "iliski" as const }] : []),
          role
            ? { ...done, action: "Rol değiştirildi", target: `${m.name} · ${ROLE_LABEL[m.role]} → ${ROLE_LABEL[role]}`, category: "uyelik" }
            : { ...done, action: "Üye kurumdan çıkarıldı", target: m.name, category: "uyelik" },
        ),
      };
    }
    case "member/suspend":
      return { ...next, members: state.members.map((x) => (x.id === action.id ? { ...x, status: action.suspended ? "suspended" : "active" } : x)) };
    case "orgStudent/reassign": {
      const row = state.orgStudents.find((s) => s.id === action.id);
      const coach = activeCoach(state, action.coachId);
      // Biten koçluk devredilmez: yeni koç, yeni bir davetle başlar.
      if (!row || !coach || row.status === "ended" || row.coachId === coach.id) return state;
      return {
        ...next,
        orgStudents: state.orgStudents.map((s) => (s.id === row.id ? { ...s, coachId: coach.id } : s)),
        audit: logged(state, ORG_ID, { actor: ORG_ADMIN, action: row.coachId ? "İlişki devredildi" : "Koç atandı", target: `${row.name} → ${coach.name}`, category: "iliski", result: "basarili" }),
      };
    }
    case "orgSettings/patch": {
      const changed = (Object.keys(action.patch) as (keyof OrgSettings)[]).filter((k) => JSON.stringify(action.patch[k]) !== JSON.stringify(state.orgSettings[k]));
      if (!changed.length) return state;
      // Koltuk artınca `pending_seat` ilişkiler sırayla etkinleşir (SAAS §4). Yalnızca prototip davranışı.
      let orgStudents = state.orgStudents;
      if (action.patch.seats !== undefined) {
        let free = action.patch.seats - state.orgStudents.filter((s) => s.status === "active" && s.billing === "org_pays").length;
        orgStudents = state.orgStudents.map((s) => {
          if (s.status === "pending_seat" && free > 0) {
            free--;
            return { ...s, status: "active" as const };
          }
          return s;
        });
      }
      return {
        ...next,
        orgStudents,
        orgSettings: { ...state.orgSettings, ...action.patch },
        audit: logged(state, ORG_ID, { actor: ORG_ADMIN, action: "Kurum ayarı değiştirildi", target: changed.map((k) => ORG_SETTING_LABEL[k]).join(", "), category: "ayar", result: "basarili" }),
      };
    }
    case "profile/patch":
      return { ...next, profile: { ...state.profile, ...action.patch } };
    case "coach/scale": {
      if (action.scale === state.coachScale) return state;
      const keep = <T extends { studentId: string }>(xs: T[]) => xs.filter((x) => !EXTRA_IDS.has(x.studentId));
      const base = { tasks: keep(state.tasks), exams: keep(state.exams), threads: keep(state.threads), relationships: keep(state.relationships) };
      return action.scale === "large"
        ? { ...next, coachScale: "large", tasks: [...base.tasks, ...EXTRA_DATA.tasks], exams: [...base.exams, ...EXTRA_DATA.exams], threads: [...base.threads, ...EXTRA_DATA.threads], relationships: [...base.relationships, ...EXTRA_DATA.relationships] }
        : { ...next, coachScale: "base", ...base };
    }
    case "guardian/levelPreview":
      return { ...next, guardianLevelPreview: action.level };
    /*
     * Hesap silme talebi kişinin kendi hesabına aittir; denetim kaydına yazılmaz. Yazılsaydı kurum ya da koç, bir
     * öğrencinin ya da velinin kişisel kararını kendi kaydında görürdü.
     */
    case "account/requestDeletion":
      if (state.deletionRequests[action.ctx]) return state;
      return { ...next, deletionRequests: { ...state.deletionRequests, [action.ctx]: { requestedAt: nowIso() } } };
    case "account/cancelDeletion": {
      if (!state.deletionRequests[action.ctx]) return state;
      const rest = { ...state.deletionRequests };
      delete rest[action.ctx];
      return { ...next, deletionRequests: rest };
    }
    case "account/consent": {
      const at = nowIso();
      const record = (purpose: ConsentRecord["purpose"], decision: ConsentRecord["decision"], version: string | null): ConsentRecord => ({ id: `onay-${state.seq}-${purpose}`, ctx: action.ctx, purpose, decision, version, at });
      const given = [record("privacy_notice_ack", "acknowledged", NOTICE_VERSION), record("terms_acceptance", "granted", TERMS_VERSION)];
      if (action.marketing) given.push(record("marketing_email", "granted", null));
      return { ...next, consents: [...given, ...state.consents] };
    }
    case "retention/setCoachNoteDays": {
      const prev = state.orgSettings.coachNoteRetentionDays;
      if (prev === action.days) return state;
      const label = (d: number) => COACH_NOTE_RETENTION_LABEL[d] ?? `${d} gün`;
      return {
        ...next,
        orgSettings: { ...state.orgSettings, coachNoteRetentionDays: action.days },
        audit: logged(state, ORG_ID, { actor: action.actor, action: "Koç notu saklama süresi değiştirildi", target: `${label(prev)} → ${label(action.days)}`, category: "ayar", result: "basarili" }),
      };
    }
    case "retention/purge": {
      const gone = state.retention.filter((r) => action.ids.includes(r.id));
      if (!gone.length) return state;
      const notes = gone.reduce((a, r) => a + r.noteCount, 0);
      return {
        ...next,
        retention: state.retention.filter((r) => !action.ids.includes(r.id)),
        audit: logged(state, ORG_ID, {
          actor: action.actor,
          action: "Koç notları silindi (saklama süresi)",
          target: gone.length === 1 ? `${gone[0]!.studentName} · ${notes} not` : `${gone.length} sona ermiş ilişki · ${notes} not`,
          category: "veri",
          result: "basarili",
        }),
      };
    }
    case "reset":
      return initialState;
  }
}
