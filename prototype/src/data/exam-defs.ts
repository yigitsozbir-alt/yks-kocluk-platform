import type { ExamResult, ExamType, QuestionResult } from "./types";

export interface ExamSection {
  key: string;
  label: string;
  short: string;
  questions: number;
}

/**
 * Deneme yapıları (ÖSYM YKS oturumları). AYT, öğrencinin alanına göre (prototipte Sayısal) gösterilir.
 * Soru sayıları resmi kılavuzla katalogda doğrulanacaktır (açık karar D-Q6).
 */
export const EXAM_SECTIONS: Record<ExamType, ExamSection[]> = {
  TYT: [
    { key: "tur", label: "Türkçe", short: "Türkçe", questions: 40 },
    { key: "sos", label: "Sosyal Bilimler", short: "Sosyal", questions: 20 },
    { key: "mat", label: "Temel Matematik", short: "Mat", questions: 40 },
    { key: "fen", label: "Fen Bilimleri", short: "Fen", questions: 20 },
  ],
  AYT: [
    { key: "mat", label: "Matematik", short: "Mat", questions: 40 },
    { key: "fiz", label: "Fizik", short: "Fizik", questions: 14 },
    { key: "kim", label: "Kimya", short: "Kimya", questions: 13 },
    { key: "bio", label: "Biyoloji", short: "Biyo", questions: 13 },
  ],
  YDT: [{ key: "ydl", label: "Yabancı Dil", short: "Dil", questions: 80 }],
};

export const EXAM_TYPE_LABEL: Record<ExamType, string> = {
  TYT: "TYT",
  AYT: "AYT · Sayısal",
  YDT: "YDT",
};

/**
 * PROTOTİP VARSAYIMI: net = doğru − yanlış / 4. Üretimde net sunucuda, sürümlenen resmi
 * kural kataloğuna göre deterministik hesaplanır (PRD J9, D-Q6).
 */
export function calcNet(r: QuestionResult): number {
  return Math.round((r.d - r.y / 4) * 100) / 100;
}

export function totalNet(sections: Record<string, QuestionResult>): number {
  return Math.round(Object.values(sections).reduce((s, r) => s + calcNet(r), 0) * 100) / 100;
}

export function maxNet(type: ExamType): number {
  return EXAM_SECTIONS[type].reduce((s, x) => s + x.questions, 0);
}

/** Bu sınavın branş (tek ders) denemesi olur mu? YDT zaten tek testtir. */
export function hasBranch(type: ExamType): boolean {
  return (EXAM_SECTIONS[type]?.length ?? 0) > 1;
}

/** Branş kaydı mı? Alan yoksa ya da tanınmıyorsa tam denemedir; eski kayıt böylece listesinden ve netlerden düşmez. */
export function isBranch(exam: Pick<ExamResult, "coverage">): boolean {
  return exam.coverage === "brans";
}

/** Bir testin sonucu geçerli mi: sayılar tam ve sıfırdan küçük değil; doğru + yanlış + boş = soru sayısı. */
export function validResult(r: QuestionResult, questions: number): boolean {
  return [r.d, r.y, r.b].every((n) => Number.isInteger(n) && n >= 0) && r.d + r.y + r.b === questions;
}

/** Branş kaydının dersi. Kayıt geçerli değilse null: tek ders olmalı, o sınavın dersi olmalı, sonucu geçerli olmalı. */
export function branchSection(exam: Pick<ExamResult, "type" | "sections">): ExamSection | null {
  const keys = Object.keys(exam.sections ?? {});
  const section = hasBranch(exam.type) && keys.length === 1 ? EXAM_SECTIONS[exam.type].find((s) => s.key === keys[0]) : undefined;
  const result = section && exam.sections[section.key];
  return section && result && validResult(result, section.questions) ? section : null;
}

/** Bu derste doğru ya da yanlış var mı? Hepsi boşsa dersin sonucu yoktur. */
const answered = (r: QuestionResult | undefined): boolean => !!r && r.d + r.y > 0;

/** Sonucu yalnızca bir derste olan denemenin o dersi; değilse null. Böyle bir tam deneme, hiçbir sayı kaybolmadan branşa çevrilebilir. */
export function onlySubject(exam: Pick<ExamResult, "type" | "sections">): ExamSection | null {
  const list = hasBranch(exam.type) ? EXAM_SECTIONS[exam.type].filter((s) => answered(exam.sections[s.key])) : [];
  return list.length === 1 ? list[0]! : null;
}

/** Tam denemeyi branş denemesine çevirir: yalnızca verilen ders kalır. Başka derste sonuç varsa null; çevrilseydi o sonuç kaybolurdu. */
export function asBranch(exam: ExamResult, key: string): ExamResult | null {
  const result = exam.sections[key];
  if (isBranch(exam) || !result || Object.entries(exam.sections).some(([k, r]) => k !== key && answered(r))) return null;
  const branch: ExamResult = { ...exam, coverage: "brans", sections: { [key]: result } };
  return branchSection(branch) ? branch : null;
}

/** Branş denemesini tam denemeye çevirir: öteki dersler boş sayılır. Tam denemede tür alanı yazılmaz. */
export function asFull(exam: ExamResult): ExamResult | null {
  if (!isBranch(exam) || !branchSection(exam)) return null;
  const full: ExamResult = { ...exam, sections: Object.fromEntries(EXAM_SECTIONS[exam.type].map((s) => [s.key, exam.sections[s.key] ?? { d: 0, y: 0, b: s.questions }])) };
  delete full.coverage;
  return full;
}

/** Boş durum metinleri için: "tam TYT". YDT'nin branşı olmadığından yalnızca "YDT". */
export function fullExamLabel(type: ExamType): string {
  return hasBranch(type) ? `tam ${type}` : type;
}
