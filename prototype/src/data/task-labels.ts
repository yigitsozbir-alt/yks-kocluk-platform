/** Görevin ekranda ve dosyada görünen adları. JSX içermez: ekranlar, Excel aktarımı ve birim testleri ortak kullanır. */
import { formatDuration } from "@/lib/format";
import { TASK_TYPES } from "./subjects";
import type { Task } from "./types";

/** Görev adı: koçun verdiği ad, yoksa konu. */
export const taskName = (t: Task) => t.title ?? t.topic;

/** Kartlarda tek ölçü: soru görevlerinde soru sayısı, diğerlerinde süre. */
export function taskQty(t: Task): string {
  return t.targetQuestions && (t.type === "soru" || t.type === "deneme") ? `${t.targetQuestions} soru` : formatDuration(t.targetMinutes);
}

export function taskMeta(t: Task): string {
  const parts = [TASK_TYPES[t.type].label];
  if (t.targetQuestions) parts.push(`${t.targetQuestions} soru`);
  parts.push(formatDuration(t.targetMinutes));
  return parts.join(" · ");
}

export const STATUS_LABEL: Record<Task["status"], string> = {
  bekliyor: "Bekliyor",
  tamamlandi: "Tamamlandı",
  kismen: "Kısmen",
  atlandi: "Atlandı",
};
