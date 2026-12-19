import { ChevronDown } from "lucide-react";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { FAQ_GROUPS, type FaqGroup } from "@/components/public/faq-data";
import { cn } from "@/lib/cn";

/**
 * Sık sorulan sorular: tarayıcının yerleşik aç/kapa öğesi (<details>), JavaScript yok. Sorular faq-data.tsx'te;
 * ana sayfa iki grubu da gösterir (kullanım ve gizlilik; ödeme ve üyelik), paket sayfası yalnızca ödemeyi.
 */
export function FaqList({ groups, titles = true }: { groups: readonly FaqGroup[]; titles?: boolean }) {
  return (
    <div className="grid gap-12">
      {groups.map((g) => (
        <div key={g.id} data-faq-group={g.id}>
          {titles ? <h3 className="text-xl font-semibold tracking-tight text-fg">{g.title}</h3> : null}
          <div className={cn("divide-y divide-line-subtle border-y border-line-subtle", titles && "mt-4")}>
            {g.items.map((f) => (
              <details key={f.id} id={`sss-${f.id}`} className="group" data-faq="">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium text-fg [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown aria-hidden className="size-5 shrink-0 text-fg-muted transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="max-w-2xl pb-6 text-body leading-relaxed text-fg-secondary">{f.a}</div>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Faq() {
  return (
    <section id="sss" aria-labelledby="sss-baslik" className="border-y border-line-subtle bg-surface">
      <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16")}>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="sss-baslik" className="text-headline font-semibold text-fg">
            Sık sorulan sorular
          </h2>
          <p className="mt-4 max-w-sm text-body text-fg-secondary">Karara bağlanmamış konular “henüz belirlenmedi” ya da “öneriliyor” diye yazılıdır.</p>
        </div>
        <FaqList groups={FAQ_GROUPS} />
      </div>
    </section>
  );
}
