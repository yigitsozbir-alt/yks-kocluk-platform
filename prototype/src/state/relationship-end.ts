/**
 * Koçluğun bitişi: koçun seçebildiği nedenler, girdiklerinin denetimi, kayda yazılan bitiş bilgisi ve öğrencinin
 * okuyacağı cümle. Pencere ile veri katmanı aynı denetimi kullanır; pencerenin kabul ettiğini veri katmanı reddetmez.
 *
 * Biten koçluk yeniden açılmaz: "Geri al" yoktur. Aynı koçla yeniden çalışmak yeni bir koçluk kaydıdır; önceki
 * koçluğun görevleri ve notları ona geçmez (bkz. access.ts, coachingOf).
 */
import type { EndedBy, EndReason, Relationship } from "@/data/types";

/** Nedenler tarafsız yazılır: öğrenci okur ve reşit olmayabilir. */
export const END_REASONS: { value: EndReason; label: string }[] = [
  { value: "birlikte", label: "Birlikte karar verdik" },
  { value: "tamamlandi", label: "Çalışma dönemi tamamlandı" },
  { value: "program", label: "Programım artık uygun değil" },
  { value: "gorusme", label: "Uzun süredir görüşemedik" },
  { value: "diger", label: "Başka bir neden" },
];

/** Koçun öğrenciye notunun en uzun hâli (karakter). */
export const END_NOTE_MAX = 300;

export interface EndInput {
  reason: EndReason;
  note?: string;
}

/** Koçun girdiğindeki eksikler, alan alan. Boş nesne: kaydedilebilir. */
export function endInputErrors(input: { reason?: string | null; note?: string }): { reason?: string; note?: string } {
  const note = input.note?.trim() ?? "";
  const out: { reason?: string; note?: string } = {};
  if (!END_REASONS.some((r) => r.value === input.reason)) out.reason = "Bir neden seç.";
  if (note.length > END_NOTE_MAX) out.note = `Not en çok ${END_NOTE_MAX} karakter olabilir.`;
  else if (input.reason === "diger" && !note) out.note = "“Başka bir neden” seçtiğin için kısa bir açıklama yaz.";
  return out;
}

/** Biten koçluk kaydı. Başlangıç, paylaşımlar ve geri kalan her alan olduğu gibi kalır. Nedeni yalnızca koç yazar. */
export function endedRelationship(rel: Relationship, by: EndedBy, at: string, input?: EndInput): Relationship {
  const note = input?.note?.trim();
  return { ...rel, status: "ended", endedAt: at, endedBy: by, ...(rel.status === "active" ? {} : { neverStarted: true as const }), ...(input ? { endReason: input.reason } : {}), ...(note ? { endNote: note } : {}) };
}

/** Koçun seçtiği nedenin adı; koç bitirmediyse yoktur. */
export function endReasonLabel(rel: Relationship): string | undefined {
  return END_REASONS.find((r) => r.value === rel.endReason)?.label;
}

/** Öğrencinin okuduğu cümle (noktasız): koçluğu kim bitirdi. Yazılı değilse (eski kayıt) yoktur. */
export function endedByText(rel: Relationship, coachName: string): string | undefined {
  if (rel.endedBy === "coach") return `${coachName} koçluğu sona erdirdi`;
  if (rel.endedBy === "student") return rel.neverStarted ? "Sen vazgeçtin; koçluk başlamadı" : "Koçluğu sen sona erdirdin";
  if (rel.endedBy === "guardian") return "Velin onay vermedi; koçluk başlamadı";
  return undefined;
}
