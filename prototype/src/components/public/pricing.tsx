import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { FAQ_BY_ID } from "@/components/public/faq-data";
import { FaqList } from "@/components/public/landing/faq";
import { Comparison } from "@/components/public/packages/comparison";
import { COMPARISON, PERIODS } from "@/components/public/packages/data";
import { FamilyPicker } from "@/components/public/packages/family-picker";
import { cn } from "@/lib/cn";
import { PublicShell } from "./public-shell";

/**
 * Paketler ve karşılaştırma (/fiyatlandirma). Ana sayfadaki paket bölümünün tamamı: aile seçici, bütün karşılaştırma
 * satırları, ödeme dönemi önerileri ve ödeme soruları. Veri tek kaynaktan gelir (packages/data.ts, faq-data.tsx);
 * fiyat yazılmaz ve karar kodu gösterilmez.
 */
export function Pricing() {
  return (
    <PublicShell>
      <section aria-labelledby="fiyat-baslik" className="border-b border-line-subtle">
        <div className={cn(SITE_WRAP, "py-14 lg:py-20")}>
          <h1 id="fiyat-baslik" className="max-w-3xl text-display font-semibold text-fg">
            Paketler ve karşılaştırma
          </h1>
          <p className="mt-4 max-w-2xl text-lead leading-relaxed text-fg-secondary">Üç paket: tek başına çalışan öğrenci, koçla çalışan öğrenci ve kurum. Durumunu seç, kapsamı ve farkları karşılaştır.</p>
          <Banner tone="warning" title="Fiyatlar henüz belirlenmedi" className="mt-8 max-w-3xl">
            Bu önizlemede ödeme alınmaz. Paketlerin kapsamı bugünkü prototipe göre yazıldı; ödeme dönemleri öneridir.
          </Banner>
        </div>
      </section>

      <section aria-labelledby="secim-baslik" className="border-b border-line-subtle bg-subtle">
        <div className={cn(SITE_WRAP, "py-14 lg:py-20")}>
          <h2 id="secim-baslik" className="text-headline font-semibold text-fg">
            Hangi paket sana uygun?
          </h2>
          <p id="secim-baslik-aciklama" className="mt-4 max-w-2xl text-lead text-fg-secondary">
            Durumunu seç; o paketin neleri kapsadığını, kimin ödediğini ve bu sürümde neyin olmadığını gör.
          </p>
          <div className="mt-10">
            <FamilyPicker headingId="secim-baslik" />
          </div>
        </div>
      </section>

      <section id="karsilastirma" aria-labelledby="karsilastirma-baslik" className="border-b border-line-subtle bg-surface">
        <div className={cn(SITE_WRAP, "py-14 lg:py-20")}>
          <h2 id="karsilastirma-baslik" className="text-headline font-semibold text-fg">
            Bütün farklar
          </h2>
          <p className="mt-4 max-w-2xl text-lead text-fg-secondary">Özellikler, koç desteği, veli ve kurum, gizlilik, sınırlar ve ödeme. “Planlanıyor” yazan satır bu sürümde yoktur ve pakete dahil değildir.</p>
          <div className="mt-8">
            <Comparison groups={COMPARISON} caption="Üç paketin bütün farkları" />
          </div>
        </div>
      </section>

      <section id="donemler" aria-labelledby="donemler-baslik" className="border-b border-line-subtle bg-canvas">
        <div className={cn(SITE_WRAP, "py-14 lg:py-20")}>
          <h2 id="donemler-baslik" className="flex flex-wrap items-center gap-3 text-headline font-semibold text-fg">
            Ödeme dönemleri
            <Badge tone="outline" size="md">
              Öneri
            </Badge>
          </h2>
          <p className="mt-4 max-w-2xl text-lead text-fg-secondary">Henüz karar verilmedi. Otomatik yenileme olan dönemde bu her yerde açıkça yazar ve tek adımla kapatılır.</p>

          <table className="mt-8 hidden w-full border-separate border-spacing-0 text-left md:table" data-periods-table="">
            <caption className="sr-only">Önerilen ödeme dönemleri</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[18%] border-b border-line pb-3 pr-6 text-meta font-medium text-fg-secondary">
                  Dönem
                </th>
                <th scope="col" className="border-b border-line pb-3 pr-6 text-meta font-medium text-fg-secondary">
                  Nasıl işler
                </th>
                <th scope="col" className="w-[24%] border-b border-line pb-3 pr-6 text-meta font-medium text-fg-secondary">
                  Hangi pakette
                </th>
                <th scope="col" className="w-[14%] border-b border-line pb-3 text-meta font-medium text-fg-secondary">
                  Yenileme
                </th>
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="border-b border-line-subtle py-4 pr-6 align-top text-body font-semibold text-fg">
                    {p.name}
                  </th>
                  <td className="border-b border-line-subtle py-4 pr-6 align-top text-body text-fg-secondary">{p.text}</td>
                  <td className="border-b border-line-subtle py-4 pr-6 align-top text-body text-fg">{p.families}</td>
                  <td className="border-b border-line-subtle py-4 align-top text-body text-fg">{p.renews}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="mt-8 divide-y divide-line-subtle border-y border-line-subtle md:hidden" data-periods-list="">
            {PERIODS.map((p) => (
              <li key={p.id} className="py-5">
                <h3 className="text-body font-semibold text-fg">{p.name}</h3>
                <p className="mt-1 text-body text-fg-secondary">{p.text}</p>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-meta font-medium text-fg-secondary">Hangi pakette</dt>
                    <dd className="mt-0.5 text-body text-fg">{p.families}</dd>
                  </div>
                  <div>
                    <dt className="text-meta font-medium text-fg-secondary">Yenileme</dt>
                    <dd className="mt-0.5 text-body text-fg">{p.renews}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="sss" aria-labelledby="sss-baslik" className="bg-surface">
        <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-10 py-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16 lg:py-20")}>
          <div>
            <h2 id="sss-baslik" className="text-headline font-semibold text-fg">
              Ödeme ve üyelik
            </h2>
            <p className="mt-4 max-w-sm text-body text-fg-secondary">İptal, iade, deneme süresi ve verilerin.</p>
          </div>
          <FaqList groups={[FAQ_BY_ID.odeme]} titles={false} />
        </div>
      </section>
    </PublicShell>
  );
}
