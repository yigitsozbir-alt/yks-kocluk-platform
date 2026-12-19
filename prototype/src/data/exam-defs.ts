import type { ExamType, QuestionResult } from "./types";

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
