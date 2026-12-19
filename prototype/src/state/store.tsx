"use client";

/**
 * Prototip durum deposu. Tüm değişiklikler yalnızca bu tarayıcı sekmesinin belleğinde tutulur;
 * sayfa yenilenince örnek veriye döner. Sunucuya, veritabanına veya harici bir servise hiçbir şey
 * gönderilmez. Kapsam ve onay akışları gerçek bir yetkilendirme sağlamaz; yalnızca arayüzü gösterir.
 */
import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from "react";
import { DEMO_NOW, DEMO_TODAY } from "@/lib/dates";
import { ELIF_NOTES, ELIF_REFLECTIONS, ELIF, ELIF_GOAL } from "@/data/elif";
import { ALL_EXAMS, ALL_RELATIONSHIPS, ALL_TASKS, ALL_THREADS, EXTRA_DATA, EXTRA_IDS } from "@/data/roster";
import { AUTO_SCOPES } from "@/data/matching";
import { COACH_INVITATIONS, COACH_NOTE_RETENTION_LABEL, GUARDIAN_APPROVALS, INITIAL_SEATS, MEMBERS, MEMBER_INVITATIONS, ORG_STUDENTS, ORG_STUDENT_INVITATIONS, RETENTION_ITEMS, TEMPLATES, AUDIT_EVENTS } from "@/data/org";
import type {
  AuditEvent,
  CoachChange,
  CoachChangeReason,
  CoachNote,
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
import { applyCoachAction, importRemovableIds, type CoachTaskAction } from "./task-guard";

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
  /** Öğrencinin "Koçumu değiştir" kayıtları (neden ve not koça gösterilmez). Yalnızca bellekte. */
  coachChanges: CoachChange[];
  /**
   * Hesap silme talepleri (PRD J14): talep bekleme süresi boyunca iptal edilebilir. Bekleme süresinin uzunluğu
   * açık karardır; prototip bir bitiş tarihi hesaplamaz ve hiçbir şeyi silmez.
   */
  deletionRequests: Partial<Record<AccountCtx, { requestedAt: string }>>;
  /** Kurumun saklama süresi kapsamındaki kayıt grupları (/kurum/saklama) */
  retention: RetentionItem[];
  /** Artan sayaç: yeni kayıt kimlikleri için */
  seq: number;
}

const initialState: State = {
  tasks: ALL_TASKS,
  exams: ALL_EXAMS,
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
  coachChanges: [],
  coachScale: "base",
  deletionRequests: {},
  retention: RETENTION_ITEMS,
  seq: 1,
};

type Action =
  | { type: "task/upsert"; task: Task }
  | { type: "task/patch"; id: string; patch: Partial<Task> }
  | { type: "task/delete"; id: string }
  // Koçun işlemleri: öğrencinin kaydını hiçbir koşulda silmez ya da değiştirmez (bkz. task-guard).
  | CoachTaskAction
  | { type: "task/addMany"; tasks: Task[] }
  | { type: "task/assignDrafts"; studentId: string }
  /** Dosyadan program: `removeIds` (aynı haftaların bekleyen koç görevleri) kalkar, `tasks` eklenir — tek adımda. */
  | { type: "task/import"; studentId: string; removeIds: string[]; tasks: Task[]; kind: "xlsx" | "csv" | "pdf"; assigned: number }
  | { type: "exam/add"; exam: ExamResult }
  | { type: "exam/delete"; id: string }
  | { type: "message/send"; threadId: string; from: "student" | "coach"; text: string }
  | { type: "thread/read"; threadId: string; by: "student" | "coach" }
  | { type: "reflection/save"; reflection: Reflection }
  | { type: "scope/set"; relationshipId: string; scope: ScopeKey; value: "on" | "off"; requiresGuardian: boolean; actor: string }
  | { type: "relationship/end"; relationshipId: string }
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
  | { type: "approval/resolve"; id: string; approve: boolean }
  | { type: "note/add"; note: CoachNote }
  | { type: "template/upsert"; template: Template }
  | { type: "template/delete"; id: string }
  | { type: "invitation/add"; invitation: Invitation }
  | { type: "orgInvitation/add"; invitation: Invitation }
  | { type: "coach/capacity"; coachId: string; capacity: number | null }
  | { type: "invitation/revoke"; id: string }
  | { type: "invitation/resend"; id: string }
  | { type: "member/role"; id: string; role: MemberRole }
  | { type: "member/remove"; id: string }
  | { type: "member/suspend"; id: string; suspended: boolean }
  | { type: "orgStudent/reassign"; id: string; coachId: string }
  | { type: "orgSettings/patch"; patch: Partial<OrgSettings> }
  | { type: "profile/patch"; patch: Partial<AcademicProfile> }
  | { type: "coach/scale"; scale: "base" | "large" }
  | { type: "guardian/levelPreview"; level: "L1" | "L2" }
  | { type: "audit/add"; event: Omit<AuditEvent, "id" | "at"> }
  | { type: "account/requestDeletion"; ctx: AccountCtx }
  | { type: "account/cancelDeletion"; ctx: AccountCtx }
  | { type: "retention/setCoachNoteDays"; days: number; actor: string }
  | { type: "retention/purge"; ids: string[]; actor: string }
  | { type: "reset" };

const SCOPE_TEXT: Partial<Record<ScopeKey, string>> = {
  "exams.write": "Koçun deneme sonucu girebilmesi",
  "reflections.read": "Koçun gün sonu notlarını görebilmesi",
  "history.past_exams": "Koçun ilişki öncesi denemeleri görebilmesi",
  "ai_insights.use": "Koçun yapay zekâ asistanını kullanabilmesi",
};

function nowIso() {
  // Prototipin sabit saatine, oturumda geçen süre eklenir (mesaj sıralaması doğal görünsün diye).
  return new Date(DEMO_NOW.getTime() + (Date.now() % 3_600_000)).toISOString();
}

function auditEvent(state: State, e: Omit<AuditEvent, "id" | "at">): AuditEvent {
  return { ...e, id: `a-new-${state.seq}`, at: nowIso() };
}

/** Biten bir ilişki için bekleyen veli onayı artık anlamsızdır; velinin bekleyen listesinden kalkar. */
function dropPendingFor(approvals: GuardianApproval[], relationshipId: string): GuardianApproval[] {
  return approvals.filter((a) => !(a.relationshipId === relationshipId && a.status === "pending"));
}

function reducer(state: State, action: Action): State {
  const next = { ...state, seq: state.seq + 1 };
  switch (action.type) {
    case "task/upsert": {
      const exists = state.tasks.some((t) => t.id === action.task.id);
      return { ...next, tasks: exists ? state.tasks.map((t) => (t.id === action.task.id ? action.task : t)) : [...state.tasks, action.task] };
    }
    case "task/patch":
      return { ...next, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t)) };
    case "task/delete":
      return { ...next, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case "task/coachEdit":
    case "task/coachDelete":
    case "task/coachRemove":
    case "task/coachRestore": {
      // Kaydı koruyamayan işlem hiç uygulanmaz; arayüz aynı denetimi önceden yapar ve nedenini söyler.
      const tasks = applyCoachAction(state.tasks, action);
      return tasks === state.tasks ? state : { ...next, tasks };
    }
    case "task/addMany":
      return { ...next, tasks: [...state.tasks, ...action.tasks] };
    case "task/assignDrafts":
      return {
        ...next,
        // Seçim bekleyen (review) taslaklar atanmaz; koç düzeltene kadar taslakta kalır.
        tasks: state.tasks.map((t) => (t.studentId === action.studentId && t.draft && !t.review?.length ? { ...t, draft: false } : t)),
        audit: [auditEvent(state, { actor: "Burak Aydın", action: "Haftalık plan atandı", target: `${action.studentId === "elif" ? "Elif Aksoy" : "Öğrenci"} · taslak görevler`, category: "iliski", result: "basarili" }), ...state.audit],
      };
    case "task/import": {
      // Aynı içe aktarma ikinci kez gelirse (çift tık, yeniden gönderme) hiçbir şey değişmez: görev kimlikleri önizlemeye özgüdür.
      const ids = new Set(state.tasks.map((t) => t.id));
      if (action.tasks.some((t) => ids.has(t.id))) return state;
      // Görevler yalnızca seçili öğrenciye eklenir; kaldırılacaklar da yalnızca onun görevlerinden seçilir.
      if (action.tasks.some((t) => t.studentId !== action.studentId)) return state;
      // Öğrencinin kaydı olan görev (işaret, sonuç, süre ya da not) dosyayla değiştirilirken de silinmez.
      const remove = importRemovableIds(state.tasks, action.studentId, action.removeIds);
      const who = action.studentId === "elif" ? "Elif Aksoy" : "Öğrenci";
      const what = action.kind === "pdf" ? "PDF" : action.kind === "csv" ? "CSV" : "Excel";
      return {
        ...next,
        tasks: [...state.tasks.filter((t) => !remove.has(t.id)), ...action.tasks],
        audit: [
          auditEvent(state, {
            actor: "Burak Aydın",
            action: action.assigned ? "Dosyadan program atandı" : "Dosyadan program taslağa eklendi",
            target: `${who} · ${what} dosyası · ${action.tasks.length} görev${remove.size ? `, ${remove.size} görev değişti` : ""}`,
            category: "iliski",
            result: "basarili",
          }),
          ...state.audit,
        ],
      };
    }
    case "exam/add":
      return { ...next, exams: [...state.exams, action.exam] };
    case "exam/delete":
      return { ...next, exams: state.exams.filter((e) => e.id !== action.id) };
    case "message/send": {
      const at = nowIso();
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
    case "thread/read":
      return {
        ...next,
        threads: state.threads.map((th) => {
          if (th.id !== action.threadId) return th;
          const last = th.messages[th.messages.length - 1];
          return last ? { ...th, readAt: { ...th.readAt, [action.by]: last.at } } : th;
        }),
      };
    case "reflection/save":
      return { ...next, reflections: [...state.reflections.filter((r) => r.date !== action.reflection.date), action.reflection] };
    case "scope/set": {
      const rel = state.relationships.find((r) => r.id === action.relationshipId);
      if (!rel) return state;
      const narrowing = action.value === "off";
      const value = narrowing ? "off" : action.requiresGuardian ? "pending_guardian" : "on";
      let approvals = state.approvals;
      if (narrowing) {
        approvals = approvals.map((a) => (a.status === "pending" && a.relationshipId === rel.id && a.scope === action.scope ? { ...a, status: "declined", resolvedAt: nowIso() } : a));
      } else if (action.requiresGuardian) {
        approvals = [
          {
            id: `ap-new-${state.seq}`,
            kind: "scope_expansion",
            title: SCOPE_TEXT[action.scope] ?? `Kapsam genişletme: ${action.scope}`,
            detail: `Elif, koçuyla paylaştığı verileri genişletmek istiyor (${action.scope}). Onaylamazsanız paylaşım kapalı kalır.`,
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
        relationships: state.relationships.map((r) => (r.id === rel.id ? { ...r, scopes: { ...r.scopes, [action.scope]: value } } : r)),
        audit: [
          auditEvent(state, {
            actor: action.actor,
            action: narrowing ? "Paylaşım kapsamı daraltıldı" : action.requiresGuardian ? "Kapsam genişletme istendi (veli onayı bekliyor)" : "Paylaşım kapsamı genişletildi",
            target: action.scope,
            category: "iliski",
            result: "basarili",
          }),
          ...state.audit,
        ],
      };
    }
    case "relationship/end":
      return {
        ...next,
        relationships: state.relationships.map((r) => (r.id === action.relationshipId ? { ...r, status: "ended" } : r)),
        approvals: dropPendingFor(state.approvals, action.relationshipId),
        coachChanges: state.coachChanges.map((c) => (c.relationshipId === action.relationshipId && c.status === "pending" ? { ...c, status: "withdrawn" } : c)),
      };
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
      if (!old || old.coachId === action.toCoachId) return state;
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
      const approvals = dropPendingFor(state.approvals, old.id);
      return {
        ...next,
        relationships: [...state.relationships.map((r) => (r.id === old.id ? { ...r, status: "ended" as const } : r)), rel],
        approvals: action.minor ? [approval, ...approvals] : approvals,
        coachChanges: [change, ...state.coachChanges],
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
    case "approval/resolve": {
      const ap = state.approvals.find((a) => a.id === action.id);
      if (!ap) return state;
      const resolved: GuardianApproval = { ...ap, status: action.approve ? "approved" : "declined", resolvedAt: nowIso() };
      // Kurumun denetim kaydına yalnızca kurumla kurulan ilişkilerin onayları yazılır; bağımsız koçla ilişki kurumu ilgilendirmez.
      const apRel = ap.relationshipId ? state.relationships.find((r) => r.id === ap.relationshipId) : undefined;
      const orgAudit = !apRel || apRel.orgId === "kavsak";
      return {
        ...next,
        approvals: state.approvals.map((a) => (a.id === ap.id ? resolved : a)),
        relationships:
          ap.relationshipId && ap.scope
            ? state.relationships.map((r) => (r.id === ap.relationshipId && ap.scope ? { ...r, scopes: { ...r.scopes, [ap.scope]: action.approve ? "on" : "off" } } : r))
            : ap.relationshipId && ap.kind === "relationship_activation"
              ? // Koçluk ilişkisi onayı: onaylanınca ilişki etkinleşir, reddedilince kurulmaz (yalnızca bekleyen ilişki için).
                state.relationships.map((r) => (r.id === ap.relationshipId && r.status === "pending_guardian" ? { ...r, status: action.approve ? "active" : "ended" } : r))
              : state.relationships,
        audit: orgAudit ? [auditEvent(state, { actor: "Ayşe Aksoy (veli)", action: action.approve ? "Veli onayı verildi" : "Veli onayı reddedildi", target: ap.title, category: "iliski", result: "basarili" }), ...state.audit] : state.audit,
      };
    }
    case "note/add":
      return { ...next, notes: [action.note, ...state.notes] };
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
            audit: [auditEvent(state, { actor: action.invitation.invitedBy, action: "Üye davet edildi", target: action.invitation.displayName ?? action.invitation.email, category: "uyelik", result: "basarili" }), ...state.audit],
          }
        : { ...next, coachInvitations: [action.invitation, ...state.coachInvitations] };
    case "orgInvitation/add":
      return {
        ...next,
        orgInvitations: [action.invitation, ...state.orgInvitations],
        audit: [auditEvent(state, { actor: action.invitation.invitedBy, action: "Öğrenci daveti gönderildi", target: action.invitation.displayName ?? "Yeni öğrenci", category: "iliski", result: "basarili" }), ...state.audit],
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
    case "member/role": {
      const m = state.members.find((x) => x.id === action.id);
      return {
        ...next,
        members: state.members.map((x) => (x.id === action.id ? { ...x, role: action.role } : x)),
        audit: m ? [auditEvent(state, { actor: "Derya Şen", action: "Rol değiştirildi", target: m.name, category: "uyelik", result: "basarili" }), ...state.audit] : state.audit,
      };
    }
    case "member/remove": {
      const m = state.members.find((x) => x.id === action.id);
      return {
        ...next,
        members: state.members.filter((x) => x.id !== action.id),
        audit: m ? [auditEvent(state, { actor: "Derya Şen", action: "Üye kurumdan çıkarıldı", target: m.name, category: "uyelik", result: "basarili" }), ...state.audit] : state.audit,
      };
    }
    case "member/suspend":
      return { ...next, members: state.members.map((x) => (x.id === action.id ? { ...x, status: action.suspended ? "suspended" : "active" } : x)) };
    case "orgStudent/reassign": {
      const row = state.orgStudents.find((s) => s.id === action.id);
      const coach = state.members.find((m) => m.id === action.coachId);
      return {
        ...next,
        orgStudents: state.orgStudents.map((s) => (s.id === action.id ? { ...s, coachId: action.coachId } : s)),
        audit: row && coach ? [auditEvent(state, { actor: "Derya Şen", action: row.coachId ? "İlişki devredildi" : "Koç atandı", target: `${row.name} → ${coach.name}`, category: "iliski", result: "basarili" }), ...state.audit] : state.audit,
      };
    }
    case "orgSettings/patch": {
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
        audit: [auditEvent(state, { actor: "Derya Şen", action: "Kurum ayarı değiştirildi", target: Object.keys(action.patch).join(", "), category: "ayar", result: "basarili" }), ...state.audit],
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
    case "audit/add":
      return { ...next, audit: [auditEvent(state, action.event), ...state.audit] };
    /*
     * Hesap silme talebi kişinin kendi hesabına aittir. `state.audit` kurumun denetim kaydıdır (/kurum/denetim);
     * kişisel hesap işlemleri oraya yazılmaz, yoksa kurum bir öğrencinin ya da velinin kişisel kararını görürdü.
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
    case "retention/setCoachNoteDays": {
      const prev = state.orgSettings.coachNoteRetentionDays;
      if (prev === action.days) return state;
      const label = (d: number) => COACH_NOTE_RETENTION_LABEL[d] ?? `${d} gün`;
      return {
        ...next,
        orgSettings: { ...state.orgSettings, coachNoteRetentionDays: action.days },
        audit: [auditEvent(state, { actor: action.actor, action: "Koç notu saklama süresi değiştirildi", target: `${label(prev)} → ${label(action.days)}`, category: "ayar", result: "basarili" }), ...state.audit],
      };
    }
    case "retention/purge": {
      const gone = state.retention.filter((r) => action.ids.includes(r.id));
      if (!gone.length) return state;
      const notes = gone.reduce((a, r) => a + r.noteCount, 0);
      return {
        ...next,
        retention: state.retention.filter((r) => !action.ids.includes(r.id)),
        audit: [
          auditEvent(state, {
            actor: action.actor,
            action: "Koç notları silindi (saklama süresi)",
            target: gone.length === 1 ? `${gone[0]!.studentName} · ${notes} not` : `${gone.length} sona ermiş ilişki · ${notes} not`,
            category: "veri",
            result: "basarili",
          }),
          ...state.audit,
        ],
      };
    }
    case "reset":
      return initialState;
  }
}

interface StoreValue {
  state: State;
  dispatch: (a: Action) => void;
  nextId: (prefix: string) => string;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const nextId = useCallback((prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, []);
  const value = useMemo(() => ({ state, dispatch, nextId }), [state, nextId]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error("useStore, StoreProvider içinde kullanılmalı");
  return v;
}

export type { Action };
