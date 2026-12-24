import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";
import { SharingDemo } from "./sharing-demo";

/**
 * 5. Güven ve gizlilik. Velinin ve öğrencinin "verim kimde, kim neyi görür?" sorusunun cevabı.
 * Kurallar kart dizisi değil, okunacak bir liste: her satırda kural ve kısa açıklaması. Yanında öğrencinin gerçek
 * paylaşım anahtarlarının denenebilir örneği durur.
 *
 * Metinler panellerdeki ifadelerden alınır (scopes.ts, privacy-view.tsx, invitation.tsx, org-overview.tsx,
 * data-rights.tsx). "Tamamen senin kontrolünde" gibi mutlak sözler, zorunlu iki aşamalı doğrulama ya da
 * değiştirilemez kayıt gibi prototipte doğrulanmamış iddialar yazılmaz.
 */
const TEXT_LINK = "font-medium text-link underline underline-offset-4 hover:decoration-2";

const RULES: readonly { title: string; text: ReactNode }[] = [
  {
    title: "Hesabın ve verin sende",
    text: "Koçluk ilişkisi bittiğinde planların, görevlerin ve denemelerin sende kalır.",
  },
  {
    title: "Paylaşımı sen seçersin",
    text: "Koçunun neyi göreceğini tek tek açar ya da kapatırsın. Kapatmak hemen geçerli olur; açmak yeni onay ister.",
  },
  {
    title: "Koçun ve kurumun sınırı",
    text: "Koçun yalnızca açtığın alanları görür. Kurum yöneticisi mesajlarını, gün sonu notlarını ve yapay zekâ konuşmalarını görmez.",
  },
  {
    title: "Veli onayı",
    text: "18 yaşından küçüksen koçluk velinin onayıyla başlar; onaya kadar koçun yalnızca adını görür. Velin mesajlarını ve gün sonu notlarını görmez.",
  },
  {
    title: "İndir ya da sil",
    text: (
      <>
        Verilerini indirebilir, silme talebi başlatabilirsin. Talep, bekleme süresi bitene kadar aynı yerden iptal edilir.{" "}
        <Link href="/ogrenci/gizlilik" className={TEXT_LINK}>
          Gizlilik ekranını incele
        </Link>
      </>
    ),
  },
];

export function Trust() {
  return (
    <section id="guven" aria-labelledby="guven-baslik" className="bg-canvas">
      <div className={cn(SITE_WRAP, "py-16 sm:py-24")}>
        <div className="max-w-3xl">
          <h2 id="guven-baslik" className="text-headline font-semibold text-fg">
            Kim neyi görür, baştan belli
          </h2>
          <p className="mt-4 text-lead text-fg-secondary">
            Hangi verinin kimle paylaşıldığı, verinin hemen yanında yazar. Ödeme yapan kişi ya da kurum, yalnızca bu yüzden veri görmez.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <dl className="divide-y divide-line-subtle border-y border-line-subtle">
            {RULES.map((r) => (
              <div key={r.title} className="grid gap-1 py-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8">
                <dt className="text-body font-semibold text-fg">{r.title}</dt>
                <dd className="text-body text-fg-secondary">{r.text}</dd>
              </div>
            ))}
          </dl>
          <div className="lg:pt-1">
            <SharingDemo />
          </div>
        </div>
        <p className="mt-10 max-w-3xl text-meta text-fg-muted">
          Yapay zekâ özellikleri üretimde kapalı. Hukuk, gizlilik ve güvenlik incelemesi tamamlanmadan hiçbir veri bir yapay zekâ servisine gönderilmez.
        </p>
      </div>
    </section>
  );
}
