import { RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { ELIF_EXAMS } from "@/data/elif";
import { totalNet } from "@/data/exam-defs";
import { cn } from "@/lib/cn";
import { formatDayMonthShort, formatNet } from "@/lib/format";
import { SampleTag } from "./device-frame";
import { LazyNetTrend } from "./lazy-net-trend";
import { Photo } from "./photo";

/**
 * 4. Nasıl çalışır: soyut bir süreç halkası yerine öğrencinin gerçek haftası. Hafta başından hafta sonuna dört
 * an; her anda o gün yapılan iş. Zaman çizgisi bir sıra olduğu için numaralıdır; sonundaki dönüş işareti
 * döngünün her hafta yeniden başladığını söyler.
 *
 * Prototipte olmayan iki adım (konu takibi, eksikleri belirleme) "Planlanıyor" etiketiyle durur ve ekran
 * gösterilmez (plan §8, karar 1a). Bölümün tek grafiği deneme anındadır: örnek öğrencinin gerçek TYT netleri.
 */
type Item = { title: string; text: string; planned?: boolean };

const PHASES: readonly { when: string; items: readonly Item[]; chart?: boolean }[] = [
  {
    when: "Hafta başı",
    items: [{ title: "Haftalık plan", text: "Koçun haftanın görevlerini günlere dağıtır. Koçun yoksa planı kendin kurarsın." }],
  },
  {
    when: "Hafta boyunca",
    items: [
      { title: "Görevleri işaretleme", text: "Bitirdiğin görevi işaretlersin; günün sonunda enerjini ve kısa notunu yazarsın." },
      { title: "Konu takibi", text: "Hangi konuyu bitirdiğini ders ders görmek. Bu prototipte henüz yok.", planned: true },
    ],
  },
  {
    when: "Deneme günü",
    items: [{ title: "Deneme analizi", text: "Netlerini girersin; toplam net eğilimi grafiğe işlenir." }],
    chart: true,
  },
  {
    when: "Hafta sonu",
    items: [
      { title: "Eksikleri belirleme", text: "Netlerdeki düşüşten eksik konuyu bulmak. Bu prototipte henüz yok.", planned: true },
      { title: "Yeni hafta planı", text: "Koçun sonuçlara bakar ve yeni haftanın planını hazırlar." },
    ],
  },
];

const TYT = ELIF_EXAMS.filter((e) => e.type === "TYT").map((e) => ({
  key: e.id,
  label: formatDayMonthShort(e.date),
  value: totalNet(e.sections),
  detail: e.name,
}));

const BUBBLE = "num relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-primary-subtle-line bg-primary-subtle text-sm font-semibold text-on-primary-subtle";

export function Cycle() {
  return (
    <section id="dongu" aria-labelledby="dongu-baslik" className="border-y border-line-subtle bg-subtle">
      <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-12 py-16 sm:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20")}>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="dongu-baslik" className="text-headline font-semibold text-fg">
            Nasıl çalışır?
          </h2>
          <p className="mt-4 max-w-xl text-lead text-fg-secondary">
            Hazırlık haftalık bir döngüdür. Plan uygulanır, denemeyle ölçülür; sonuç bir sonraki haftanın planına yansır.
          </p>
          <Photo id="masa" sizes="(min-width: 1024px) 30rem, calc(100vw - 2.5rem)" className="mt-10 aspect-[3/2] w-full rounded-card" />
        </div>

        <div>
          <ol>
            {PHASES.map((p, i) => (
              <li key={p.when} className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-5 pb-12">
                <span aria-hidden className="absolute bottom-0 left-5 top-10 w-0.5 -translate-x-1/2 bg-line" />
                <span className={BUBBLE}>{i + 1}</span>
                <div className="pt-1.5">
                  <h3 className="text-xl font-semibold tracking-tight text-fg">{p.when}</h3>
                  <ul className="mt-4 space-y-5">
                    {p.items.map((it) => (
                      <li key={it.title}>
                        <h4 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body font-semibold text-fg">
                          {it.title}
                          {it.planned ? (
                            <Badge tone="outline" size="sm">
                              Planlanıyor
                            </Badge>
                          ) : null}
                        </h4>
                        <p className={cn("mt-1 max-w-lg text-body", it.planned ? "text-fg-muted" : "text-fg-secondary")}>{it.text}</p>
                      </li>
                    ))}
                  </ul>
                  {p.chart ? <ExamChart /> : null}
                </div>
              </li>
            ))}
          </ol>
          <p className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-5 text-body font-medium text-fg">
            <span aria-hidden className="flex size-10 items-center justify-center rounded-full border-2 border-dashed border-line-strong text-fg-secondary">
              <RotateCcw className="size-4" />
            </span>
            Yeni haftada döngü baştan başlar.
          </p>
        </div>
      </div>
    </section>
  );
}

function ExamChart() {
  const first = TYT[0]!;
  const last = TYT[TYT.length - 1]!;
  return (
    <div className="relative mt-6 rounded-card border border-line-subtle bg-surface p-5 shadow-sm" data-cycle-chart="">
      <SampleTag className="-top-2.5 right-4" />
      <p className="text-meta font-medium text-fg-secondary">TYT toplam net</p>
      <p className="num mt-1 text-3xl font-semibold tracking-tight text-fg">{formatNet(last.value)}</p>
      <p className="text-meta text-fg-muted">
        {TYT.length} deneme, {first.label} – {last.label}
      </p>
      <div className="mt-3">
        <LazyNetTrend data={TYT} height={160} yMax={120} label={`Örnek TYT toplam net eğilimi: ${TYT.map((d) => `${d.label} ${formatNet(d.value)}`).join("; ")}`} />
      </div>
    </div>
  );
}
