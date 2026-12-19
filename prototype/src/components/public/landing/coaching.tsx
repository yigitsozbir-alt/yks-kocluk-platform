import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";
import { Photo } from "./photo";

/**
 * 5. Koçluk süreci (#kocluk): koçla çalışmayı seçecek kişinin sorusu "kim ne yapar, ne zaman?". İçerik bir tablodur
 * (aşama × kişi); telefonda aynı veri aşama aşama liste olur (geniş tablo küçültülmez).
 * Girişte koçla nasıl bağlanılacağı yazar (ürün sahibi kararı, 12 Aralık 2026: koçu olmayan öğrenciye, öğrenci arayan
 * koçlardan biri atanır). Sonunda bu sürümde OLMAYANLAR yazar: görüşme planlama, ödeme. Görüşme vaat edilmez.
 * Eski "Nasıl çalışır" döngüsünün (cycle.tsx) yerini alır; ürün ekranları artık tanıtım bölümündedir.
 */
const WEEK: readonly { when: string; coach: string; you: string }[] = [
  {
    when: "Hafta başı",
    coach: "Haftanın görevlerini günlere dağıtır ve planı sana atar.",
    you: "Planını görürsün. Sana uymayan bir görev için koçuna yazarsın.",
  },
  {
    when: "Hafta boyunca",
    coach: "Görevlerinin ilerlemesini görür; gerektiğinde not yazar.",
    you: "Görevleri işaretler, doğru, yanlış ve boş sayını yazarsın. Günün sonunda enerjini ve notunu eklersin; koçun bunları ancak sen izin verirsen görür.",
  },
  {
    when: "Deneme günü",
    coach: "Paylaştığın denemelerin netlerini ve net eğilimini görür.",
    you: "Denemeyi ders ders girersin; boş ve net kendiliğinden hesaplanır.",
  },
  {
    when: "Hafta sonu",
    coach: "Sonuçlara bakar ve yeni haftanın planını hazırlar.",
    you: "Takıldığın yeri ve haftanın nasıl geçtiğini mesajla koçuna yazarsın.",
  },
];

const NOT_INCLUDED: readonly { term: string; text: string }[] = [
  { term: "Görüşme planlama", text: "Platform koçla görüşme ayarlamaz ve görüşme sayısı vaat etmez." },
  { term: "Ödeme", text: "Bu önizlemede ödeme alınmaz. Koçluk ücretinin kime ve nasıl ödeneceği henüz belirlenmedi." },
];

export function Coaching() {
  return (
    <section id="kocluk" aria-labelledby="kocluk-baslik" className="bg-canvas">
      <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16")}>
        <div>
          <h2 id="kocluk-baslik" className="text-headline font-semibold text-fg">
            Koçla çalışmak nasıl işler?
          </h2>
          <p className="mt-4 max-w-xl text-lead text-fg-secondary">Koçluk haftalık bir döngüdür: koçun planlar ve sonuçlara bakar, sen planı uygular ve sonucunu yazarsın.</p>
          <p className="mt-4 max-w-xl text-body text-fg-secondary" data-coaching-match="">
            Koçun yoksa kurulumda “Bana koç atansın” dersin; öğrenci arayan koçlardan biri sana atanır. Koçunun davetiyle ya da kurumunun atamasıyla da bağlanabilirsin. Koçunu beğenmezsen Koçlarım’dan nedenini belirterek değiştirebilirsin.
          </p>
          {/* 3:2 fotoğraf 4:5 kutuyu kaplar (object-cover): gereken genişlik sütun genişliğinin 1,875 katı. */}
          <Photo id="koc" sizes="(min-width: 1200px) 42rem, calc(62.5vw - 5rem)" className="mt-10 hidden aspect-[4/5] w-full rounded-card lg:block" />
        </div>

        <div>
          {/* 768 px ve üstü: tablo */}
          <table className="hidden w-full border-separate border-spacing-0 text-left md:table" data-coaching-table="">
            <caption className="sr-only">Koçlukta bir hafta: kim ne yapar</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[22%] border-b border-line pb-3 pr-6 text-meta font-medium text-fg-secondary">
                  Ne zaman
                </th>
                <th scope="col" className="w-[39%] border-b border-line pb-3 pr-6 text-meta font-medium text-fg-secondary">
                  Koçun
                </th>
                <th scope="col" className="border-b border-line pb-3 text-meta font-medium text-fg-secondary">
                  Sen
                </th>
              </tr>
            </thead>
            <tbody>
              {WEEK.map((w) => (
                <tr key={w.when}>
                  <th scope="row" className="border-b border-line-subtle py-5 pr-6 align-top text-body font-semibold text-fg">
                    {w.when}
                  </th>
                  <td className="border-b border-line-subtle py-5 pr-6 align-top text-body text-fg-secondary">{w.coach}</td>
                  <td className="border-b border-line-subtle py-5 align-top text-body text-fg">{w.you}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Telefonda: aşama aşama */}
          <ol className="divide-y divide-line-subtle border-y border-line-subtle md:hidden" data-coaching-list="">
            {WEEK.map((w) => (
              <li key={w.when} className="py-5">
                <h3 className="text-body font-semibold text-fg">{w.when}</h3>
                <dl className="mt-3 grid gap-3">
                  <div>
                    <dt className="text-meta font-medium text-fg-secondary">Koçun</dt>
                    <dd className="mt-0.5 text-body text-fg-secondary">{w.coach}</dd>
                  </div>
                  <div>
                    <dt className="text-meta font-medium text-fg-secondary">Sen</dt>
                    <dd className="mt-0.5 text-body text-fg">{w.you}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>

          <div className="mt-10 rounded-card border border-line bg-surface p-6 sm:p-7" data-coaching-scope="">
            <h3 className="text-body font-semibold text-fg">Bu sürümde olmayanlar</h3>
            <dl className="mt-4 grid gap-4">
              {NOT_INCLUDED.map((n) => (
                <div key={n.term} className="grid gap-0.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
                  <dt className="text-body font-medium text-fg">{n.term}</dt>
                  <dd className="text-body text-fg-secondary">{n.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
