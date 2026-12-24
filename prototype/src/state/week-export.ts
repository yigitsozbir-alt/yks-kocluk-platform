/** Haftalık programın Excel satırları. Dosyayı `lib/tablo` yazar; burada yalnızca hangi görevin nasıl yazılacağı belirlenir. */
import { SUBJECTS, TASK_TYPES } from "@/data/subjects";
import { STATUS_LABEL } from "@/data/task-labels";
import type { Task } from "@/data/types";
import { formatWeekday } from "@/lib/format";
import type { ExportTask } from "@/lib/tablo";

/**
 * Dosyadan gelen taslakta seçim bekleyen alan: `review` metinleri alanın adıyla başlar
 * ("Gün …", "Ders …", "Tür …", "Konu …", "Soru sayısı …", "Süre …").
 */
export function awaiting(t: Task, field: "Gün" | "Ders" | "Tür" | "Konu" | "Soru sayısı" | "Süre"): boolean {
  return !!t.review?.some((r) => r.startsWith(field));
}

export function dotted(day: string): string {
  return `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;
}

/**
 * Haftanın koç görevleri (taslaklar dahil), gün sırasıyla. Öğrencinin kendi görevleri katılmaz.
 * Öğrenci ilerlemesini paylaşmıyorsa Durum sütunu boş kalır: dosya, ekranda görünmeyen bilgiyi taşımaz.
 */
export function weekExportTasks(tasks: Task[], { progress }: { progress: boolean }): ExportTask[] {
  return tasks
    .filter((t) => t.source === "coach")
    .sort((a, b) => a.date.localeCompare(b.date))
    // Seçim bekleyen alan boş yazılır: dosya yeniden yüklenince yine sorulur, yer tutucu değer gerçekmiş gibi geri gelmez.
    .map((t) => ({
      date: t.date,
      weekday: awaiting(t, "Gün") ? "" : formatWeekday(t.date),
      dateLabel: awaiting(t, "Gün") ? "" : dotted(t.date),
      subject: awaiting(t, "Ders") ? "" : SUBJECTS[t.subject].name,
      type: awaiting(t, "Tür") ? "" : TASK_TYPES[t.type].label,
      topic: awaiting(t, "Konu") ? "" : t.topic,
      title: t.title,
      description: t.description,
      targetQuestions: awaiting(t, "Soru sayısı") ? undefined : t.targetQuestions,
      targetMinutes: awaiting(t, "Süre") ? undefined : t.targetMinutes,
      status: t.draft ? "Taslak" : progress ? STATUS_LABEL[t.status] : "",
    }));
}
