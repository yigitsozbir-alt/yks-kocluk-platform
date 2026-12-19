import type { SubjectId, TaskType } from "./types";

export interface SubjectDef {
  id: SubjectId;
  name: string;
  /** lucide simge adı; bkz. components/domain/subject.tsx */
  icon: string;
}

/** Renk tek başına anlam taşımaz: ders her yerde simge ve adla birlikte gösterilir (UX §6.4). */
export const SUBJECTS: Record<SubjectId, SubjectDef> = {
  mat: { id: "mat", name: "Matematik", icon: "sigma" },
  geo: { id: "geo", name: "Geometri", icon: "triangle" },
  fiz: { id: "fiz", name: "Fizik", icon: "atom" },
  kim: { id: "kim", name: "Kimya", icon: "flask" },
  bio: { id: "bio", name: "Biyoloji", icon: "leaf" },
  tur: { id: "tur", name: "Türkçe", icon: "book" },
  tar: { id: "tar", name: "Tarih", icon: "landmark" },
  cog: { id: "cog", name: "Coğrafya", icon: "globe" },
  genel: { id: "genel", name: "Genel", icon: "clipboard" },
};

export const SUBJECT_ORDER: SubjectId[] = ["mat", "geo", "fiz", "kim", "bio", "tur", "tar", "cog"];

export const TASK_TYPES: Record<TaskType, { label: string; short: string }> = {
  konu: { label: "Konu çalışması", short: "Konu" },
  soru: { label: "Soru çözümü", short: "Soru" },
  tekrar: { label: "Tekrar", short: "Tekrar" },
  deneme: { label: "Deneme", short: "Deneme" },
};
