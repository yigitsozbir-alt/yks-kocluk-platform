/**
 * SENTETİK VERİ — "Kavşak Eğitim" örnek kurumu: üyeler, öğrenci ilişkileri, şablonlar,
 * davetler, denetim kaydı ve veli onayları. Gerçek bir kurumla ilgisi yoktur.
 */
import { addDays, DEMO_TODAY } from "@/lib/dates";
import { ALL_RELATIONSHIPS, ROSTER, hashSeed, rng } from "./roster";
import type { AuditEvent, GuardianApproval, Invitation, Member, Relationship, Template } from "./types";

export const MEMBERS: Member[] = [
  { id: "derya", name: "Derya Şen", email: "derya.sen@example.com", role: "owner", status: "active", mfa: true, joinedAt: "2026-06-02", studentCount: 0 },
  { id: "gokhan", name: "Gökhan Tan", email: "gokhan.tan@example.com", role: "admin", status: "active", mfa: true, joinedAt: "2026-06-05", studentCount: 0 },
  { id: "burak", name: "Burak Aydın", email: "burak.aydin@example.com", role: "coach", status: "active", mfa: true, joinedAt: "2026-06-10", studentCount: 24 },
  { id: "pinar", name: "Pınar Ekinci", email: "pinar.ekinci@example.com", role: "coach", status: "active", mfa: true, joinedAt: "2026-06-12", studentCount: 18 },
  { id: "tolga", name: "Tolga Arı", email: "tolga.ari@example.com", role: "coach", status: "active", mfa: true, joinedAt: "2026-07-01", studentCount: 15 },
  { id: "hande", name: "Hande Yalçın", email: "hande.yalcin@example.com", role: "coach", status: "active", mfa: true, joinedAt: "2026-07-08", studentCount: 14 },
  { id: "serkan", name: "Serkan Oral", email: "serkan.oral@example.com", role: "coach", status: "active", mfa: false, joinedAt: "2026-08-19", studentCount: 12 },
  { id: "esra", name: "Esra Bilgin", email: "esra.bilgin@example.com", role: "coach", status: "suspended", mfa: true, joinedAt: "2026-08-25", studentCount: 12 },
  { id: "cem", name: "Cem Uysal", email: "cem.uysal@example.com", role: "staff", status: "active", mfa: false, joinedAt: "2026-09-03", studentCount: 0 },
];

export const ROLE_LABEL: Record<Member["role"], string> = {
  owner: "Sahip",
  admin: "Yönetici",
  coach: "Koç",
  staff: "Personel",
};

const FIRST = ["Aras", "Bade", "Cansu", "Doruk", "Ekin", "Feyza", "Gizem", "Hakan", "Işıl", "Jale", "Koray", "Lale", "Mina", "Oğuz", "Pelin", "Rüzgar", "Sena", "Taylan", "Ufuk", "Vera", "Yağmur", "Zehra", "Batu", "Çağla", "Deniz", "Efe", "Gül", "Harun", "İlke", "Kuzey", "Meltem", "Nazlı", "Ozan", "Poyraz", "Rana", "Sarp", "Tuana", "Utku", "Yaren", "Ilgaz"];
const LAST = ["Acar", "Balcı", "Cengiz", "Duman", "Eren", "Feyzi", "Gök", "Hızlı", "Işık", "Kara", "Lider", "Metin", "Nas", "Oral", "Pak", "Saygı", "Tuna", "Ünal", "Vural", "Yalın", "Zengin", "Akın", "Bozkurt", "Çınar", "Dinç"];

export interface OrgStudentRow {
  id: string;
  name: string;
  /** null: kuruma katıldı, koç ataması bekliyor */
  coachId: string | null;
  grade: string;
  field: string;
  status: Relationship["status"];
  billing: Relationship["billing"];
  since: string;
  lastActivity: string;
}

function buildOrgStudents(): OrgStudentRow[] {
  // Sistemin atadığı öğrenci koçun bireysel öğrencisidir (ödeme bireysel); kurumun listesine girmez.
  const rows: OrgStudentRow[] = ROSTER.filter((s) => s.origin !== "auto").map((s) => ({
    id: s.id,
    name: s.name,
    coachId: "burak",
    grade: s.grade,
    field: s.field,
    status: s.relationshipStatus,
    billing: "org_pays",
    // Koçun ve öğrencinin gördüğü gün.
    since: ALL_RELATIONSHIPS.find((r) => r.studentId === s.id && r.coachId === "burak")!.since,
    lastActivity: s.lastActivity,
  }));
  const load: [string, number][] = [
    ["pinar", 18],
    ["tolga", 15],
    ["hande", 14],
    ["serkan", 12],
    ["esra", 12],
  ];
  const r = rng(hashSeed("kavsak-students"));
  let i = 0;
  for (const [coachId, n] of load) {
    for (let k = 0; k < n; k++) {
      const name = `${FIRST[(i * 7) % FIRST.length]} ${LAST[(i * 11) % LAST.length]}`;
      const daysIdle = Math.floor(r() * r() * 8);
      rows.push({
        id: `s-${i}`,
        name,
        coachId,
        grade: ["11", "12", "12", "12", "Mezun"][Math.floor(r() * 5)]!,
        field: ["SAY", "SAY", "EA", "EA", "SÖZ", "DİL"][Math.floor(r() * 6)]!,
        status: "active",
        billing: r() < 0.85 ? "org_pays" : "student_pays",
        since: ["2026-07-14", "2026-08-03", "2026-09-01", "2026-09-15", "2026-10-06", "2026-11-02"][Math.floor(r() * 6)]!,
        lastActivity: new Date(`${addDays(DEMO_TODAY, -daysIdle)}T${String(9 + Math.floor(r() * 10)).padStart(2, "0")}:00:00+03:00`).toISOString(),
      });
      i++;
    }
  }
  // Koltuk bekleyen ve veli onayı bekleyen örnek ilişkiler
  const pending: [string, Relationship["status"]][] = [
    ["Bora Yener", "pending_seat"],
    ["Ada Kurtul", "pending_seat"],
    ["Selim Ateşoğlu", "pending_guardian"],
    ["Ela Karadağ", "pending_guardian"],
  ];
  // Kurum davet koduyla katılmış, henüz koç atanmamış öğrenciler (koltuk tüketir).
  (["Nehir Kalkan", "Alp Demirtaş", "Duru Sezgin"] as const).forEach((name, k) =>
    rows.push({ id: `u-${k}`, name, coachId: null, grade: ["12", "11", "Mezun"][k]!, field: ["EA", "SAY", "SAY"][k]!, status: "active", billing: "org_pays", since: addDays(DEMO_TODAY, -1 - k), lastActivity: new Date(`${addDays(DEMO_TODAY, -1 - k)}T16:00:00+03:00`).toISOString() }),
  );
  pending.forEach(([name, status], k) =>
    rows.push({ id: `p-${k}`, name, coachId: k % 2 ? "pinar" : "tolga", grade: "12", field: "SAY", status, billing: "org_pays", since: addDays(DEMO_TODAY, -2 - k), lastActivity: new Date(`${addDays(DEMO_TODAY, -2 - k)}T11:00:00+03:00`).toISOString() }),
  );
  return rows;
}

export const ORG_STUDENTS: OrgStudentRow[] = buildOrgStudents();

/** Başlangıçta kurumun koltukları tam dolu: "koltuk dolu" ve `pending_seat` durumlarını göstermek için. */
export const INITIAL_SEATS = ORG_STUDENTS.filter((s) => s.status === "active" && s.billing === "org_pays").length;

export const TEMPLATES: Template[] = [
  {
    id: "tpl-tyt-temel",
    name: "TYT temel hafta",
    description: "12. sınıf için dengeli TYT haftası: her gün paragraf, matematik ağırlıklı.",
    owner: "coach",
    audience: "12. sınıf · TYT",
    updatedAt: "2026-11-28T10:00:00+03:00",
    tasks: [
      { day: 0, subject: "tur", type: "soru", topic: "Paragraf", targetQuestions: 30, targetMinutes: 40 },
      { day: 0, subject: "mat", type: "soru", topic: "Problemler", targetQuestions: 30, targetMinutes: 50 },
      { day: 1, subject: "tur", type: "soru", topic: "Paragraf", targetQuestions: 30, targetMinutes: 40 },
      { day: 1, subject: "fiz", type: "konu", topic: "Kuvvet ve hareket", targetMinutes: 45 },
      { day: 2, subject: "mat", type: "konu", topic: "Fonksiyonlar", targetMinutes: 60 },
      { day: 2, subject: "kim", type: "soru", topic: "Mol kavramı", targetQuestions: 20, targetMinutes: 35 },
      { day: 3, subject: "geo", type: "soru", topic: "Üçgenler", targetQuestions: 25, targetMinutes: 45 },
      { day: 3, subject: "tar", type: "tekrar", topic: "İnkılaplar", targetMinutes: 25 },
      { day: 4, subject: "bio", type: "konu", topic: "Hücre", targetMinutes: 40 },
      { day: 4, subject: "cog", type: "soru", topic: "Harita bilgisi", targetQuestions: 20, targetMinutes: 25 },
      { day: 5, subject: "genel", type: "deneme", topic: "TYT deneme", targetQuestions: 120, targetMinutes: 165 },
      { day: 6, subject: "mat", type: "tekrar", topic: "Deneme analizi", targetMinutes: 60 },
    ],
  },
  {
    id: "tpl-ayt-say",
    name: "AYT Sayısal yoğun hafta",
    description: "Türev–integral bloğu ve fen setleri; cumartesi AYT denemesi.",
    owner: "coach",
    audience: "12. sınıf · SAY",
    updatedAt: "2026-12-01T09:30:00+03:00",
    tasks: [
      { day: 0, subject: "mat", type: "soru", topic: "Türev", targetQuestions: 40, targetMinutes: 60 },
      { day: 0, subject: "fiz", type: "soru", topic: "Elektrik", targetQuestions: 20, targetMinutes: 40 },
      { day: 1, subject: "mat", type: "soru", topic: "Türev uygulamaları", targetQuestions: 40, targetMinutes: 60 },
      { day: 1, subject: "kim", type: "konu", topic: "Kimyasal tepkimeler", targetMinutes: 45 },
      { day: 2, subject: "mat", type: "konu", topic: "İntegral", targetMinutes: 60 },
      { day: 2, subject: "bio", type: "soru", topic: "Kalıtım", targetQuestions: 25, targetMinutes: 35 },
      { day: 3, subject: "geo", type: "soru", topic: "Çember", targetQuestions: 25, targetMinutes: 45 },
      { day: 3, subject: "fiz", type: "konu", topic: "Manyetizma", targetMinutes: 45 },
      { day: 4, subject: "kim", type: "soru", topic: "Asit-baz", targetQuestions: 25, targetMinutes: 40 },
      { day: 5, subject: "genel", type: "deneme", topic: "AYT deneme", targetQuestions: 80, targetMinutes: 180 },
      { day: 6, subject: "mat", type: "tekrar", topic: "Haftalık tekrar", targetMinutes: 60 },
    ],
  },
  {
    id: "tpl-deneme",
    name: "Deneme haftası",
    description: "İki deneme ve ayrıntılı analiz; konu çalışması hafif.",
    owner: "coach",
    audience: "Tüm alanlar",
    updatedAt: "2026-11-15T18:00:00+03:00",
    tasks: [
      { day: 1, subject: "genel", type: "deneme", topic: "TYT deneme", targetQuestions: 120, targetMinutes: 165 },
      { day: 2, subject: "mat", type: "tekrar", topic: "TYT analizi", targetMinutes: 60 },
      { day: 4, subject: "genel", type: "deneme", topic: "AYT deneme", targetQuestions: 80, targetMinutes: 180 },
      { day: 5, subject: "mat", type: "tekrar", topic: "AYT analizi", targetMinutes: 60 },
    ],
  },
  {
    id: "tpl-11-tekrar",
    name: "11. sınıf tekrar haftası",
    description: "Okul yoğunluğuna uygun, günde iki kısa görev.",
    owner: "org",
    audience: "11. sınıf",
    shared: true,
    updatedAt: "2026-10-20T12:00:00+03:00",
    tasks: [
      { day: 0, subject: "mat", type: "tekrar", topic: "Fonksiyonlar", targetMinutes: 30 },
      { day: 0, subject: "tur", type: "soru", topic: "Paragraf", targetQuestions: 20, targetMinutes: 25 },
      { day: 2, subject: "geo", type: "tekrar", topic: "Üçgenler", targetMinutes: 30 },
      { day: 2, subject: "fiz", type: "tekrar", topic: "Kuvvet", targetMinutes: 30 },
      { day: 4, subject: "kim", type: "tekrar", topic: "Atom", targetMinutes: 30 },
      { day: 4, subject: "bio", type: "tekrar", topic: "Hücre", targetMinutes: 30 },
    ],
  },
  {
    id: "tpl-mezun",
    name: "Mezun yoğun program",
    description: "Tam gün çalışan mezunlar için 6 günlük blok program.",
    owner: "org",
    audience: "Mezun",
    shared: false,
    updatedAt: "2026-09-12T12:00:00+03:00",
    tasks: [
      { day: 0, subject: "mat", type: "soru", topic: "Problemler", targetQuestions: 40, targetMinutes: 60 },
      { day: 1, subject: "fiz", type: "soru", topic: "Dalgalar", targetQuestions: 20, targetMinutes: 40 },
      { day: 2, subject: "kim", type: "soru", topic: "Gazlar", targetQuestions: 20, targetMinutes: 40 },
      { day: 3, subject: "bio", type: "soru", topic: "Ekosistem", targetQuestions: 20, targetMinutes: 40 },
      { day: 4, subject: "tur", type: "soru", topic: "Paragraf", targetQuestions: 40, targetMinutes: 50 },
      { day: 5, subject: "genel", type: "deneme", topic: "TYT deneme", targetQuestions: 120, targetMinutes: 165 },
    ],
  },
];

export const COACH_INVITATIONS: Invitation[] = [
  { id: "inv-1", email: "deniz.t@example.com", displayName: "Deniz T.", kind: "student", coachId: "burak", status: "pending", sentAt: "2026-12-06T15:20:00+03:00", expiresAt: "2026-12-13T15:20:00+03:00", scopes: ["profile.basic", "plans.manage", "progress.read", "exams.read", "messages"], billing: "org_pays", invitedBy: "Burak Aydın" },
  { id: "inv-2", email: "ipek.s@example.com", displayName: "İpek S.", kind: "student", coachId: "burak", status: "pending", sentAt: "2026-12-02T11:05:00+03:00", expiresAt: "2026-12-09T11:05:00+03:00", scopes: ["profile.basic", "plans.manage", "progress.read", "exams.read", "messages"], billing: "org_pays", invitedBy: "Burak Aydın" },
  { id: "inv-3", email: "alp.y@example.com", displayName: "Alp Y.", kind: "student", coachId: "burak", status: "expired", sentAt: "2026-11-20T10:00:00+03:00", expiresAt: "2026-11-27T10:00:00+03:00", scopes: ["profile.basic", "plans.manage", "progress.read", "messages"], billing: "student_pays", invitedBy: "Burak Aydın" },
  { id: "inv-4", email: "asya.aksu@example.com", displayName: "Asya Aksu", kind: "student", coachId: "burak", status: "accepted", sentAt: "2026-12-03T09:00:00+03:00", expiresAt: "2026-12-10T09:00:00+03:00", scopes: ["profile.basic", "plans.manage", "progress.read", "exams.read", "messages"], billing: "org_pays", invitedBy: "Burak Aydın" },
];

/** Kurum yöneticisinin doğrudan gönderdiği öğrenci davetleri (koç atamasıyla ya da atamasız). */
export const ORG_STUDENT_INVITATIONS: Invitation[] = [
  { id: "oinv-1", email: "veli.ornek1@example.com", displayName: "Kerem Ö.", kind: "student", status: "pending", sentAt: "2026-12-07T12:00:00+03:00", expiresAt: "2026-12-14T12:00:00+03:00", billing: "org_pays", invitedBy: "Derya Şen", coachId: "pinar", grade: "12", field: "SAY" },
  { id: "oinv-2", email: "ogrenci.ornek2@example.com", displayName: "Lina A.", kind: "student", status: "pending", sentAt: "2026-12-04T09:30:00+03:00", expiresAt: "2026-12-11T09:30:00+03:00", billing: "org_pays", invitedBy: "Gökhan Tan", coachId: null, grade: "11", field: "EA" },
  { id: "oinv-3", email: "ogrenci.ornek3@example.com", displayName: "Mert K.", kind: "student", status: "expired", sentAt: "2026-11-24T15:00:00+03:00", expiresAt: "2026-12-01T15:00:00+03:00", billing: "student_pays", invitedBy: "Derya Şen", coachId: "tolga", grade: "Mezun", field: "SAY" },
];

export const MEMBER_INVITATIONS: Invitation[] = [
  { id: "minv-1", email: "koc.aday@example.com", displayName: "Kübra Aday", kind: "member", role: "coach", status: "pending", sentAt: "2026-12-05T14:00:00+03:00", expiresAt: "2026-12-12T14:00:00+03:00", invitedBy: "Derya Şen" },
  { id: "minv-2", email: "sekreter@example.com", displayName: "Okan Bal", kind: "member", role: "staff", status: "pending", sentAt: "2026-12-07T10:30:00+03:00", expiresAt: "2026-12-14T10:30:00+03:00", invitedBy: "Gökhan Tan" },
];

const ORG_EVENTS: Omit<AuditEvent, "orgId">[] = [
  { id: "a1", at: "2026-12-08T11:02:00+03:00", actor: "Burak Aydın", action: "Haftalık plan atandı", target: "Elif Aksoy · 7–13 Aralık", category: "iliski", result: "basarili" },
  { id: "a2", at: "2026-12-08T09:40:00+03:00", actor: "Derya Şen", action: "Varsayılan paylaşım kapsamları değiştirildi", target: "Kurum ayarları", category: "ayar", result: "basarili" },
  { id: "a3", at: "2026-12-07T19:22:00+03:00", actor: "Elif Aksoy", action: "Kapsam genişletme istendi (veli onayı bekliyor)", target: "Koçun deneme girmesi · Burak Aydın", category: "iliski", result: "basarili" },
  { id: "a4", at: "2026-12-07T16:10:00+03:00", actor: "Gökhan Tan", action: "Üye davet edildi", target: "Okan Bal · Personel", category: "uyelik", result: "basarili" },
  { id: "a5", at: "2026-12-07T10:05:00+03:00", actor: "Serkan Oral", action: "Oturum açma — iki aşamalı doğrulama kurulmamış", target: "Hesap güvenliği", category: "guvenlik", result: "reddedildi" },
  { id: "a6", at: "2026-12-06T18:45:00+03:00", actor: "Derya Şen", action: "Üye askıya alındı", target: "Esra Bilgin", category: "uyelik", result: "basarili" },
  { id: "a7", at: "2026-12-06T18:44:00+03:00", actor: "Derya Şen", action: "İlişki devredildi", target: "12 öğrenci · Esra Bilgin → (bekliyor)", category: "iliski", result: "basarili" },
  { id: "a8", at: "2026-12-06T09:12:00+03:00", actor: "Sistem", action: "Koltuk sınırına ulaşıldı", target: `${INITIAL_SEATS} / ${INITIAL_SEATS} koltuk`, category: "faturalama", result: "basarili" },
  { id: "a9", at: "2026-12-05T14:00:00+03:00", actor: "Derya Şen", action: "Üye davet edildi", target: "Kübra Aday · Koç", category: "uyelik", result: "basarili" },
  { id: "a10", at: "2026-12-05T11:30:00+03:00", actor: "Gökhan Tan", action: "Şablon kurumla paylaşıldı", target: "11. sınıf tekrar haftası", category: "ayar", result: "basarili" },
  { id: "a11", at: "2026-12-04T17:25:00+03:00", actor: "Bir öğrenci", action: "İlişki öğrenci tarafından bitirildi", target: "Hande Yalçın", category: "iliski", result: "basarili" },
  { id: "a12", at: "2026-12-04T08:15:00+03:00", actor: "Gökhan Tan", action: "Dışa aktarma istendi (kurum verisi)", target: "Üye listesi", category: "veri", result: "basarili" },
  { id: "a13", at: "2026-12-03T13:50:00+03:00", actor: "Tolga Arı", action: "Öğrenci daveti gönderildi", target: "Selim Ateşoğlu", category: "iliski", result: "basarili" },
  { id: "a14", at: "2026-12-03T10:20:00+03:00", actor: "Derya Şen", action: "Fatura profili güncellendi", target: "Faturalama", category: "faturalama", result: "basarili" },
  { id: "a15", at: "2026-12-02T16:40:00+03:00", actor: "Pınar Ekinci", action: "Öğrenci verisine erişim reddedildi (kapsam yok)", target: "Gün sonu notları", category: "veri", result: "reddedildi" },
  { id: "a16", at: "2026-12-01T09:00:00+03:00", actor: "Derya Şen", action: "Rol değiştirildi", target: "Gökhan Tan · Koç → Yönetici", category: "uyelik", result: "basarili" },
];

export const AUDIT_EVENTS: AuditEvent[] = ORG_EVENTS.map((e) => ({ ...e, orgId: "kavsak" }));

export const AUDIT_CATEGORY_LABEL: Record<AuditEvent["category"], string> = {
  uyelik: "Üyelik",
  iliski: "İlişki",
  ayar: "Ayar",
  faturalama: "Faturalama",
  veri: "Veri",
  guvenlik: "Güvenlik",
};

export const GUARDIAN_APPROVALS: GuardianApproval[] = [
  {
    id: "ap-1",
    kind: "scope_expansion",
    title: "Koçun deneme sonucu girebilmesi",
    detail: "Elif, koçu Burak Aydın'ın kendi adına deneme sonucu girebilmesini istiyor. Koç girdiği kayıtlarda kaynak olarak görünür.",
    requestedAt: "2026-12-07T19:22:00+03:00",
    status: "pending",
    relationshipId: "rel-elif-burak",
    scope: "exams.write",
  },
  {
    id: "ap-0",
    kind: "relationship_activation",
    title: "Kavşak Eğitim ile koçluk ilişkisi",
    detail: "Elif'in Kavşak Eğitim (koç: Burak Aydın) ile çalışmaya başlaması onaylandı.",
    requestedAt: "2026-09-01T20:10:00+03:00",
    status: "approved",
    resolvedAt: "2026-09-02T08:30:00+03:00",
    relationshipId: "rel-elif-burak",
  },
];

export const BILLING_HISTORY = [
  { id: "inv-2026-12", period: "Aralık 2026", seats: INITIAL_SEATS, status: "Taslak", issuedAt: "2026-12-01" },
  { id: "inv-2026-11", period: "Kasım 2026", seats: 84, status: "Ödendi (örnek)", issuedAt: "2026-11-01" },
  { id: "inv-2026-10", period: "Ekim 2026", seats: 72, status: "Ödendi (örnek)", issuedAt: "2026-10-01" },
  { id: "inv-2026-09", period: "Eylül 2026 · Pilot", seats: 60, status: "Pilot — ücretsiz", issuedAt: "2026-09-01" },
];

/**
 * Kurumun saklama süresi kapsamındaki kayıt grupları: sona eren koçluk ilişkilerinden kalan kurum içi koç notları
 * (SECURITY §12.1, `coach_note_retention_days`). Öğrencinin kendi verisi burada yer almaz; o, öğrencinin hesabındadır.
 * Adlar sentetiktir ve kurumun etkin öğrenci listesinde yoktur (ilişkileri bitmiştir).
 */
export interface RetentionItem {
  id: string;
  studentName: string;
  coachId: string;
  /** İlişkinin sona erdiği gün (YYYY-AA-GG) */
  endedAt: string;
  /** Bu ilişkiden kalan kurum içi koç notu sayısı */
  noteCount: number;
}

export const RETENTION_ITEMS: RetentionItem[] = [
  { id: "ret-1", studentName: "Arda Yıldırım", coachId: "pinar", endedAt: "2026-08-20", noteCount: 14 },
  { id: "ret-2", studentName: "Beste Korkmaz", coachId: "burak", endedAt: "2026-09-05", noteCount: 9 },
  { id: "ret-3", studentName: "Kaan Özdemir", coachId: "tolga", endedAt: "2026-09-25", noteCount: 6 },
  { id: "ret-4", studentName: "Defne Şahin", coachId: "hande", endedAt: "2026-10-30", noteCount: 11 },
  { id: "ret-5", studentName: "Emre Polat", coachId: "esra", endedAt: "2026-11-21", noteCount: 4 },
];

/**
 * Koç notu saklama süresi seçenekleri (ilişki bittikten sonra, gün). Değerler ve üst sınır ÖNERİDİR:
 * süre, platform üst sınırı ve varsayılan açık karardır (Q-09) ve hukuk incelemesiyle kesinleşir.
 */
export const COACH_NOTE_RETENTION_DAYS = [90, 180, 365, 730] as const;
export const COACH_NOTE_RETENTION_LABEL: Record<number, string> = { 90: "90 gün", 180: "180 gün", 365: "1 yıl", 730: "2 yıl (üst sınır)" };
