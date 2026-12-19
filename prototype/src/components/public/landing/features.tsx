import Link from "next/link";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";

/**
 * 6. Panellerde başka neler var: tanıtımda gösterilmeyen ama prototipte açılıp denenebilen özellikler.
 * Rol kartlarından ayrışsın diye kart dizisi değil, iki sütunlu sade bir liste (plan §12). Başlıklar ilgili
 * ekrana gider. Metinler o ekranların kendi açıklamalarından alındı.
 */
const FEATURES: readonly { title: string; text: string; href?: string }[] = [
  {
    title: "Şablonlar ve toplu mesaj",
    text: "Koç sık kullandığı haftalık planı şablon olarak saklar, öğrenci planına tek adımda uygular. Toplu mesaj her öğrencinin kendi sohbetine ayrı gider; mesaj paylaşımı kapalı olan atlanır.",
    href: "/koc/sablonlar",
  },
  {
    title: "Kart ve tablo görünümü",
    text: "Koçun öğrenci listesi kart ya da tablo olarak açılır. 100 öğrencilik örnekle denenebilir.",
    href: "/koc",
  },
  {
    title: "Koltuk ve koç yönetimi",
    text: "Kurum koltuk kullanımını, koç başına öğrenci yükünü ve koç ataması bekleyen öğrencileri görür.",
    href: "/kurum/koclar",
  },
  {
    title: "Denetim kaydı ve saklama kuralları",
    text: "Kurumdaki yönetim işlemleri denetim kaydında listelenir. Saklama kuralları kayıtların ne kadar tutulacağını belirler.",
    href: "/kurum/denetim",
  },
  {
    title: "Veri indirme ve hesap silme",
    text: "Öğrenci, veli, koç ve kurum kendi verisini indirebilir, silme talebi başlatabilir. Talep bekleme süresi içinde iptal edilebilir.",
    href: "/ogrenci/gizlilik",
  },
  {
    title: "Açık ve koyu tema",
    text: "Üst çubuktaki düğmeyle değişir; seçimin bu tarayıcıda hatırlanır.",
  },
];

export function Features() {
  return (
    <section id="ozellikler" aria-labelledby="ozellikler-baslik" className="border-y border-line-subtle bg-surface">
      <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16")}>
        <div>
          <h2 id="ozellikler-baslik" className="text-headline font-semibold text-fg">
            Panellerde başka neler var?
          </h2>
          <p className="mt-4 text-lead text-fg-secondary">Bu listede yalnızca prototipte açılıp denenebilen özellikler var.</p>
        </div>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-10 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title} className="border-t border-line-subtle py-5">
              <h3 className="text-body font-semibold text-fg">
                {/* Bağlantı satır içi kalır; dikey dolgu satırı kaydırmadan dokunma alanını 24 px'in üstüne çıkarır. */}
                {f.href ? (
                  <Link href={f.href} className="py-1 underline decoration-line-strong underline-offset-4 hover:decoration-current">
                    {f.title}
                  </Link>
                ) : (
                  f.title
                )}
              </h3>
              <p className="mt-1.5 text-body text-fg-secondary">{f.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
