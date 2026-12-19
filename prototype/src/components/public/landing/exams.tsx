import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";

/**
 * 7. Sınavlar: prototip yalnızca YKS'yi destekliyor. KPSS, DGS ve LGS "Planlanıyor" etiketiyle, tıklanmayan
 * tek bir sırada durur (plan §8 karar 2, §12). Telefonda YKS kartının altında kısa satırlar olur: üç dar sütun
 * 320 px ekranda etiketi taşırırdı.
 */
const PLANNED = ["KPSS", "DGS", "LGS"] as const;

export function Exams() {
  return (
    <section id="sinavlar" aria-labelledby="sinavlar-baslik" className="bg-canvas">
      <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-center lg:gap-16")}>
        <div>
          <h2 id="sinavlar-baslik" className="text-headline font-semibold text-fg">
            Şimdilik yalnızca YKS
          </h2>
          <p className="mt-4 text-lead text-fg-secondary">Bu prototip yalnızca YKS&apos;yi destekliyor; öteki sınavlar planlanıyor.</p>
        </div>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-4">
          <li className="rounded-card border border-primary-subtle-line bg-primary-subtle p-5">
            <p className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-on-primary-subtle">
              YKS
              <Check className="size-5" strokeWidth={2.5} aria-hidden />
            </p>
            <p className="mt-1 text-meta text-on-primary-subtle">TYT, AYT, YDT</p>
            <p className="sr-only">Bu prototipte var.</p>
          </li>
          {PLANNED.map((x) => (
            <li key={x} className="flex items-center justify-between gap-3 rounded-card border border-line-subtle px-5 py-3 sm:block sm:p-5">
              <p className="text-xl font-semibold tracking-tight text-fg-secondary sm:text-2xl">{x}</p>
              <Badge tone="outline" size="sm" className="sm:mt-2">
                Planlanıyor
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
