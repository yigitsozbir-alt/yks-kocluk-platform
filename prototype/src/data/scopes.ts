/**
 * Veri modelindeki kanonik ilişki kapsamları — arayüz metinleri.
 * Prototipte kapsam anahtarları yalnızca görünümü değiştirir; gerçek bir erişim denetimi yoktur.
 */
import type { ScopeKey } from "./types";

export interface ScopeMeta {
  label: string;
  /** Öğrencinin bakış açısından: koç neyi görür/yapar */
  student: string;
  /** Koçun bakış açısından kısa açıklama */
  coach: string;
  /** Kapatılamaz (ilişkinin ön koşulu) */
  required?: boolean;
  /** Üretimde kapalı ya da henüz kullanılamaz */
  unavailable?: string;
  /** Varsayılan değer metni */
  defaultText: string;
}

export const SCOPE_ORDER: ScopeKey[] = [
  "profile.basic",
  "plans.manage",
  "progress.read",
  "exams.read",
  "messages",
  "exams.write",
  "history.past_exams",
  "reflections.read",
  "ai_insights.use",
];

export const SCOPE_META: Record<ScopeKey, ScopeMeta> = {
  "profile.basic": {
    label: "Temel profil",
    student: "Görünen adın, sınıfın, alanın, hedeflerin, hedef yılın ve 18 yaşından küçük olup olmadığın.",
    coach: "Ad, sınıf, alan, hedefler, hedef yıl, 18 yaş altı bilgisi",
    required: true,
    defaultText: "Zorunlu",
  },
  "plans.manage": {
    label: "Plan ve görevler",
    student: "Koçun sana görev atayabilir ve planlarını görebilir.",
    coach: "Plan oluşturma, görev atama, planı görme",
    defaultText: "Açık",
  },
  "progress.read": {
    label: "Görev ilerlemesi",
    student: "Tamamladığın görevler, doğru/yanlış/boş sayıları, çalışma süren, görev notların ve son etkinlik zamanın.",
    coach: "Görev ilerlemesi, D/Y/B, çalışma süresi, görev notları, son etkinlik",
    defaultText: "Açık",
  },
  "exams.read": {
    label: "Deneme sonuçları",
    student: "İlişki süresince girdiğin deneme netleri.",
    coach: "Deneme sonuçları (ilişki süresince)",
    defaultText: "Açık",
  },
  messages: {
    label: "Mesajlaşma",
    student: "Koçunla birebir yazışma. Velin bu mesajları göremez.",
    coach: "Öğrenciyle birebir sohbet",
    defaultText: "Açık",
  },
  "exams.write": {
    label: "Koçun deneme girmesi",
    student: "Koçun senin adına deneme sonucu girebilir; girdiği kayıtlar “koç girdi” olarak işaretlenir.",
    coach: "Öğrenci adına deneme sonucu girme",
    defaultText: "Kapalı, sen açarsın",
  },
  "history.past_exams": {
    label: "Önceki denemeler",
    student: "Bu koçla çalışmaya başlamadan önceki deneme sonuçların.",
    coach: "İlişki öncesi deneme sonuçları",
    defaultText: "Kapalı",
  },
  "reflections.read": {
    label: "Gün sonu notları",
    student: "Gün sonunda girdiğin enerji puanı ve kısa notun.",
    coach: "Gün sonu enerji ve notları",
    defaultText: "Kapalı",
  },
  "ai_insights.use": {
    label: "Yapay zekâ asistanı",
    student: "Koçun, senin verinle yapay zekâ asistanını kullanabilir.",
    coach: "Bu öğrencinin verisiyle yapay zekâ asistanı",
    unavailable: "Yapay zekâ özellikleri üretimde kapalı; hukuk, gizlilik ve güvenlik onayından önce açılmaz.",
    defaultText: "Kapalı",
  },
};
