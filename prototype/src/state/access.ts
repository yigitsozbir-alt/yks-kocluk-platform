/**
 * Yetki kuralları: kim, hangi öğrencinin hangi bilgisiyle ne yapabilir?
 *
 * Bütün kurallar aşağıdaki RULES tablosundadır. Ekranlar ve reducer kararı `can` (evet/hayır) ya da `access`
 * (hayırsa nedeniyle) ile sorar; paylaşım izinlerini (`relationship.scopes`) kendileri okumaz. ESLint kuralı bunu
 * denetler. Tabloda yazmayan her şey yasaktır.
 *
 * Prototipte bu denetim yalnızca ekranları doğru tutar. Gerçek üründe aynı tablo sunucuda uygulanır; tarayıcıdaki
 * denetim tek başına koruma sayılmaz.
 */
import type { ExamResult, Relationship, RelationshipStatus, ScopeKey, ScopeState } from "@/data/types";

export type Role = "student" | "coach" | "guardian" | "org_admin";

export interface Actor {
  role: Role;
  id: string;
}

export type AccessAction =
  | "profile.read"
  | "messages.read"
  | "messages.write"
  | "plans.manage"
  | "progress.read"
  | "exams.read"
  | "exams.write"
  | "history.past_exams"
  | "reflections.read"
  | "notes.share"
  | "export.tasks"
  | "calendar.read"
  | "calendar.write";

/**
 * Neden "hayır"?
 * role: bu rolün böyle bir işi yok ya da veri başkasının · none: ilişki yok · pending: ilişki henüz başlamadı ·
 * ended: ilişki sona erdi · scope_pending: öğrenci açtı, veli onayı bekliyor · scope_off: öğrenci paylaşmıyor
 */
export type Denial = "role" | "none" | "pending" | "ended" | "scope_pending" | "scope_off";

export interface Access {
  ok: boolean;
  reason: Denial | null;
}

interface Rule {
  /** İlişkinin bulunması gereken durumlar. Yazılmamışsa ilişki aranmaz (öğrencinin kendi verisi). */
  rel?: readonly RelationshipStatus[];
  /** Öğrencinin açık tutması gereken paylaşımlar; hepsi gerekir. */
  scopes?: readonly ScopeKey[];
}

const ACTIVE = ["active"] as const;
const EVER = ["active", "pending_guardian", "pending_seat", "ended"] as const;

const RULES: Record<Role, Partial<Record<AccessAction, Rule>>> = {
  // Öğrenci kendi verisini her zaman görür. Eski koçuyla yazışmasını okur ama yeni mesaj yazamaz.
  student: {
    "profile.read": {},
    "messages.read": { rel: EVER },
    "messages.write": { rel: ACTIVE, scopes: ["messages"] },
    "plans.manage": {},
    "progress.read": {},
    "exams.read": {},
    "exams.write": {},
    "history.past_exams": {},
    "reflections.read": {},
    "export.tasks": {},
    "calendar.read": {},
  },
  // Koç yalnızca ilişki etkinken ve öğrencinin açtığı kadarını görür. İlişki bitince hepsi hemen kapanır.
  // Koçluk başlamadan (örneğin veli onayı beklerken) öğrencinin yalnızca adını bilir.
  coach: {
    "profile.read": { rel: ACTIVE, scopes: ["profile.basic"] },
    "messages.read": { rel: ACTIVE, scopes: ["messages"] },
    "messages.write": { rel: ACTIVE, scopes: ["messages"] },
    "plans.manage": { rel: ACTIVE, scopes: ["plans.manage"] },
    "progress.read": { rel: ACTIVE, scopes: ["progress.read"] },
    "exams.read": { rel: ACTIVE, scopes: ["exams.read"] },
    "exams.write": { rel: ACTIVE, scopes: ["exams.write"] },
    "history.past_exams": { rel: ACTIVE, scopes: ["exams.read", "history.past_exams"] },
    "reflections.read": { rel: ACTIVE, scopes: ["reflections.read"] },
    "notes.share": { rel: ACTIVE },
    "export.tasks": { rel: ACTIVE, scopes: ["plans.manage"] },
    "calendar.read": { rel: ACTIVE },
    "calendar.write": { rel: ACTIVE },
  },
  // Veli ve kurum yöneticisi öğrencinin tek tek kayıtlarına bu yoldan ulaşamaz; kendi ekranları özet gösterir.
  guardian: {},
  org_admin: {},
};

const ALLOWED: Access = { ok: true, reason: null };
const deny = (reason: Denial): Access => ({ ok: false, reason });

const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);

/** Yalnızca tabloda yazan kural. "constructor" gibi, nesnenin kendisinden gelen adlar kural sayılmaz. */
function ruleFor(role: Role, action: AccessAction): Rule | undefined {
  return own(RULES, role) && own(RULES[role], action) ? RULES[role][action] : undefined;
}

interface WithRelationships {
  relationships: readonly Relationship[];
}

/** Öğrenci ile koç arasındaki geçerli ilişki: varsa sürmekte olan, yoksa en son biten. */
export function relationshipOf(state: WithRelationships, studentId: string, coachId: string): Relationship | undefined {
  const all = state.relationships.filter((r) => r.studentId === studentId && r.coachId === coachId);
  const open = all.filter((r) => r.status !== "ended");
  const pool = open.length ? open : all;
  return pool.reduce<Relationship | undefined>((best, r) => (!best || r.since >= best.since ? r : best), undefined);
}

/** İzin var mı, yoksa neden yok? Mesajlarda öğrenci için `coachId` gerekir; koç yalnızca kendi ilişkisi üzerinden sorabilir. */
export function access(state: WithRelationships, actor: Actor, action: AccessAction, studentId: string, coachId?: string): Access {
  const rule = ruleFor(actor.role, action);
  if (!rule) return deny("role");
  if (actor.role === "student" && actor.id !== studentId) return deny("role");
  if (actor.role === "coach" && coachId !== undefined && coachId !== actor.id) return deny("role");
  if (!rule.rel) return ALLOWED;
  const coach = actor.role === "coach" ? actor.id : coachId;
  const rel = coach === undefined ? undefined : relationshipOf(state, studentId, coach);
  if (!rel) return deny("none");
  if (!rule.rel.includes(rel.status)) return deny(rel.status === "ended" ? "ended" : "pending");
  for (const key of rule.scopes ?? []) {
    const v = rel.scopes[key];
    if (v !== "on") return deny(v === "pending_guardian" ? "scope_pending" : "scope_off");
  }
  return ALLOWED;
}

export function can(state: WithRelationships, actor: Actor, action: AccessAction, studentId: string, coachId?: string): boolean {
  return access(state, actor, action, studentId, coachId).ok;
}

/**
 * Koçun görebildiği en eski deneme günü; null ise sınır yoktur. "Önceki denemeler" kapalıysa koçluğun başladığı
 * gündür: koç daha eskisini görmez, göremeyeceği kaydı da giremez. Yalnızca deneme izni varken anlamlıdır.
 */
export function examsFrom(state: WithRelationships, actor: Actor, studentId: string): string | null {
  if (actor.role !== "coach" || can(state, actor, "history.past_exams", studentId)) return null;
  return relationshipOf(state, studentId, actor.id)?.since ?? null;
}

/**
 * Denemenin türünü (tam ya da branş) kim değiştirebilir? Öğrenci bütün kayıtlarınınkini. Koç yalnızca kendi girdiği
 * kaydınkini, denemeleri görme ve deneme girme izni sürdükçe, görebildiği günler içinde; öğrencinin girdiği kayda dokunamaz.
 */
export function canConvertExam(state: WithRelationships, actor: Actor, exam: Pick<ExamResult, "studentId" | "date" | "enteredBy">): boolean {
  if (!can(state, actor, "exams.read", exam.studentId) || !can(state, actor, "exams.write", exam.studentId)) return false;
  if (actor.role !== "coach") return true;
  const from = examsFrom(state, actor, exam.studentId);
  return exam.enteredBy === "coach" && (from === null || exam.date >= from);
}

/** Öğrencinin koçlarından biri bunu görebiliyor mu? Öğrenciye "Koçun görüyor" diyen yerler bunu sorar. */
export function coachAccess(state: WithRelationships, studentId: string, action: AccessAction): Access {
  const all = state.relationships.filter((r) => r.studentId === studentId).map((r) => access(state, { role: "coach", id: r.coachId }, action, studentId));
  return all.find((a) => a.ok) ?? all.find((a) => a.reason === "scope_pending") ?? all[0] ?? deny("none");
}

/* ---------------- Paylaşım ayarının kendisi (izin kararı değil) ---------------- */

/** Bir paylaşım ayarının durumu. Yalnızca ayarı gösteren ekranlar içindir; "görebilir mi?" sorusu `can` ile sorulur. */
export function scopeState(rel: Relationship, key: ScopeKey): ScopeState {
  return rel.scopes[key];
}

/** Ayarı değiştirilmiş ilişki (kaynak nesne değişmez). */
export function withScope(rel: Relationship, key: ScopeKey, value: ScopeState): Relationship {
  return { ...rel, scopes: { ...rel.scopes, [key]: value } };
}

/* ---------------- Örnek hesaplar ---------------- */

/** Prototipin örnek öğrencisi (Elif) ve örnek koçu (Burak): öğrenci ve koç panelleri bu iki hesapla açılır. */
export const DEMO_STUDENT: Actor = { role: "student", id: "elif" };
export const DEMO_COACH: Actor = { role: "coach", id: "burak" };
