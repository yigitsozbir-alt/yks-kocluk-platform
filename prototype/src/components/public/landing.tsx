import { PublicShell } from "./public-shell";
import { Coaching } from "./landing/coaching";
import { Faq } from "./landing/faq";
import { FinalCta } from "./landing/final-cta";
import { Hero } from "./landing/hero";
import { CompareSection, PackagesSection } from "./landing/packages-section";
import { TourSection } from "./landing/tour-section";
import { Trust } from "./landing/trust";

/**
 * Ana sayfa (kararlar: TASARIM_KARARLARI.md §18).
 * Akış: giriş → nasıl çalışır (#urun, ürün tanıtımı) → paketler (#paketler) → karşılaştırma (#karsilastirma) →
 * koçluk süreci (#kocluk) → güven (#guven) → SSS (#sss) → son çağrı (#basla).
 * Kaldırılan bölümler ve gerekçeleri: strateji §2.1 (eski bileşen dosyaları sahibinin onayına kadar silinmedi).
 * Sayfa sunucuda oluşturulur; istemci bileşenleri yalnızca tanıtım, paket seçici ve karşılaştırmadır.
 */
export function Landing() {
  return (
    <PublicShell footerNote="Fotoğraflar temsilîdir: yapay zekâ ile üretildi, kişiler gerçek değildir.">
      <Hero />
      <TourSection />
      <PackagesSection />
      <CompareSection />
      <Coaching />
      <Trust />
      <Faq />
      <FinalCta />
    </PublicShell>
  );
}
