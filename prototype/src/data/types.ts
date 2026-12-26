/** Prototip veri tipleri. Tasarlanan veri modelindeki tabloların sadeleştirilmiş, yalnızca arayüz için olan karşılıklarıdır. */

export type SubjectId = "mat" | "geo" | "fiz" | "kim" | "bio" | "tur" | "tar" | "cog" | "genel";
export type TaskType = "konu" | "soru" | "tekrar" | "deneme";
export type TaskStatus = "bekliyor" | "tamamlandi" | "kismen" | "atlandi";

export interface QuestionResult {
  d: number;
  y: number;
  b: number;
}

export interface Task {
  id: string;
  studentId: string;
  date: string; // YYYY-AA-GG (Türkiye takvim günü)
  subject: SubjectId;
  type: TaskType;
  /** Görev adı. Yoksa konu adı gösterilir (bkz. taskName). */
  title?: string;
  topic: string;
  /** Koçun yönergesi ya da öğrencinin kendi açıklaması; en fazla 280 karakter. */
  description?: string;
  targetQuestions?: number;
  targetMinutes: number;
  status: TaskStatus;
  /** Görevi kim oluşturdu: koçun atadığı görevin içeriği öğrencide kilitlidir. */
  source: "coach" | "self";
  /** Koç editöründe henüz atanmamış taslak görev; öğrenci görmez. */
  draft?: boolean;
  /**
   * Dosyadan yüklenen taslakta koçun seçmesi gerekenler (ör. "Ders anlaşılmadı: “Felsefe”"). Koç görevi
   * düzenleyip kaydedince silinir; o zamana kadar görev atanmaz.
   */
  review?: string[];
  result?: QuestionResult;
  actualMinutes?: number;
  note?: string;
  /**
   * Koç görevi plandan kaldırdı (ISO zaman). Öğrencinin kaydı olan görev silinmez, yalnızca kaldırılır: kayıt
   * korunur, görev planda ve haftalık sayılarda yer almaz, "Plandan kaldırılanlar" listesinde görünür (bkz. task-guard).
   * Kayıt, çalışma kaydı kapsamında kalır (selectors.ts, workRecords): ileride çalışma geçmişi ya da toplam emek
   * raporu yazılırsa kaldırılan görevin gerçek sonucu, süresi ve notu orada gösterilebilir.
   */
  removedAt?: string;
  /**
   * Görevi atayan koçluk. Ekranlar yazmaz; koçun yeni görevine veri katmanı yazar (reducer). Öğrencinin kendi görevinde
   * yoktur. Yazılı olmayan eski koç görevinin koçluğu gününden bulunur (bkz. access.ts, coachingOf).
   */
  relationshipId?: string;
}

export type ExamType = "TYT" | "AYT" | "YDT";

/** "brans": tek dersin denemesi. Genel netlere ve ortalamalara girmez, kendi dersinde ayrı gösterilir. */
export type ExamCoverage = "tam" | "brans";

export interface ExamResult {
  id: string;
  studentId: string;
  type: ExamType;
  /** Yoksa tam denemedir (eski kayıtlar). */
  coverage?: ExamCoverage;
  name: string;
  publisher?: string;
  date: string;
  sections: Record<string, QuestionResult>;
  enteredBy: "self" | "coach";
}

export interface Message {
  id: string;
  threadId: string;
  from: "student" | "coach";
  text: string;
  at: string; // ISO zaman
}

export interface Thread {
  id: string;
  studentId: string;
  coachId: string;
  messages: Message[];
  /** Son okunan mesaj zamanı, taraf başına. */
  readAt: { student: string; coach: string };
}

export interface Reflection {
  date: string;
  energy: 1 | 2 | 3 | 4 | 5;
  note: string;
  savedAt: string;
}

/** Veri modelindeki kanonik kapsam anahtarları */
export type ScopeKey =
  | "profile.basic"
  | "plans.manage"
  | "progress.read"
  | "exams.read"
  | "exams.write"
  | "history.past_exams"
  | "reflections.read"
  | "messages"
  | "ai_insights.use";

export type ScopeState = "on" | "off" | "pending_guardian";

export type RelationshipStatus = "active" | "pending_guardian" | "pending_seat" | "ended";

/** Koçluğu kim bitirdi. "guardian": veli onay vermedi, koçluk hiç başlamadı. */
export type EndedBy = "student" | "coach" | "guardian";

/** Koçun koçluğu bitirme nedeni: zorunlu, tek seçim. */
export type EndReason = "birlikte" | "tamamlandi" | "program" | "gorusme" | "diger";

export interface Relationship {
  id: string;
  studentId: string;
  coachId: string;
  orgId: string;
  status: RelationshipStatus;
  since: string;
  billing: "org_pays" | "student_pays" | "offline";
  scopes: Record<ScopeKey, ScopeState>;
  /**
   * İlişki nasıl kuruldu. Yoksa davetle ya da kurum atamasıyla. "auto": öğrenci "Bana koç atansın" dedi ve sistem,
   * "Öğrenci arıyorum" seçeneği açık koçlar arasından birini atadı (ürün sahibi kararı, 12 Aralık 2026).
   */
  origin?: "auto";
  /**
   * Bitiş bilgisi: yalnızca koçluk biterken yazılır, sonradan değişmez (bkz. state/relationship-end.ts). Eski kayıtta
   * bulunmayabilir. Gerekçeyi ve notu koç yazar; ikisi de yalnızca öğrencinin ekranlarında gösterilir.
   */
  endedAt?: string;
  endedBy?: EndedBy;
  /** Onay ya da koltuk beklerken bitti: koçluk hiç başlamadı. */
  neverStarted?: true;
  endReason?: EndReason;
  endNote?: string;
}

/** Öğrencinin koçunu değiştirme nedeni: zorunlu, tek seçim (ürün sahibi kararı, 12 Aralık 2026). */
export type CoachChangeReason = "plan" | "iletisim" | "gec_yanit" | "ders" | "diger";

/**
 * Öğrencinin "Koçumu değiştir" kaydı. Neden ve not koça gösterilmez; koça adsız ve toplu geri bildirim verilip
 * verilmeyeceği açık karardır (TASARIM_KARARLARI.md §19.1).
 * - route "auto": bağımsız ya da sistemin atadığı koç. Eski ilişki hemen biter, öğrenci arayan koçlardan yenisi atanır.
 * - route "org": kurum aracılığıyla kurulan ilişki. İstek kuruma gider, yeni koçu kurum atar; o zamana kadar ilişki sürer.
 */
export interface CoachChange {
  id: string;
  studentId: string;
  /** Değişikliği istenen ilişki (route "auto"da sona eren ilişki) */
  relationshipId: string;
  fromCoachId: string;
  reason: CoachChangeReason;
  /** İsteğe bağlı kısa açıklama; "diger" seçilince zorunlu. */
  note?: string;
  at: string;
  route: "auto" | "org";
  status: "done" | "pending" | "withdrawn";
  /** route "auto": yeni atanan koç */
  toCoachId?: string;
}

export type ApprovalKind = "scope_expansion" | "relationship_activation" | "subscription_purchase" | "ai_enable";

export interface GuardianApproval {
  id: string;
  kind: ApprovalKind;
  title: string;
  detail: string;
  requestedAt: string;
  /** withdrawn: öğrenci, veli yanıtlamadan isteği geri çekti */
  status: "pending" | "approved" | "declined" | "withdrawn";
  resolvedAt?: string;
  relationshipId?: string;
  scope?: ScopeKey;
}

export interface CoachNote {
  id: string;
  studentId: string;
  weekStart: string;
  text: string;
  /** Paylaşılan not öğrenciye görünür; özel notların öğrenciye görünürlüğü Q-09 ile açık karardır. */
  visibility: "shared" | "private";
  createdAt: string;
  /** Metni sonradan düzeltildiyse düzeltme anı */
  editedAt?: string;
  /** Notu yazan koçluk. Görevdeki gibi veri katmanı yazar; yazılı olmayan eski notunki yazıldığı günden bulunur. */
  relationshipId?: string;
}

export interface TemplateTask {
  day: number; // 0 = Pazartesi
  subject: SubjectId;
  type: TaskType;
  topic: string;
  targetQuestions?: number;
  targetMinutes: number;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  owner: "coach" | "org";
  audience: string;
  tasks: TemplateTask[];
  updatedAt: string;
  shared?: boolean;
}

export interface Invitation {
  id: string;
  email: string;
  displayName?: string;
  kind: "student" | "member";
  role?: MemberRole;
  status: "pending" | "accepted" | "expired" | "revoked";
  sentAt: string;
  expiresAt: string;
  scopes?: ScopeKey[];
  billing?: Relationship["billing"];
  invitedBy: string;
  /** Öğrenci davetinde, kabul edilince atanacak koç; null = sonra atanacak */
  coachId?: string | null;
  grade?: string;
  field?: string;
}

export type MemberRole = "owner" | "admin" | "coach" | "staff";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  status: "active" | "suspended";
  mfa: boolean;
  joinedAt: string;
  studentCount: number;
}

export interface AuditEvent {
  id: string;
  at: string;
  /** Olayın sahibi: kurum ya da bağımsız koç ("<koç>-solo"). Kurum yalnızca kendi olaylarını görür (`auditOf`). */
  orgId: string;
  actor: string;
  action: string;
  target: string;
  category: "uyelik" | "iliski" | "ayar" | "faturalama" | "veri" | "guvenlik";
  result: "basarili" | "reddedildi";
}

export interface StudentProfile {
  id: string;
  name: string;
  grade: "9" | "10" | "11" | "12" | "Mezun";
  field: "SAY" | "EA" | "SÖZ" | "DİL";
  targetYear: number;
  targets: string[];
  minor: boolean;
}
