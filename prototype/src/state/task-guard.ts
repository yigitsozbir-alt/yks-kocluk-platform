import type { Task } from "@/data/types";

/**
 * Koçun görev üzerindeki işlemleri ve öğrencinin kaydının korunması (kullanıcı kararı, 17.12.2026).
 *
 * Öğrencinin kaydı: durum işareti, doğru/yanlış/boş sonucu, çalışma süresi ve not. Koçun hiçbir işlemi bu
 * alanlara yazmaz, onları silmez ya da anlamını değiştirmez. Değişiklik kaydı koruyamıyorsa işlem yapılmaz.
 * Arayüz aynı denetimi önceden yapar ve nedenini alanın yanında söyler; depo (reducer) da ayrıca uygular.
 * Kural arayüz ve prototip deposu kuralıdır; prototipte gerçek yetkilendirme yoktur.
 */

/** Öğrenci bu görevde bir şey girdi mi: durum işareti, sonuç, çalışma süresi ya da not. */
export function hasStudentRecord(t: Task): boolean {
  return t.status !== "bekliyor" || !!t.result || t.actualMinutes != null || !!t.note?.trim();
}

/** Koç düzenleyebilir: kendi eklediği, tamamlanmamış (bekliyor, kısmen, atlandı) ve plandan kaldırılmamış görev. */
export function coachCanEdit(t: Task): boolean {
  return t.source === "coach" && t.status !== "tamamlandi" && !t.removedAt;
}

/**
 * Koçun "sil" düğmesinin yaptığı iş. Öğrencinin kaydı yoksa görev silinir. Kayıt varsa silmek kaydı yok
 * edeceği için görev yalnızca plandan kaldırılır: kayıt yerinde kalır, görev geri alınabilir.
 */
export function coachRemoveKind(t: Task): "sil" | "kaldir" {
  return hasStudentRecord(t) ? "kaldir" : "sil";
}

/**
 * Öğrenci ilerlemesini paylaşmıyorsa, bir şey girdiği görev koç için bütünüyle kilitlidir: düzenlenmez, silinmez,
 * plandan kaldırılmaz. Neyin kilitli olduğunu tek tek söylemek (ör. "soru sayısı azaltılamaz") gizlenen kaydı ele
 * verirdi. Koç yalnızca görevin kilitli olduğunu görür; durumunu, sonucunu ve notunu görmez.
 */
export function lockedForCoach(t: Task, progress: boolean): boolean {
  return !progress && t.source === "coach" && hasStudentRecord(t);
}

/** Koçun formda değiştirebildiği alanlar. Öğrencinin alanları (durum, sonuç, süre, not) burada yoktur. */
export type CoachTaskEdit = Pick<Task, "date" | "subject" | "type" | "title" | "topic" | "description" | "targetQuestions" | "targetMinutes">;

export interface LockedFields {
  /** Gün, ders ve tür: işaretlenmiş görevin kaydı o güne, o derse ve o türe aittir. */
  date: boolean;
  subject: boolean;
  type: boolean;
  /** Soru sayısı bu değerin altına inemez (öğrencinin girdiği sonuç bu sayıya göre denetlenir); artırılabilir. */
  questionsFloor: number | null;
  /** Planlanan süre: işaretli görevde çalışma süresi girilmemişse süre planlanandan sayılır. */
  minutes: boolean;
}

export function lockedFields(t: Task): LockedFields {
  const marked = t.status !== "bekliyor";
  const history = marked || !!t.result;
  return {
    date: marked,
    subject: history,
    type: history,
    questionsFloor: t.result && t.targetQuestions ? t.targetQuestions : null,
    minutes: (t.status === "tamamlandi" || t.status === "kismen") && t.actualMinutes == null,
  };
}

export type ConflictField = "task" | "date" | "subject" | "type" | "questions" | "minutes";
export interface EditConflict {
  field: ConflictField;
  message: string;
}

/** Görünen ve okunan açıklamalar. Öğrencinin girdiği değer yazılmaz (ilerleme paylaşımı kapalı olabilir). */
export const LOCK_TEXT = {
  marked: "Öğrenci bu görevi işaretlediği için gün, ders ve tür değiştirilemez: kaydı bu güne ve bu derse ait.",
  result: "Öğrenci sonuç girdiği için ders ve tür değiştirilemez.",
  questions: "Öğrenci sonuç girdiği için soru sayısı azaltılamaz; artırabilirsin.",
  minutes: "Öğrencinin çalışma süresi bu süreden sayılıyor; süre değiştirilemez.",
  completed: "Öğrenci bu görevi tamamladı. Tamamlanan görev düzenlenemez; değişikliğin kaydedilmedi.",
  removed: "Görev plandan kaldırıldı; değişikliğin kaydedilmedi.",
  notCoach: "Bu görevi öğrenci ekledi; yalnızca görüntüleyebilirsin.",
  hidden: "Bu görev değiştirilemez: öğrencinin kaydı korunuyor. Görev ilerlemesi paylaşımı açık olmadığı için kaydı göremezsin.",
} as const;

/**
 * Koçun düzenlemesi öğrencinin kaydını koruyor mu? Boş dizi: korunuyor. Denetim, görevin şu anki hâliyle yapılır
 * (koç formu açtıktan sonra öğrenci görevi işaretlemiş olabilir).
 */
export function coachEditConflicts(current: Task, edit: CoachTaskEdit): EditConflict[] {
  if (current.source !== "coach") return [{ field: "task", message: LOCK_TEXT.notCoach }];
  if (current.status === "tamamlandi") return [{ field: "task", message: LOCK_TEXT.completed }];
  if (current.removedAt) return [{ field: "task", message: LOCK_TEXT.removed }];
  const lock = lockedFields(current);
  const why = current.status !== "bekliyor" ? LOCK_TEXT.marked : LOCK_TEXT.result;
  const out: EditConflict[] = [];
  if (lock.date && edit.date !== current.date) out.push({ field: "date", message: why });
  if (lock.subject && edit.subject !== current.subject) out.push({ field: "subject", message: why });
  if (lock.type && edit.type !== current.type) out.push({ field: "type", message: why });
  if (lock.questionsFloor != null && (edit.targetQuestions ?? 0) < lock.questionsFloor) out.push({ field: "questions", message: LOCK_TEXT.questions });
  if (lock.minutes && edit.targetMinutes !== current.targetMinutes) out.push({ field: "minutes", message: LOCK_TEXT.minutes });
  return out;
}

/**
 * Düzenlemeyi uygular. Yalnızca koçun alanları değişir; kimlik, öğrenci, kaynak, taslak durumu ve öğrencinin
 * bütün alanları görevin şu anki hâlinden alınır. Dosyadan gelen "seçim gerekiyor" notları kayıtla kalkar.
 */
export function applyCoachEdit(current: Task, edit: CoachTaskEdit): Task {
  return {
    ...current,
    date: edit.date,
    subject: edit.subject,
    type: edit.type,
    title: edit.title,
    topic: edit.topic,
    description: edit.description,
    targetQuestions: edit.targetQuestions,
    targetMinutes: edit.targetMinutes,
    review: undefined,
  };
}

export type CoachTaskAction =
  | { type: "task/coachEdit"; id: string; edit: CoachTaskEdit }
  | { type: "task/coachDelete"; id: string }
  | { type: "task/coachRemove"; id: string; at: string }
  | { type: "task/coachRestore"; id: string };

/**
 * Koçun işlemini görev listesine uygular (deponun bu işlemler için tek yolu). Kaydı koruyamayan ya da kurala uymayan
 * işlem listeyi değiştirmez: aynı dizi döner.
 * - Düzenleme: yalnızca koçun alanları; çakışma varsa (bkz. coachEditConflicts) hiç uygulanmaz.
 * - Silme: yalnızca öğrencinin kaydı olmayan koç görevi. Kaydı olan görev silinmez, "kaldır" ile plandan kaldırılır.
 * - Kaldırma: koçun düzenleyebildiği görev; kayıt yerinde kalır, removedAt yazılır. Geri alma removedAt'i siler.
 */
export function applyCoachAction(tasks: Task[], action: CoachTaskAction): Task[] {
  const cur = tasks.find((t) => t.id === action.id);
  if (!cur) return tasks;
  switch (action.type) {
    case "task/coachEdit":
      if (coachEditConflicts(cur, action.edit).length) return tasks;
      return tasks.map((t) => (t === cur ? applyCoachEdit(cur, action.edit) : t));
    case "task/coachDelete":
      if (cur.source !== "coach" || hasStudentRecord(cur)) return tasks;
      return tasks.filter((t) => t !== cur);
    case "task/coachRemove":
      if (!coachCanEdit(cur)) return tasks;
      return tasks.map((t) => (t === cur ? { ...t, removedAt: action.at } : t));
    case "task/coachRestore":
      if (!cur.removedAt) return tasks;
      return tasks.map((t) => (t === cur ? { ...t, removedAt: undefined } : t));
  }
}

/** Dosyayla "değiştir"de silinebilecek görevler: istenenlerden yalnızca bu öğrencinin, koçun eklediği ve kaydı olmayanlar. */
export function importRemovableIds(tasks: Task[], studentId: string, removeIds: string[]): Set<string> {
  const ask = new Set(removeIds);
  return new Set(tasks.filter((t) => ask.has(t.id) && t.studentId === studentId && t.source === "coach" && !hasStudentRecord(t)).map((t) => t.id));
}
