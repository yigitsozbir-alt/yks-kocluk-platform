"use client";

/**
 * Palet örnek sayfası (/tasarim/renkler/ornek). Karşılaştırma ekranındaki çerçevelerde ?palet=&tema=
 * ile açılır; aynı bileşenler her palette nasıl görünüyor, kontrast oranları canlı olarak hesaplanır.
 */
import { useEffect, useState } from "react";
import { CircleCheck, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { SubjectChip } from "@/components/domain/subject";
import { ColumnBars } from "@/components/charts/column-bars";
import { MultiTrendChart } from "@/components/charts/multi-trend";
import { SUBJECT_ORDER } from "@/data/subjects";
import { ELIF_EXAMS } from "@/data/elif";
import { calcNet } from "@/data/exam-defs";
import { formatDayMonthShort } from "@/lib/format";

const PAIRS: [string, string, string, number][] = [
  ["Birincil metin / zemin", "--text-primary", "--bg-canvas", 4.5],
  ["İkincil metin / yüzey", "--text-secondary", "--bg-surface", 4.5],
  ["Soluk metin / hafif zemin", "--text-muted", "--bg-subtle", 4.5],
  ["Bağlantı / yüzey", "--text-link", "--bg-surface", 4.5],
  ["Düğme metni / birincil", "--action-primary-fg", "--action-primary", 4.5],
  ["Birincil / yüzey (simge, kenar)", "--action-primary", "--bg-surface", 3],
  ["Odak halkası / yüzey", "--focus-ring", "--bg-surface", 3],
  ["Form kenarı / yüzey", "--border-strong", "--bg-surface", 3],
  ["Grafik 1 / yüzey", "--chart-series-1", "--bg-surface", 3],
  ["Grafik 4 / yüzey", "--chart-series-4", "--bg-surface", 3],
  ["Başarı metni / başarı zemini", "--feedback-success", "--feedback-success-bg", 4.5],
  ["Uyarı metni / uyarı zemini", "--feedback-warning", "--feedback-warning-bg", 4.5],
];

/** Rengi tarayıcıya çözdürür (derleme #ffffff'i #fff'e kısaltabilir; adlandırılmış renk de olabilir). */
function resolve(probe: HTMLElement, token: string): [number, number, number] | null {
  probe.style.color = `var(${token})`;
  const m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g);
  return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : null;
}
function lum(c: [number, number, number]) {
  const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: [number, number, number], b: [number, number, number]) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const css = (c: [number, number, number] | null) => (c ? `rgb(${c.join(" ")})` : "transparent");

function useLiveContrast() {
  const [rows, setRows] = useState<{ label: string; fg: string; bg: string; r: number; need: number }[]>([]);
  useEffect(() => {
    const probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.display = "none";
    document.body.appendChild(probe);
    const read = () => {
      setRows(
        PAIRS.map(([label, fg, bg, need]) => {
          const f = resolve(probe, fg);
          const b = resolve(probe, bg);
          return { label, fg: css(f), bg: css(b), r: f && b ? ratio(f, b) : NaN, need };
        }),
      );
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-palette"] });
    return () => {
      mo.disconnect();
      probe.remove();
    };
  }, []);
  return rows;
}

const TYT = ELIF_EXAMS.filter((e) => e.type === "TYT").slice(-5);
const CHART = TYT.map((e) => ({
  label: formatDayMonthShort(e.date),
  tur: calcNet(e.sections.tur!),
  mat: calcNet(e.sections.mat!),
  sos: calcNet(e.sections.sos!),
  fen: calcNet(e.sections.fen!),
}));

export function PaletteSpecimen() {
  const rows = useLiveContrast();
  return (
    <main id="icerik" className="min-h-dvh bg-canvas p-5 text-fg sm:p-6">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Palet örneği</h1>
            <p className="text-meta text-fg-muted">Aynı bileşenler, seçili palet ve temada. Ders ve durum renkleri her palette aynıdır.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Görev ekle</Button>
            <Button size="sm" variant="secondary">
              Vazgeç
            </Button>
            <Button size="sm" variant="outline">
              Filtrele
            </Button>
            <Button size="sm" variant="ghost">
              Ayrıntı
            </Button>
            <Button size="sm" variant="danger">
              Sil
            </Button>
            <span className="rounded-md text-sm font-medium text-link underline underline-offset-2">Bağlantı</span>
            <span className="inline-flex h-8 items-center rounded-md border border-line bg-surface px-3 text-sm outline-2 outline-offset-2 outline-[var(--focus-ring)] [outline-style:solid]">Odak</span>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title="TYT bölüm netleri (örnek, 4 seri)" description="Seriler renk + işaretçi biçimi + çizgi deseniyle ayrılır" />
            <CardBody>
              <MultiTrendChart
                data={CHART}
                height={190}
                series={[
                  { key: "tur", label: "Türkçe" },
                  { key: "mat", label: "Temel Matematik" },
                  { key: "sos", label: "Sosyal" },
                  { key: "fen", label: "Fen" },
                ]}
                label="Örnek TYT bölüm netleri, son beş deneme"
              />
            </CardBody>
          </Card>
          <div className="flex flex-col gap-5">
            <Card>
              <CardHeader title="Durum ve bağlam" />
              <CardBody className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="success" icon={<CircleCheck />}>
                    Tamamlandı
                  </Badge>
                  <Badge tone="warning">Dikkat</Badge>
                  <Badge tone="danger">Hata</Badge>
                  <Badge tone="info">Bilgi</Badge>
                  <Badge tone="primary">Marka vurgusu</Badge>
                  <Badge tone="neutral" icon={<Lock />}>
                    Koçun atadı
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="student">Öğrenci</Badge>
                  <Badge tone="coach">Koç</Badge>
                  <Badge tone="org">Kurum</Badge>
                  <Badge tone="guardian">Veli</Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUBJECT_ORDER.map((s) => (
                    <SubjectChip key={s} id={s} />
                  ))}
                </div>
                <ProgressBar value={68} label="Haftalık tamamlama" showLabel valueText="%68" />
                <ProgressBar value={32} label="Düşük tamamlama" showLabel valueText="%32" tone="warning" />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Haftalık tamamlama (tek seri)" />
              <CardBody>
                <ColumnBars
                  height={84}
                  max={100}
                  format="percent"
                  valueHeader="Tamamlama"
                  caption="Örnek haftalık tamamlama"
                  data={[58, 66, 71, 64, 75, 81].map((v, i, a) => ({ label: `H${i + 1}`, fullLabel: `${i + 1}. hafta`, value: v, current: i === a.length - 1 }))}
                />
              </CardBody>
            </Card>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <div className="flex flex-col gap-3">
            <Banner tone="success" title="Plan kaydedildi">
              Durum renkleri markadan bağımsızdır.
            </Banner>
            <Banner tone="warning" title="Veli onayı bekleniyor">
              Uyarı rengi ders renklerinden simge ve metinle ayrılır.
            </Banner>
            <Banner tone="info" title="Bilgi">
              Bilgi mavisi bazı paletlerde markaya yakın kalır.
            </Banner>
          </div>
          <Card>
            <CardHeader title="Canlı kontrast" description="Bu sayfanın şu anki token değerleriyle hesaplanır (WCAG 2.2)" />
            <div className="overflow-x-auto">
              <table className="w-full text-meta">
                <thead>
                  <tr className="border-b border-line-subtle text-left text-fg-muted">
                    <th className="px-4 py-2 font-medium">Çift</th>
                    <th className="px-2 py-2 text-right font-medium">Oran</th>
                    <th className="px-4 py-2 text-right font-medium">Gerekli</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-b border-line-subtle last:border-0">
                      <td className="px-4 py-1.5 text-fg-secondary">
                        <span className="mr-2 inline-flex align-middle" aria-hidden>
                          <span className="size-3 rounded-sm border border-line" style={{ background: r.fg }} />
                          <span className="-ml-1 size-3 rounded-sm border border-line" style={{ background: r.bg }} />
                        </span>
                        {r.label}
                      </td>
                      <td className="num px-2 py-1.5 text-right font-semibold">{Number.isNaN(r.r) ? "—" : r.r.toFixed(2).replace(".", ",")}</td>
                      <td className="num px-4 py-1.5 text-right">
                        {r.r >= r.need ? <span className="text-success">≥ {String(r.need).replace(".", ",")} ✓</span> : <span className="text-danger">≥ {String(r.need).replace(".", ",")} ✗</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
