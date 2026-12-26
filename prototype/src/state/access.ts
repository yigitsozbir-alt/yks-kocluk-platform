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
import type { CoachNote, ExamResult, Relationship, RelationshipStatus, ScopeKey, ScopeState, Task } from "@/data/types";
import { isoDay } from "@/lib/dates";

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
  | "calendar.write"
  | "relationship.end";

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
const OPEN = ["active", "pending_guardian", "pending_seat"] as const;
const EVER = ["active", "pending_guardian", "pending_seat", "ended"] as const;

const RULES: Record<Role, Partial<Record<AccessAction, Rule>>> = {
  // Öğrenci kendi verisini her zaman görür. Eski koçuyla yazışmasını okur ama yeni mesaj yazamaz. Koçluğunu, onay
  // beklerken de bitirebilir.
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
    "relationship.end": { rel: OPEN },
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
    "relationship.end": { rel: ACTIVE },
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

/** En son başlayan; aynı gün başlayanlardan sonra yazılan. */
const latest = (list: readonly Relationship[]) => list.reduce<Relationship | undefined>((best, r) => (!best || r.since >= best.since ? r : best), undefined);

/** Öğrenci ile koç arasındaki geçerli ilişki: varsa sürmekte olan, yoksa en son biten. */
export function relationshipOf(state: WithRelationships, studentId: string, coachId: string): Relationship | undefined {
  const all = state.relationships.filter((r) => r.studentId === studentId && r.coachId === coachId);
  const open = all.filter((r) => r.status !== "ended");
  return latest(open.length ? open : all);
}

/** Öğrencinin süren koçluğu; birden çoksa en son başlayan. Öğrenciye "koçun" diyen yerler koçu buradan alır. */
export function activeCoaching(state: WithRelationships, studentId: string): Relationship | undefined {
  return latest(state.relationships.filter((r) => r.studentId === studentId && r.status === "active"));
}

/** Kurum aracılığıyla kurulan koçluk. Bağımsız koçta kurum kimliği "<koç>-solo" biçimindedir. */
export const viaOrg = (rel: Relationship) => !rel.orgId.endsWith("-solo");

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

/* ---------------- Kaydın koçluğu ---------------- */

/** Koç görevi ya da koç notu. Kaydın günü: görevde görevin günü, notta yazıldığı gün. */
type CoachingRecord = Pick<Task, "studentId" | "relationshipId" | "date"> | Pick<CoachNote, "studentId" | "relationshipId" | "createdAt">;

/**
 * Kaydı yazan koçluk. Kimliği yazılı olmayan eski kayıt, kendi gününe kadar en son başlamış koçluğa sayılır; hiç
 * başlamamış koçluk (onay bekleyen ya da başlamadan biten) aday değildir. Yalnızca tarihe bakmak yetmez: biten
 * koçluğun koçu gelecek haftaya da görev atamış olabilir.
 */
export function coachingOf(state: WithRelationships, rec: CoachingRecord): Relationship | undefined {
  if (rec.relationshipId) return state.relationships.find((r) => r.id === rec.relationshipId);
  const day = "date" in rec ? rec.date : isoDay(new Date(rec.createdAt));
  return latest(state.relationships.filter((r) => r.studentId === rec.studentId && r.since <= day && (r.status === "active" || (r.status === "ended" && !r.neverStarted))));
}

/**
 * Koçluğu biten koçun görevi, haftası ne olursa olsun öğrenci için de kilitlidir (kullanıcı kararı, 25.12.2026):
 * işaretlenmez, değişmez, silinmez; geçmiş kaydı olarak okunur. Öğrencinin kendi görevi kilitlenmez.
 */
export function taskLocked(state: WithRelationships, t: Pick<Task, "source" | "studentId" | "relationshipId" | "date">): boolean {
  return t.source === "coach" && coachingOf(state, t)?.status === "ended";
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
