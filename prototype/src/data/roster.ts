/**
 * SENTETİK VERİ — koç Burak Aydın'ın öğrenci listesi (25 öğrenci; biri bugün otomatik atamayla geldi) ve kurumun diğer öğrencileri.
 * Değerler sabit tohumlu sözde rastgele üreteçle üretilir; her çalıştırmada aynıdır.
 */
import { addDays, DEMO_TODAY, weekStart } from "@/lib/dates";
import { AUTO_SCOPES } from "./matching";
import { ELIF, ELIF_EXAMS, ELIF_OLD_RELATIONSHIP, ELIF_OLD_THREAD, ELIF_RELATIONSHIP, ELIF_TASKS, ELIF_THREAD, ELIF_WEEK_HISTORY } from "./elif";
import type { ExamResult, Relationship, ScopeKey, ScopeState, StudentProfile, SubjectId, Task, TaskStatus, TaskType, Thread } from "./types";

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RosterEntry extends StudentProfile {
  lastActivity: string;
  relationshipStatus: Relationship["status"];
  /** Üretim parametreleri */
  diligence: number;
  baseNet: number;
  trend: number;
  weekHistory: { weekStart: string; completion: number; minutes: number }[];
  /** "auto": sistem atadı (bkz. Spec.origin). Bu öğrenci kurumun değil, koçun bireysel öğrencisidir. */
  origin?: "auto";
}

interface Spec {
  id: string;
  name: string;
  grade: StudentProfile["grade"];
  field: StudentProfile["field"];
  target: string;
  minor: boolean;
  daysIdle: number;
  diligence: number;
  baseNet: number;
  trend: number;
  examsOff?: boolean;
  reflectionsOn?: boolean;
  skipStreak?: boolean;
  netDrop?: boolean;
  status?: Relationship["status"];
  /**
   * Öğrenci kendisi kaydolup "Bana koç atansın" dedi; koçun "Öğrenci arıyorum" seçeneği açık olduğu için sistem bugün
   * atadı. Geçmiş görev, deneme ve mesaj üretilmez; ödeme bireysel, başta açık paylaşımlar AUTO_SCOPES.
   */
  origin?: "auto";
}

const SPECS: Spec[] = [
  { id: "mert", name: "Mert Kaya", grade: "12", field: "SAY", target: "Bilgisayar Mühendisliği", minor: true, daysIdle: 0, diligence: 0.9, baseNet: 74, trend: 2.1 },
  { id: "zeynep", name: "Zeynep Demir", grade: "12", field: "EA", target: "Hukuk", minor: true, daysIdle: 0, diligence: 0.82, baseNet: 70, trend: 1.6, reflectionsOn: true },
  { id: "can", name: "Can Öztürk", grade: "Mezun", field: "SAY", target: "Tıp", minor: false, daysIdle: 1, diligence: 0.75, baseNet: 88, trend: 0.8 },
  { id: "defne", name: "Defne Arslan", grade: "11", field: "EA", target: "Psikoloji", minor: true, daysIdle: 0, diligence: 0.88, baseNet: 58, trend: 2.6 },
  { id: "emir", name: "Emir Şahin", grade: "12", field: "SAY", target: "Elektrik-Elektronik Müh.", minor: true, daysIdle: 2, diligence: 0.66, baseNet: 66, trend: 1.1 },
  { id: "ece", name: "Ece Çelik", grade: "12", field: "SÖZ", target: "Tarih Öğretmenliği", minor: true, daysIdle: 0, diligence: 0.8, baseNet: 63, trend: 1.4 },
  { id: "kerem", name: "Kerem Doğan", grade: "12", field: "SAY", target: "Makine Mühendisliği", minor: true, daysIdle: 5, diligence: 0.2, baseNet: 61, trend: 0.4 },
  { id: "irem", name: "İrem Kılıç", grade: "Mezun", field: "SAY", target: "Eczacılık", minor: false, daysIdle: 0, diligence: 0.93, baseNet: 92, trend: 1.2, reflectionsOn: true },
  { id: "yusuf", name: "Yusuf Aydemir", grade: "11", field: "SAY", target: "Mimarlık", minor: true, daysIdle: 1, diligence: 0.7, baseNet: 52, trend: 2.2, examsOff: true },
  { id: "nehir", name: "Nehir Polat", grade: "12", field: "EA", target: "İşletme", minor: true, daysIdle: 1, diligence: 0.28, baseNet: 57, trend: 0.6 },
  { id: "ali", name: "Ali Kurt", grade: "12", field: "SAY", target: "Diş Hekimliği", minor: true, daysIdle: 0, diligence: 0.85, baseNet: 79, trend: 1.3 },
  { id: "duru", name: "Duru Özdemir", grade: "12", field: "DİL", target: "İngilizce Öğretmenliği", minor: true, daysIdle: 0, diligence: 0.78, baseNet: 68, trend: 1.0 },
  { id: "baran", name: "Baran Yavuz", grade: "12", field: "SAY", target: "Endüstri Mühendisliği", minor: true, daysIdle: 1, diligence: 0.72, baseNet: 77, trend: 1.0, netDrop: true },
  { id: "melis", name: "Melis Erdem", grade: "12", field: "EA", target: "Uluslararası İlişkiler", minor: true, daysIdle: 4, diligence: 0.35, baseNet: 60, trend: 0.5 },
  { id: "eren", name: "Eren Güneş", grade: "11", field: "SAY", target: "Yazılım Mühendisliği", minor: true, daysIdle: 0, diligence: 0.81, baseNet: 55, trend: 2.4 },
  { id: "asya", name: "Asya Aksu", grade: "12", field: "SÖZ", target: "Hukuk", minor: true, daysIdle: 0, diligence: 0.86, baseNet: 66, trend: 1.7, status: "pending_guardian" },
  { id: "omer", name: "Ömer Bulut", grade: "12", field: "SAY", target: "Veterinerlik", minor: true, daysIdle: 2, diligence: 0.6, baseNet: 64, trend: 0.9, skipStreak: true },
  { id: "nil", name: "Nil Karaca", grade: "Mezun", field: "EA", target: "Psikolojik Danışmanlık", minor: false, daysIdle: 0, diligence: 0.79, baseNet: 76, trend: 1.1 },
  { id: "kaan", name: "Kaan Tekin", grade: "12", field: "SAY", target: "Fizik", minor: true, daysIdle: 1, diligence: 0.74, baseNet: 71, trend: 1.5 },
  { id: "beren", name: "Beren Sezer", grade: "11", field: "EA", target: "Ekonomi", minor: true, daysIdle: 0, diligence: 0.83, baseNet: 54, trend: 2.0 },
  { id: "arda", name: "Arda Uçar", grade: "12", field: "SAY", target: "Pilotaj", minor: true, daysIdle: 3, diligence: 0.55, baseNet: 69, trend: 0.7 },
  { id: "lina", name: "Lina Ateş", grade: "12", field: "DİL", target: "Mütercim-Tercümanlık", minor: true, daysIdle: 0, diligence: 0.9, baseNet: 72, trend: 1.2 },
  { id: "umut", name: "Umut Korkmaz", grade: "Mezun", field: "SAY", target: "Bilgisayar Mühendisliği", minor: false, daysIdle: 1, diligence: 0.68, baseNet: 84, trend: 0.6 },
  { id: "sude", name: "Sude Ersoy", grade: "11", field: "SAY", target: "Moleküler Biyoloji", minor: true, daysIdle: 0, diligence: 0.8, baseNet: 50, trend: 1.5, status: "pending_guardian", origin: "auto" },
];

const TOPICS: Record<Exclude<SubjectId, "genel">, string[]> = {
  mat: ["Türev", "İntegral", "Limit", "Fonksiyonlar", "Problemler", "Polinomlar", "Logaritma"],
  geo: ["Üçgenler", "Çember", "Dörtgenler", "Analitik geometri", "Katı cisimler"],
  fiz: ["Elektrik", "Manyetizma", "Kuvvet ve hareket", "Dalgalar", "Optik"],
  kim: ["Mol kavramı", "Asit-baz", "Kimyasal tepkimeler", "Organik kimya", "Gazlar"],
  bio: ["Hücre", "Kalıtım", "Ekosistem", "Sinir sistemi", "Bitki biyolojisi"],
  tur: ["Paragraf", "Dil bilgisi", "Sözcükte anlam", "Cümlede anlam", "Yazım kuralları"],
  tar: ["Osmanlı kuruluş dönemi", "Kurtuluş Savaşı", "İnkılaplar", "İlk Türk devletleri"],
  cog: ["İklim", "Nüfus", "Harita bilgisi", "Yer şekilleri"],
};

const FIELD_SUBJECTS: Record<StudentProfile["field"], Exclude<SubjectId, "genel">[]> = {
  SAY: ["mat", "mat", "geo", "fiz", "kim", "bio", "tur"],
  EA: ["mat", "mat", "geo", "tur", "tur", "tar", "cog"],
  SÖZ: ["tur", "tur", "tar", "tar", "cog", "cog", "mat"],
  DİL: ["tur", "tur", "mat", "tar", "cog", "geo"],
};

const WEEK = weekStart(DEMO_TODAY);
const DAY_OF_WEEK_TODAY = 1; // Salı

function pick<T>(r: () => number, arr: readonly T[]): T {
  return arr[Math.floor(r() * arr.length)] as T;
}

const relationshipId = (spec: Spec) => `rel-${spec.id}-burak`;

function genTasks(spec: Spec): Task[] {
  if (spec.origin === "auto") return [];
  const r = rng(hashSeed(spec.id + "tasks"));
  const tasks: Task[] = [];
  let n = 0;
  for (let day = 0; day < 7; day++) {
    const count = day >= 5 ? 3 : 4 + Math.floor(r() * 2);
    for (let k = 0; k < count; k++) {
      const subject = pick(r, FIELD_SUBJECTS[spec.field]);
      const type: TaskType = pick(r, ["soru", "soru", "konu", "tekrar"] as const);
      const q = type === "soru" ? 20 + Math.floor(r() * 4) * 5 : undefined;
      const minutes = type === "soru" ? 30 + Math.floor(r() * 4) * 10 : 30 + Math.floor(r() * 3) * 15;
      let status: TaskStatus = "bekliyor";
      if (day < DAY_OF_WEEK_TODAY || (day === DAY_OF_WEEK_TODAY && k < 2)) {
        const x = r();
        status = x < spec.diligence ? "tamamlandi" : x < spec.diligence + 0.1 ? "kismen" : day < DAY_OF_WEEK_TODAY ? "atlandi" : "bekliyor";
        if (spec.skipStreak) status = day < DAY_OF_WEEK_TODAY ? "atlandi" : k === 0 ? "atlandi" : "bekliyor";
        if (spec.daysIdle >= 3) status = day < DAY_OF_WEEK_TODAY && k === 0 && spec.daysIdle < 5 ? "kismen" : "bekliyor";
      }
      let result;
      if (q && (status === "tamamlandi" || status === "kismen")) {
        const solved = status === "kismen" ? Math.round(q * 0.6) : q;
        const d = Math.round(solved * (0.55 + r() * 0.3));
        const y = Math.min(solved - d, Math.round(solved * 0.15));
        result = { d, y, b: q - d - y };
      }
      tasks.push({
        id: `t-${spec.id}-${n++}`,
        studentId: spec.id,
        date: addDays(WEEK, day),
        subject,
        type,
        topic: pick(r, TOPICS[subject]),
        targetQuestions: q,
        targetMinutes: minutes,
        status,
        source: r() < 0.85 ? "coach" : "self",
        result,
        actualMinutes: status === "tamamlandi" ? minutes : status === "kismen" ? Math.round(minutes * 0.6) : undefined,
      });
    }
  }
  return tasks.map((t) => (t.source === "coach" ? { ...t, relationshipId: relationshipId(spec) } : t));
}

const EXAM_DATES = ["2026-09-26", "2026-10-17", "2026-11-07", "2026-11-21", "2026-12-05"];

function splitTyt(r: () => number, total: number) {
  const parts: [string, number, number][] = [
    ["tur", 0.4, 40],
    ["sos", 0.14, 20],
    ["mat", 0.33, 40],
    ["fen", 0.13, 20],
  ];
  const sections: Record<string, { d: number; y: number; b: number }> = {};
  for (const [key, share, q] of parts) {
    const target = Math.max(0, Math.min(q, total * share + (r() - 0.5) * 2));
    const y = Math.min(Math.round(q * (0.08 + r() * 0.1)), q - Math.ceil(target));
    const d = Math.min(q - y, Math.max(0, Math.round(target + y / 4)));
    sections[key] = { d, y, b: q - d - y };
  }
  return sections;
}

function genExams(spec: Spec): ExamResult[] {
  if (spec.origin === "auto") return [];
  const r = rng(hashSeed(spec.id + "exams"));
  return EXAM_DATES.map((date, i) => {
    let total = spec.baseNet + spec.trend * i * 2 + (r() - 0.5) * 4;
    if (spec.netDrop && i === EXAM_DATES.length - 1) total -= 11;
    return {
      id: `e-${spec.id}-${i}`,
      studentId: spec.id,
      type: "TYT" as const,
      name: `${pick(r, ["Sentetik", "Sentetik", "Sözbir"])} TYT Deneme ${i + 2}`,
      date,
      sections: splitTyt(r, Math.min(115, total)),
      enteredBy: r() < 0.8 ? ("self" as const) : ("coach" as const),
    };
  });
}

const SCOPE_KEYS: ScopeKey[] = ["profile.basic", "plans.manage", "progress.read", "exams.read", "exams.write", "history.past_exams", "reflections.read", "messages", "ai_insights.use"];

function genRelationship(spec: Spec): Relationship {
  const scopes = Object.fromEntries(SCOPE_KEYS.map((k) => [k, "off" as ScopeState])) as Record<ScopeKey, ScopeState>;
  for (const k of ["profile.basic", "plans.manage", "progress.read", "exams.read", "messages"] as const) scopes[k] = "on";
  if (spec.examsOff) scopes["exams.read"] = "off";
  if (spec.reflectionsOn) scopes["reflections.read"] = "on";
  if (spec.origin === "auto")
    return { id: relationshipId(spec), studentId: spec.id, coachId: "burak", orgId: "burak-solo", status: spec.status ?? "active", since: DEMO_TODAY, billing: "student_pays", scopes: { ...AUTO_SCOPES }, origin: "auto" };
  return {
    id: relationshipId(spec),
    studentId: spec.id,
    coachId: "burak",
    orgId: "kavsak",
    status: spec.status ?? "active",
    since: pick(rng(hashSeed(spec.id)), ["2026-07-14", "2026-08-03", "2026-09-01", "2026-09-15", "2026-10-06"]),
    billing: "org_pays",
    scopes,
  };
}

const STUDENT_LINES = [
  "Hocam bugünkü setin yarısını bitirdim, akşam devam edeceğim.",
  "Deneme sonucumu girdim, sosyal kısmı düşük geldi.",
  "Paragrafta süre sorunu yaşıyorum, ne önerirsiniz?",
  "Bu haftaki programa bir tekrar günü ekleyebilir miyiz?",
  "Geometri çember konusunu anlamadım, video önerir misiniz?",
  "Teşekkürler hocam, plan çok iyi gidiyor.",
];
const COACH_LINES = [
  "Harika gidiyorsun, bu tempoyu koru.",
  "Yarın soru sayısını biraz azalttım, tekrar ağırlıklı olacak.",
  "Deneme analizini cumartesi birlikte yapalım.",
  "Yanlışlarını konu konu not almayı unutma.",
];

function genThread(spec: Spec): Thread {
  const r = rng(hashSeed(spec.id + "msg"));
  const id = `th-${spec.id}`;
  const count = 1 + Math.floor(r() * 4);
  const messages = Array.from({ length: count }, (_, i) => {
    const from = i % 2 === 0 ? ("student" as const) : ("coach" as const);
    const daysAgo = Math.min(spec.daysIdle + count - i - 1, 9);
    const at = new Date(Date.parse(`${addDays(DEMO_TODAY, -daysAgo)}T${String(9 + i * 3).padStart(2, "0")}:${String(Math.floor(r() * 60)).padStart(2, "0")}:00+03:00`));
    return { id: `${id}-m${i}`, threadId: id, from, text: from === "student" ? pick(r, STUDENT_LINES) : pick(r, COACH_LINES), at: at.toISOString() };
  });
  const last = messages[messages.length - 1]!;
  const unread = last.from === "student" && r() < 0.65;
  return {
    id,
    studentId: spec.id,
    coachId: "burak",
    messages,
    readAt: { student: last.at, coach: unread ? new Date(Date.parse(last.at) - 60_000).toISOString() : last.at },
  };
}

function genWeekHistory(spec: Spec) {
  const r = rng(hashSeed(spec.id + "hist"));
  return ELIF_WEEK_HISTORY.map((w) => ({
    weekStart: w.weekStart,
    completion: Math.max(0.1, Math.min(1, spec.diligence + (r() - 0.5) * 0.2)),
    minutes: Math.round(900 + spec.diligence * 700 + (r() - 0.5) * 200),
  }));
}

function lastActivityIso(daysIdle: number, id: string): string {
  const r = rng(hashSeed(id + "act"));
  const hour = 8 + Math.floor(r() * 12);
  const day = addDays(DEMO_TODAY, -daysIdle);
  const capped = daysIdle === 0 ? Math.min(hour, 13) : hour;
  return new Date(`${day}T${String(capped).padStart(2, "0")}:${String(Math.floor(r() * 60)).padStart(2, "0")}:00+03:00`).toISOString();
}

export const ROSTER: RosterEntry[] = [
  {
    ...ELIF,
    lastActivity: "2026-12-08T13:42:00+03:00",
    relationshipStatus: "active",
    diligence: 0.85,
    baseNet: 58,
    trend: 3,
    weekHistory: ELIF_WEEK_HISTORY,
  },
  ...SPECS.map((s) => ({
    id: s.id,
    name: s.name,
    grade: s.grade,
    field: s.field,
    targetYear: s.grade === "11" ? 2028 : 2027,
    targets: [s.target],
    minor: s.minor,
    lastActivity: lastActivityIso(s.daysIdle, s.id),
    relationshipStatus: s.status ?? ("active" as const),
    diligence: s.diligence,
    baseNet: s.baseNet,
    trend: s.trend,
    weekHistory: s.origin === "auto" ? [] : genWeekHistory(s),
    ...(s.origin ? { origin: s.origin } : {}),
  })),
];

/* ------------------------------------------------------------------------------------------
 * Ölçek örneği: koç panelinin 100 öğrenciyle nasıl davrandığını göstermek için varsayılan kadroyu 100'e tamamlayan sentetik
 * öğrenci. Varsayılan durumda yüklenmez; koç ekranındaki "Örnek ölçek" anahtarıyla store'a eklenir.
 * ------------------------------------------------------------------------------------------ */
const FIRST = ["Ahmet", "Ayşe", "Berk", "Bora", "Ceren", "Cem", "Deniz", "Doruk", "Ela", "Efe", "Elçin", "Emre", "Esma", "Furkan", "Gizem", "Hakan", "Hira", "Ilgın", "İpek", "İlker", "Kağan", "Kübra", "Leyla", "Mina", "Mehmet", "Nazlı", "Oğuz", "Özge", "Pelin", "Rüzgar", "Selin", "Sarp", "Şule", "Taylan", "Tuana", "Uğur", "Yağmur", "Yiğit", "Zehra", "Zafer"];
const LAST = ["Acar", "Akın", "Alkan", "Altun", "Bayram", "Bilgin", "Cengiz", "Coşkun", "Duman", "Ekinci", "Erol", "Gök", "Gür", "Işık", "Kalkan", "Karataş", "Keskin", "Koç", "Metin", "Oral", "Özkan", "Sarı", "Savaş", "Soylu", "Tan", "Taş", "Toprak", "Turan", "Ünal", "Yalçın", "Yaman", "Yıldız", "Yücel", "Zengin"];
const TARGETS: Record<StudentProfile["field"], string[]> = {
  SAY: ["Tıp", "Bilgisayar Mühendisliği", "Eczacılık", "Makine Mühendisliği", "Diş Hekimliği", "Matematik", "Moleküler Biyoloji"],
  EA: ["Hukuk", "İşletme", "Psikoloji", "Ekonomi", "Sınıf Öğretmenliği"],
  SÖZ: ["Tarih", "Türk Dili ve Edebiyatı", "Felsefe", "Gazetecilik"],
  DİL: ["İngilizce Öğretmenliği", "Mütercim-Tercümanlık", "İngiliz Dili ve Edebiyatı"],
};

function extraSpecs(count: number): Spec[] {
  const r = rng(hashSeed("olcek-100"));
  const used = new Set<string>();
  const out: Spec[] = [];
  let i = 0;
  while (out.length < count) {
    const name = `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
    if (used.has(name)) continue;
    used.add(name);
    const fx = r();
    const field: StudentProfile["field"] = fx < 0.5 ? "SAY" : fx < 0.8 ? "EA" : fx < 0.92 ? "SÖZ" : "DİL";
    const gx = r();
    const grade: StudentProfile["grade"] = gx < 0.55 ? "12" : gx < 0.8 ? "11" : "Mezun";
    const idle = r();
    const diligence = Math.round((0.45 + r() * 0.52) * 100) / 100;
    out.push({
      id: `ornek-${String(++i).padStart(3, "0")}`,
      name,
      grade,
      field,
      target: TARGETS[field][Math.floor(r() * TARGETS[field].length)]!,
      minor: grade !== "Mezun",
      daysIdle: idle < 0.6 ? 0 : idle < 0.82 ? 1 : idle < 0.9 ? 2 : 3 + Math.floor(r() * 5),
      diligence,
      baseNet: Math.round((grade === "11" ? 48 : grade === "Mezun" ? 78 : 62) + (r() - 0.5) * 24),
      trend: Math.round((0.3 + r() * 2.2) * 10) / 10,
      examsOff: r() < 0.06,
      reflectionsOn: r() < 0.2,
      skipStreak: r() < 0.04,
      netDrop: r() < 0.07,
      status: r() < 0.04 ? "pending_guardian" : undefined,
    });
  }
  return out;
}

/** Varsayılan kadroyla birlikte tam 100 öğrenci. */
const EXTRA_SPECS = extraSpecs(100 - ROSTER.length);

function toRosterEntry(s: Spec): RosterEntry {
  return {
    id: s.id,
    name: s.name,
    grade: s.grade,
    field: s.field,
    targetYear: s.grade === "11" ? 2028 : 2027,
    targets: [s.target],
    minor: s.minor,
    lastActivity: lastActivityIso(s.daysIdle, s.id),
    relationshipStatus: s.status ?? "active",
    diligence: s.diligence,
    baseNet: s.baseNet,
    trend: s.trend,
    weekHistory: genWeekHistory(s),
  };
}

export const EXTRA_ROSTER: RosterEntry[] = EXTRA_SPECS.map(toRosterEntry);
export const EXTRA_IDS = new Set(EXTRA_SPECS.map((s) => s.id));
export const EXTRA_DATA = {
  tasks: EXTRA_SPECS.flatMap(genTasks),
  exams: EXTRA_SPECS.flatMap(genExams),
  threads: EXTRA_SPECS.map(genThread),
  relationships: EXTRA_SPECS.map(genRelationship),
};
/** Ölçek örneği dahil tüm öğrenciler (kimliğe göre arama için). */
export const FULL_ROSTER: RosterEntry[] = [...ROSTER, ...EXTRA_ROSTER];
export const findStudent = (id: string) => FULL_ROSTER.find((s) => s.id === id);

export const ALL_TASKS: Task[] = [...ELIF_TASKS, ...SPECS.flatMap(genTasks)];
export const ALL_EXAMS: ExamResult[] = [...ELIF_EXAMS, ...SPECS.flatMap(genExams)];
export const ALL_THREADS: Thread[] = [ELIF_THREAD, ELIF_OLD_THREAD, ...SPECS.filter((s) => s.origin !== "auto").map(genThread)];
export const ALL_RELATIONSHIPS: Relationship[] = [ELIF_RELATIONSHIP, ELIF_OLD_RELATIONSHIP, ...SPECS.map(genRelationship)];
