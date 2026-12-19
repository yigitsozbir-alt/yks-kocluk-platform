import Link from "next/link";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { Comparison } from "@/components/public/packages/comparison";
import { KEY_COMPARISON } from "@/components/public/packages/data";
import { FamilyPicker } from "@/components/public/packages/family-picker";
import { cn } from "@/lib/cn";

/**
 * 3. Paketler (#paketler): üç aile, durum seçimiyle.
 * 4. Karşılaştırma (#karsilastirma): satın almadan önce en çok sorulan farklar; tamamı paket sayfasında.
 * Fiyat yazılmaz: hiçbir yerde rakam yoktur, "Henüz belirlenmedi" yazar.
 */
const TEXT_LINK = "inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4 hover:decoration-2";

export function PackagesSection() {
  return (
    <section id="paketler" aria-labelledby="paketler-baslik" className="border-y border-line-subtle bg-subtle">
      <div className={cn(SITE_WRAP, "py-16 sm:py-24")}>
        <h2 id="paketler-baslik" className="text-headline font-semibold text-fg">
          Hangi paket sana uygun?
        </h2>
        <p id="paketler-baslik-aciklama" className="mt-4 max-w-2xl text-lead text-fg-secondary">
          Durumunu seç; o paketin neleri kapsadığını, kimin ödediğini ve bu sürümde neyin olmadığını gör. Fiyatlar henüz belirlenmedi.
        </p>
        <div className="mt-10">
          <FamilyPicker headingId="paketler-baslik" />
        </div>
      </div>
    </section>
  );
}

export function CompareSection() {
  return (
    <section id="karsilastirma" aria-labelledby="karsilastirma-baslik" className="bg-surface">
      <div className={cn(SITE_WRAP, "py-16 sm:py-24")}>
        <h2 id="karsilastirma-baslik" className="text-headline font-semibold text-fg">
          Paketleri karşılaştır
        </h2>
        <p className="mt-4 max-w-2xl text-lead text-fg-secondary">
          Satın almadan önce en çok sorulan farklar. Ödeme dönemi, iptal ve iade dahil bütün satırlar paket sayfasında.
        </p>
        <div className="mt-8">
          <Comparison groups={KEY_COMPARISON} caption="Üç paketin temel farkları" />
        </div>
        <p className="mt-6">
          <Link href="/fiyatlandirma#karsilastirma" className={TEXT_LINK}>
            Tam karşılaştırmayı aç
          </Link>
        </p>
      </div>
    </section>
  );
}
