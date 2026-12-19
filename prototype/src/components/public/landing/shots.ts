/**
 * Ana sayfadaki cihaz çerçevelerinde gösterilen GERÇEK panel ekranları (örnek veriyle).
 * Dosyaları scripts/ekran-goruntuleri.mjs üretir: public/tanitim/ekran/<id>-<acik|koyu>-<genişlik>.<avif|webp>.
 * Adlar ve boyutlar oradaki SHOTS ve DEVICES listeleriyle aynı olmalı; tests/landing.cjs bunu ekranlar.json'dan denetler.
 *
 * Alt metinler ekrandaki ana bilgiyi yazar. Panel ya da örnek veri değişirse buradaki metin de güncellenmeli.
 */
export type Device = "telefon" | "dizustu";
export type ShotId = "bugun" | "plan" | "denemeler" | "hedef" | "gorev" | "mesaj" | "veli-izin" | "veli" | "koc" | "koc-ogrenci" | "kurum";
export type ShotTheme = "acik" | "koyu";

export const DEVICE: Record<Device, { width: number; height: number; files: readonly number[] }> = {
  telefon: { width: 390, height: 844, files: [390, 780] },
  dizustu: { width: 1280, height: 800, files: [480, 960] },
};

export const SHOTS: Record<ShotId, { device: Device; alt: string }> = {
  bugun: {
    device: "telefon",
    alt: "Öğrenci panelinin Bugün ekranı: 8 Aralık Salı, 6 görevin 2'si tamamlandı; günlük çalışma süresi, çözülen soru sayısı ve hedef kartı.",
  },
  plan: {
    device: "telefon",
    alt: "Öğrencinin haftalık planı: 7–13 Aralık haftası, gün sekmeleri ve Salı günün görevleri; her görevde ders, soru sayısı ve süre.",
  },
  denemeler: {
    device: "telefon",
    alt: "Denemeler ekranı, TYT: son net 83,75, son 3 deneme ortalaması 80,00, 7 deneme ve toplam net eğilimi grafiği.",
  },
  hedef: {
    device: "telefon",
    alt: "Hedef kartı: YKS 2027 hedefi Örnek Üniversitesi Tıp; TYT 80,00/100 ve AYT 39,67/62 net, her birinde hedefe kalan net.",
  },
  gorev: {
    device: "telefon",
    alt: "Görev ayrıntısı, Türev — uygulamalar: durum Tamamlandı; 30 doğru, 6 yanlış, 4 boş, net 28,50; çalışma süresi 72 dakika ve isteğe bağlı kendi notu alanı.",
  },
  mesaj: {
    device: "telefon",
    alt: "Öğrenci ile koçu Burak Aydın arasındaki mesajlaşma: deneme sonucu ve fen için süreli soru seti önerisi.",
  },
  "veli-izin": {
    device: "telefon",
    alt: "Öğrencinin Veliler ekranı: bağlı veli ve velinin görebildikleri ile göremedikleri; mesajlar ve gün sonu notları göremedikleri arasında.",
  },
  veli: {
    device: "telefon",
    alt: "Veli panelinin özet ekranı: öğrencinin bu haftaki ve geçen haftaki görev tamamlama oranı, bekleyen onay ve etkin koçluk sayısı.",
  },
  koc: {
    device: "dizustu",
    alt: "Koç panelinde öğrenci listesi: 25 öğrenci; üstte koç isteyen bir öğrencinin bugün atandığını bildiren uyarı, dikkat gerektiren 5 öğrenci, öğrenci kartları ve seçili öğrencinin haftalık özeti.",
  },
  "koc-ogrenci": {
    device: "dizustu",
    alt: "Koç panelinde öğrenci ayrıntısı, Elif Aksoy: bu hafta 7 görevin 6'sı tamam, son TYT neti 83,75, son AYT neti 44,50, haftalık çalışma 5 saat 32 dakika; günlere göre görevler, net gelişimi ve öğrencinin belirlediği paylaşım kapsamı (gün sonu notları kapalı).",
  },
  kurum: {
    device: "dizustu",
    alt: "Kurum panelinin genel bakış ekranı: koltuk kullanımı, koç ataması bekleyen öğrenciler, koç başına öğrenci sayıları ve kurum geneli eğilim.",
  },
};

const BASE = "/tanitim/ekran";

export function shotSrcSet(id: ShotId, theme: ShotTheme, format: "avif" | "webp"): string {
  return DEVICE[SHOTS[id].device].files.map((w) => `${BASE}/${id}-${theme}-${w}.${format} ${w}w`).join(", ");
}

export function shotFallback(id: ShotId, theme: ShotTheme): string {
  return `${BASE}/${id}-${theme}-${DEVICE[SHOTS[id].device].files[0]}.webp`;
}
