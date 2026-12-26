/**
 * SENTETİK VERİ — Elif, 12. sınıf, Sayısal, hedef Tıp Fakültesi, YKS 2027.
 * Gerçek bir kişiye ait değildir. Tüm adlar, e-postalar (example.com) ve sonuçlar örnektir.
 */
import type { CoachNote, ExamResult, ExamType, Reflection, Relationship, StudentProfile, Task, Thread } from "./types";

export const ELIF: StudentProfile & { email: string; birthMonth: string; weeklyHours: number; strong: string[]; weak: string[] } = {
  id: "elif",
  name: "Elif Aksoy",
  grade: "12",
  field: "SAY",
  targetYear: 2027,
  targets: ["Tıp Fakültesi", "Diş Hekimliği"],
  minor: true,
  email: "elif.aksoy@example.com",
  birthMonth: "2009-03",
  weeklyHours: 32,
  strong: ["mat", "tur"],
  weak: ["fiz", "kim"],
};

export const COACH_BURAK = {
  id: "burak",
  name: "Burak Aydın",
  title: "Matematik ve fen koçu",
  email: "burak.aydin@example.com",
  orgId: "kavsak",
};

export const ORG_KAVSAK = {
  id: "kavsak",
  name: "Kavşak Eğitim",
  type: "institution" as const,
};

export const COACH_SELIN = {
  id: "selin",
  name: "Selin Demir",
  title: "Bağımsız fizik koçu",
  orgId: "selin-solo",
  orgName: "Selin Demir (bağımsız koç)",
};

/** Geçmiş (bitmiş) bir koçluk ilişkisi — salt okunur sohbet durumunu göstermek için. */
export const COACH_MINE = {
  id: "mine",
  name: "Mine Kara",
  title: "Bağımsız koç",
  orgId: "mine-solo",
  orgName: "Mine Kara (bağımsız koç)",
};

/** "Öğrenci arıyorum" seçeneği açık bağımsız koç; otomatik atamada öğrenciye atanan örnek koç (bkz. data/matching.ts). */
export const COACH_VOLKAN = {
  id: "volkan",
  name: "Volkan Tezcan",
  title: "Bağımsız matematik koçu",
  orgId: "volkan-solo",
  orgName: "Volkan Tezcan (bağımsız koç)",
};

export const COACHES: Record<string, { id: string; name: string; orgName: string; title?: string }> = {
  burak: { id: "burak", name: COACH_BURAK.name, orgName: ORG_KAVSAK.name, title: COACH_BURAK.title },
  mine: { id: "mine", name: COACH_MINE.name, orgName: COACH_MINE.orgName, title: COACH_MINE.title },
  selin: { id: "selin", name: COACH_SELIN.name, orgName: COACH_SELIN.orgName, title: COACH_SELIN.title },
  volkan: { id: "volkan", name: COACH_VOLKAN.name, orgName: COACH_VOLKAN.orgName, title: COACH_VOLKAN.title },
};

export const GUARDIAN_AYSE = {
  id: "ayse",
  name: "Ayşe Aksoy",
  relation: "Anne",
  email: "ayse.aksoy@example.com",
  level: "L1" as "L1" | "L2",
  since: "2026-09-01",
};

/** Elif'in Burak ile koçluğu: aşağıdaki koç görevleri ve notları bu koçluğa aittir. */
const ELIF_BURAK = "rel-elif-burak";

type T = Omit<Task, "studentId" | "id"> & { id?: string };
const t = (date: string, x: Omit<T, "date">): T => ({ ...x, date });

const ELIF_TASK_LIST: T[] = [
  // Pazartesi 7 Aralık
  t("2026-12-07", { subject: "mat", type: "soru", topic: "Türev — temel kurallar", description: "Kitabın 3. testinden başla. Zorlandığın soruları işaretle; perşembe görüşmesinde birlikte bakalım.", targetQuestions: 40, targetMinutes: 60, status: "tamamlandi", source: "coach", result: { d: 32, y: 5, b: 3 }, actualMinutes: 62 }),
  t("2026-12-07", { subject: "fiz", type: "konu", topic: "Elektrik — Ohm yasası", targetMinutes: 45, status: "tamamlandi", source: "coach", actualMinutes: 50 }),
  t("2026-12-07", { subject: "tur", type: "soru", topic: "Paragraf", targetQuestions: 30, targetMinutes: 40, status: "tamamlandi", source: "coach", result: { d: 25, y: 3, b: 2 }, actualMinutes: 38 }),
  t("2026-12-07", { subject: "bio", type: "tekrar", topic: "Hücre bölünmeleri", targetMinutes: 30, status: "tamamlandi", source: "self", actualMinutes: 30 }),
  t("2026-12-07", { subject: "kim", type: "soru", topic: "Mol kavramı", targetQuestions: 25, targetMinutes: 40, status: "kismen", source: "coach", result: { d: 12, y: 4, b: 9 }, actualMinutes: 35, note: "Son 9 soruya vakit kalmadı." }),
  // Salı 8 Aralık (bugün)
  t("2026-12-08", { id: "t-elif-today-1", subject: "mat", type: "soru", topic: "Türev — uygulamalar", targetQuestions: 40, targetMinutes: 70, status: "tamamlandi", source: "coach", result: { d: 30, y: 6, b: 4 }, actualMinutes: 72 }),
  t("2026-12-08", { id: "t-elif-today-2", subject: "geo", type: "konu", topic: "Üçgende benzerlik", targetMinutes: 45, status: "tamamlandi", source: "coach", actualMinutes: 45 }),
  t("2026-12-08", { id: "t-elif-today-3", subject: "fiz", type: "soru", topic: "Elektrik akımı", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "coach" }),
  t("2026-12-08", { id: "t-elif-today-4", subject: "kim", type: "konu", topic: "Kimyasal tepkimeler", targetMinutes: 40, status: "bekliyor", source: "coach" }),
  t("2026-12-08", { id: "t-elif-today-5", subject: "tur", type: "soru", topic: "Dil bilgisi — fiilimsiler", description: "Okuldaki ödevle birlikte çözeceğim.", targetQuestions: 25, targetMinutes: 30, status: "bekliyor", source: "self" }),
  t("2026-12-08", { id: "t-elif-today-6", subject: "tar", type: "tekrar", topic: "Osmanlı kuruluş dönemi", targetMinutes: 25, status: "bekliyor", source: "coach" }),
  // Çarşamba 9 Aralık
  t("2026-12-09", { subject: "mat", type: "konu", topic: "İntegral — giriş", description: "Önce konu anlatımını izle, sonra kitaptaki çözümlü örnekleri kendin çöz. Soru çözümüne perşembe geçeceğiz.", targetMinutes: 60, status: "bekliyor", source: "coach" }),
  t("2026-12-09", { subject: "fiz", type: "konu", topic: "Manyetizma", targetMinutes: 45, status: "bekliyor", source: "coach" }),
  t("2026-12-09", { subject: "bio", type: "soru", topic: "Kalıtım", targetQuestions: 25, targetMinutes: 35, status: "bekliyor", source: "coach" }),
  t("2026-12-09", { subject: "cog", type: "konu", topic: "İklim tipleri", targetMinutes: 30, status: "bekliyor", source: "coach" }),
  t("2026-12-09", { subject: "tur", type: "soru", topic: "Paragraf", targetQuestions: 30, targetMinutes: 40, status: "bekliyor", source: "coach" }),
  // Perşembe 10 Aralık
  t("2026-12-10", { subject: "geo", type: "soru", topic: "Çember ve daire", targetQuestions: 25, targetMinutes: 45, status: "bekliyor", source: "coach" }),
  t("2026-12-10", { subject: "kim", type: "soru", topic: "Asitler ve bazlar", targetQuestions: 25, targetMinutes: 40, status: "bekliyor", source: "coach" }),
  t("2026-12-10", { subject: "mat", type: "soru", topic: "İntegral — belirsiz integral", targetQuestions: 30, targetMinutes: 50, status: "bekliyor", source: "coach" }),
  t("2026-12-10", { subject: "tar", type: "soru", topic: "Kurtuluş Savaşı", targetQuestions: 20, targetMinutes: 25, status: "bekliyor", source: "coach" }),
  t("2026-12-10", { subject: "bio", type: "konu", topic: "Sinir sistemi", description: "Yazılıdan önce kısa özet çıkar.", targetMinutes: 40, status: "bekliyor", source: "self" }),
  // Cuma 11 Aralık
  t("2026-12-11", { subject: "mat", type: "soru", title: "Karma tekrar testi", topic: "Türev ve integral", targetQuestions: 40, targetMinutes: 60, status: "bekliyor", source: "coach" }),
  t("2026-12-11", { subject: "fiz", type: "soru", topic: "Manyetizma", targetQuestions: 20, targetMinutes: 40, status: "bekliyor", source: "coach" }),
  t("2026-12-11", { subject: "tur", type: "soru", topic: "Sözcükte anlam", targetQuestions: 30, targetMinutes: 35, status: "bekliyor", source: "coach" }),
  t("2026-12-11", { subject: "kim", type: "tekrar", topic: "Mol kavramı — eksikler", targetMinutes: 30, status: "bekliyor", source: "self" }),
  // Cumartesi 12 Aralık
  t("2026-12-12", { subject: "genel", type: "deneme", title: "TYT genel denemesi", topic: "Kavşak Eğitim — Deneme 7", description: "Gerçek sınav koşullarında, 165 dakika ve ara vermeden. Sonuçlarını Denemeler sayfasına gir.", targetQuestions: 120, targetMinutes: 165, status: "bekliyor", source: "coach" }),
  t("2026-12-12", { subject: "mat", type: "tekrar", title: "Deneme analizi", topic: "TYT Matematik yanlışları", description: "Yanlış ve boş bıraktığın soruları konulara ayır; her biri için tek cümlelik not yaz.", targetMinutes: 45, status: "bekliyor", source: "coach" }),
  // Pazar 13 Aralık
  t("2026-12-13", { subject: "mat", type: "tekrar", title: "Haftalık tekrar", topic: "Bu haftanın Matematik konuları", targetMinutes: 60, status: "bekliyor", source: "coach" }),
  t("2026-12-13", { subject: "bio", type: "tekrar", topic: "Kalıtım — özet", targetMinutes: 40, status: "bekliyor", source: "self" }),
  t("2026-12-13", { subject: "fiz", type: "tekrar", topic: "Elektrik ve manyetizma", targetMinutes: 40, status: "bekliyor", source: "coach" }),
  // Geçen hafta (30 Kasım – 6 Aralık). Listenin sonunda durur: yukarıdaki görevlerin kimlikleri sıralarından gelir.
  // Pazartesi 30 Kasım
  t("2026-11-30", { subject: "mat", type: "konu", topic: "Türev — tanım", description: "Limit bilgisini hatırlatan ilk iki sayfayı atlama; türev oradan başlıyor.", targetMinutes: 80, status: "tamamlandi", source: "coach", actualMinutes: 90 }),
  t("2026-11-30", { subject: "fiz", type: "konu", topic: "Elektrostatik", targetMinutes: 60, status: "tamamlandi", source: "coach", actualMinutes: 70 }),
  t("2026-11-30", { subject: "tur", type: "soru", topic: "Paragraf", targetQuestions: 40, targetMinutes: 50, status: "tamamlandi", source: "coach", result: { d: 33, y: 5, b: 2 }, actualMinutes: 52 }),
  t("2026-11-30", { subject: "kim", type: "konu", topic: "Mol kavramı", targetMinutes: 60, status: "tamamlandi", source: "coach", actualMinutes: 70 }),
  // Salı 1 Aralık
  t("2026-12-01", { subject: "mat", type: "soru", topic: "Türev — tanım", targetQuestions: 40, targetMinutes: 75, status: "tamamlandi", source: "coach", result: { d: 30, y: 6, b: 4 }, actualMinutes: 85 }),
  t("2026-12-01", { subject: "geo", type: "tekrar", topic: "Üçgende açılar", targetMinutes: 50, status: "tamamlandi", source: "coach", actualMinutes: 50 }),
  t("2026-12-01", { subject: "bio", type: "konu", topic: "Hücre bölünmeleri", targetMinutes: 60, status: "tamamlandi", source: "coach", actualMinutes: 65 }),
  t("2026-12-01", { subject: "tar", type: "konu", topic: "Osmanlı kuruluş dönemi", targetMinutes: 45, status: "atlandi", source: "coach" }),
  // Çarşamba 2 Aralık
  t("2026-12-02", { subject: "mat", type: "konu", topic: "Türev — temel kurallar", targetMinutes: 80, status: "tamamlandi", source: "coach", actualMinutes: 85 }),
  t("2026-12-02", { subject: "fiz", type: "soru", topic: "Elektrostatik", targetQuestions: 30, targetMinutes: 60, status: "kismen", source: "coach", result: { d: 14, y: 6, b: 10 }, actualMinutes: 60, note: "Süre tutunca son 10 soru boş kaldı." }),
  t("2026-12-02", { subject: "tur", type: "tekrar", topic: "Dil bilgisi — fiilimsiler", targetMinutes: 40, status: "tamamlandi", source: "coach", actualMinutes: 40 }),
  t("2026-12-02", { subject: "kim", type: "soru", topic: "Mol kavramı", targetQuestions: 30, targetMinutes: 60, status: "tamamlandi", source: "coach", result: { d: 19, y: 6, b: 5 }, actualMinutes: 65 }),
  // Perşembe 3 Aralık
  t("2026-12-03", { subject: "geo", type: "soru", topic: "Üçgende açılar", targetQuestions: 30, targetMinutes: 55, status: "tamamlandi", source: "coach", result: { d: 23, y: 5, b: 2 }, actualMinutes: 60 }),
  t("2026-12-03", { subject: "bio", type: "soru", topic: "Hücre bölünmeleri", targetQuestions: 30, targetMinutes: 45, status: "tamamlandi", source: "coach", result: { d: 25, y: 3, b: 2 }, actualMinutes: 45 }),
  t("2026-12-03", { subject: "cog", type: "konu", topic: "Harita bilgisi", targetMinutes: 40, status: "atlandi", source: "coach" }),
  t("2026-12-03", { subject: "mat", type: "soru", topic: "Fonksiyonlar", targetQuestions: 40, targetMinutes: 80, status: "tamamlandi", source: "coach", result: { d: 31, y: 6, b: 3 }, actualMinutes: 80 }),
  // Cuma 4 Aralık
  t("2026-12-04", { subject: "mat", type: "soru", topic: "Türev — çarpım ve bölüm", targetQuestions: 40, targetMinutes: 75, status: "tamamlandi", source: "coach", result: { d: 30, y: 6, b: 4 }, actualMinutes: 85 }),
  t("2026-12-04", { subject: "tur", type: "soru", topic: "Sözcükte anlam", targetQuestions: 40, targetMinutes: 45, status: "tamamlandi", source: "coach", result: { d: 35, y: 4, b: 1 }, actualMinutes: 45 }),
  t("2026-12-04", { subject: "fiz", type: "tekrar", topic: "Elektrostatik — eksikler", targetMinutes: 45, status: "tamamlandi", source: "self", actualMinutes: 50 }),
  t("2026-12-04", { subject: "tar", type: "soru", topic: "Osmanlı kuruluş dönemi", targetQuestions: 20, targetMinutes: 30, status: "atlandi", source: "coach" }),
  // Cumartesi 5 Aralık
  t("2026-12-05", { subject: "genel", type: "deneme", title: "TYT genel denemesi", topic: "Sözbir Türkiye Geneli TYT 2", description: "Gerçek sınav koşullarında, ara vermeden. Sonuçlarını Denemeler sayfasına gir.", targetQuestions: 120, targetMinutes: 165, status: "tamamlandi", source: "coach", result: { d: 88, y: 17, b: 15 }, actualMinutes: 165 }),
  t("2026-12-05", { subject: "bio", type: "tekrar", topic: "Hücre bölünmeleri — özet", targetMinutes: 45, status: "tamamlandi", source: "self", actualMinutes: 50 }),
  // Pazar 6 Aralık
  t("2026-12-06", { subject: "mat", type: "tekrar", title: "Deneme analizi", topic: "TYT Matematik yanlışları", description: "Yanlışlarını konu konu not al; akşam birlikte bakalım.", targetMinutes: 65, status: "tamamlandi", source: "coach", actualMinutes: 75 }),
  t("2026-12-06", { subject: "fiz", type: "tekrar", title: "Deneme analizi", topic: "TYT Fen yanlışları", targetMinutes: 65, status: "tamamlandi", source: "coach", actualMinutes: 75, note: "Fen bölümünde süre yetmedi, 3 soru boş kaldı." }),
  t("2026-12-06", { subject: "geo", type: "tekrar", topic: "Üçgende açılar", targetMinutes: 70, status: "tamamlandi", source: "self", actualMinutes: 63 }),
];

export const ELIF_TASKS: Task[] = ELIF_TASK_LIST.map((x, i) => ({ ...x, id: x.id ?? `t-elif-${i}`, studentId: "elif", ...(x.source === "coach" ? { relationshipId: ELIF_BURAK } : {}) }));

const sec = (d: number, y: number, q: number) => ({ d, y, b: q - d - y });
const tyt = (a: [number, number], b: [number, number], c: [number, number], e: [number, number]) => ({
  tur: sec(a[0], a[1], 40),
  sos: sec(b[0], b[1], 20),
  mat: sec(c[0], c[1], 40),
  fen: sec(e[0], e[1], 20),
});
const ayt = (a: [number, number], b: [number, number], c: [number, number], e: [number, number]) => ({
  mat: sec(a[0], a[1], 40),
  fiz: sec(b[0], b[1], 14),
  kim: sec(c[0], c[1], 13),
  bio: sec(e[0], e[1], 13),
});

export const ELIF_EXAMS: ExamResult[] = [
  { id: "e1", studentId: "elif", type: "TYT", name: "Sentetik TYT Deneme 1", publisher: "Sentetik Yayınları", date: "2026-09-12", sections: tyt([27, 8], [10, 6], [20, 8], [8, 4]), enteredBy: "self" },
  { id: "e2", studentId: "elif", type: "TYT", name: "Sentetik TYT Deneme 2", publisher: "Sentetik Yayınları", date: "2026-09-26", sections: tyt([29, 7], [11, 5], [21, 7], [9, 4]), enteredBy: "self" },
  { id: "a1", studentId: "elif", type: "AYT", name: "Sentetik AYT Deneme 1", publisher: "Sentetik Yayınları", date: "2026-10-03", sections: ayt([17, 8], [6, 4], [6, 3], [7, 3]), enteredBy: "self" },
  { id: "e3", studentId: "elif", type: "TYT", name: "Sentetik TYT Deneme 3", publisher: "Sentetik Yayınları", date: "2026-10-10", sections: tyt([30, 6], [12, 4], [23, 6], [10, 4]), enteredBy: "self" },
  { id: "e4", studentId: "elif", type: "TYT", name: "Sözbir Türkiye Geneli TYT 1", publisher: "Sözbir Yayınları", date: "2026-10-24", sections: tyt([29, 8], [12, 5], [22, 8], [10, 5]), enteredBy: "coach" },
  { id: "a2", studentId: "elif", type: "AYT", name: "Sentetik AYT Deneme 2", publisher: "Sentetik Yayınları", date: "2026-10-31", sections: ayt([20, 7], [7, 4], [7, 3], [8, 2]), enteredBy: "self" },
  { id: "e5", studentId: "elif", type: "TYT", name: "Sentetik TYT Deneme 5", publisher: "Sentetik Yayınları", date: "2026-11-07", sections: tyt([32, 5], [13, 4], [25, 6], [11, 4]), enteredBy: "self" },
  { id: "a3", studentId: "elif", type: "AYT", name: "Sözbir AYT Deneme 3", publisher: "Sözbir Yayınları", date: "2026-11-14", sections: ayt([19, 8], [7, 3], [7, 4], [8, 3]), enteredBy: "self" },
  { id: "e6", studentId: "elif", type: "TYT", name: "Sentetik TYT Deneme 6", publisher: "Sentetik Yayınları", date: "2026-11-21", sections: tyt([33, 5], [13, 3], [27, 5], [11, 3]), enteredBy: "self" },
  { id: "a4", studentId: "elif", type: "AYT", name: "Sentetik AYT Deneme 4", publisher: "Sentetik Yayınları", date: "2026-11-28", sections: ayt([23, 6], [8, 3], [8, 3], [9, 2]), enteredBy: "self" },
  { id: "e7", studentId: "elif", type: "TYT", name: "Sözbir Türkiye Geneli TYT 2", publisher: "Sözbir Yayınları", date: "2026-12-05", sections: tyt([34, 4], [14, 3], [28, 5], [12, 5]), enteredBy: "self" },
];

/** Elif'in kendi belirlediği hedef (sentetik). Uygulama buradan sıralama tahmini üretmez. */
export const ELIF_GOAL = {
  exams: ["TYT", "AYT"] as ExamType[],
  university: "Örnek Üniversitesi",
  department: "Tıp",
  targetRank: 9000 as number | null,
  targetNets: { TYT: 100, AYT: 62 } as Partial<Record<ExamType, number>>,
};

/** Yaklaşan deneme (kurum takviminden, örnek). */
export const ELIF_UPCOMING_EXAM = {
  name: "Kavşak Eğitim TYT Genel Deneme 7",
  type: "TYT" as const,
  date: "2026-12-12",
  time: "10:15",
  place: "Kurum binası · Salon 2",
};

/** YKS tarihi ÖSYM tarafından açıklanmadı; örnek tarih kullanılır ve arayüzde öyle etiketlenir. */
export const YKS_SAMPLE_DATE = "2027-06-19";

export const ELIF_THREAD: Thread = {
  id: "th-elif",
  studentId: "elif",
  coachId: "burak",
  readAt: { student: "2026-12-06T21:05:00+03:00", coach: "2026-12-08T09:15:00+03:00" },
  messages: [
    { id: "m1", threadId: "th-elif", from: "coach", text: "Bu hafta türev ağırlıklı gidiyoruz. Pazartesi ve salı soru sayılarını biraz artırdım, zorlanırsan yaz.", at: "2026-12-04T18:10:00+03:00" },
    { id: "m2", threadId: "th-elif", from: "student", text: "Tamam hocam. Cumartesi denemeden sonra analiz yapayım mı?", at: "2026-12-04T18:25:00+03:00" },
    { id: "m3", threadId: "th-elif", from: "coach", text: "Evet, yanlışlarını konu konu not al. Pazar akşamı birlikte bakalım.", at: "2026-12-04T18:31:00+03:00" },
    { id: "m4", threadId: "th-elif", from: "student", text: "Sözbir denemesinde 83,75 yaptım. Fen kısmında süre yetmedi.", at: "2026-12-06T20:40:00+03:00" },
    { id: "m5", threadId: "th-elif", from: "coach", text: "Güzel ilerleme! Fen için bu hafta süre tutarak 20 soruluk setler koydum.", at: "2026-12-06T21:02:00+03:00" },
    { id: "m6", threadId: "th-elif", from: "coach", text: "Günaydın Elif! Bugün fizikte elektrik akımı setine özellikle dikkat et; formülleri önce bir sayfaya çıkar, sonra soruya geç.", at: "2026-12-08T09:15:00+03:00" },
  ],
};

export const ELIF_OLD_THREAD: Thread = {
  id: "th-elif-mine",
  studentId: "elif",
  coachId: "mine",
  readAt: { student: "2026-08-27T19:00:00+03:00", coach: "2026-08-27T19:00:00+03:00" },
  messages: [
    { id: "om1", threadId: "th-elif-mine", from: "coach", text: "Yaz programının son haftasındayız. Eylülde okul başlayınca planı hafta içi 3 saate indirmeyi öneririm.", at: "2026-08-25T17:20:00+03:00" },
    { id: "om2", threadId: "th-elif-mine", from: "student", text: "Teşekkürler hocam. Eylülde kurumla çalışmaya başlayacağım, yaz boyunca çok yardımcı oldunuz.", at: "2026-08-27T18:45:00+03:00" },
    { id: "om3", threadId: "th-elif-mine", from: "coach", text: "Başarılar Elif! Denemelerini düzenli girmeye devam et.", at: "2026-08-27T19:00:00+03:00" },
  ],
};

export const ELIF_OLD_RELATIONSHIP: Relationship = {
  id: "rel-elif-mine",
  studentId: "elif",
  coachId: "mine",
  orgId: "mine-solo",
  status: "ended",
  since: "2026-06-15",
  billing: "student_pays",
  scopes: {
    "profile.basic": "off",
    "plans.manage": "off",
    "progress.read": "off",
    "exams.read": "off",
    "exams.write": "off",
    "history.past_exams": "off",
    "reflections.read": "off",
    messages: "off",
    "ai_insights.use": "off",
  },
};

export const ELIF_REFLECTIONS: Reflection[] = [
  { date: "2026-12-07", energy: 4, note: "Türevde akıcıydım, kimyada mol kısmı zorladı.", savedAt: "2026-12-07T22:10:00+03:00" },
];

export const ELIF_RELATIONSHIP: Relationship = {
  id: ELIF_BURAK,
  studentId: "elif",
  coachId: "burak",
  orgId: "kavsak",
  status: "active",
  since: "2026-09-02",
  billing: "org_pays",
  scopes: {
    "profile.basic": "on",
    "plans.manage": "on",
    "progress.read": "on",
    "exams.read": "on",
    "exams.write": "pending_guardian",
    "history.past_exams": "off",
    "reflections.read": "off",
    messages: "on",
    "ai_insights.use": "off",
  },
};

export const ELIF_NOTES: CoachNote[] = [
  { id: "n1", studentId: "elif", relationshipId: ELIF_BURAK, weekStart: "2026-11-30", visibility: "shared", createdAt: "2026-12-06T21:10:00+03:00", text: "Geçen hafta tamamlama oranın %86. Matematikte istikrar çok iyi. Bu hafta fen bölümünde süre yönetimine odaklanıyoruz: 20 soruluk setleri 30 dakikada bitirmeyi hedefle." },
  { id: "n2", studentId: "elif", relationshipId: ELIF_BURAK, weekStart: "2026-11-23", visibility: "shared", createdAt: "2026-11-29T20:30:00+03:00", text: "AYT matematikte türev konusuna geçmeye hazırsın. Geometri tekrarlarını haftada iki güne indirdik." },
  { id: "n3", studentId: "elif", relationshipId: ELIF_BURAK, weekStart: "2026-11-16", visibility: "shared", createdAt: "2026-11-22T19:45:00+03:00", text: "Paragraf sorularında hız çok arttı. Dil bilgisinde fiilimsiler eksik; kısa tekrarlar ekledim." },
  { id: "n4", studentId: "elif", relationshipId: ELIF_BURAK, weekStart: "2026-11-30", visibility: "private", createdAt: "2026-12-06T21:15:00+03:00", text: "Deneme sonrası analizleri kısa tutup somut iki hedefle bitirelim." },
];

/** Önceki haftaların özeti (koç ayrıntısındaki haftalık performans grafiği için). */
export const ELIF_WEEK_HISTORY = [
  { weekStart: "2026-10-26", completion: 0.72, minutes: 1310 },
  { weekStart: "2026-11-02", completion: 0.78, minutes: 1405 },
  { weekStart: "2026-11-09", completion: 0.81, minutes: 1460 },
  { weekStart: "2026-11-16", completion: 0.75, minutes: 1380 },
  { weekStart: "2026-11-23", completion: 0.83, minutes: 1490 },
  { weekStart: "2026-11-30", completion: 0.86, minutes: 1525 },
];
