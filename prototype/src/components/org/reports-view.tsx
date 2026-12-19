"use client";

import { useMemo, useState } from "react";
import { EyeOff, ShieldCheck } from "lucide-react";
import { useStore, type State } from "@/state/store";
import { hashSeed, rng } from "@/data/roster";
import { PageHeader } from "@/components/shell/page-header";
import { Banner } from "@/components/ui/banner";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { OpenDecision } from "@/components/domain/open-decision";
import { formatPercent, formatSignedNet } from "@/lib/format";

type GroupBy = "grade" | "field" | "both";
type Period = "week" | "month";

const FIELD_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit ağırlık", SÖZ: "Sözel", DİL: "Dil" };
const GRADE_LABEL: Record<string, string> = { "11": "11. sınıf", "12": "12. sınıf", Mezun: "Mezun" };
const GRADE_ORDER = ["11", "12", "Mezun"];
const FIELD_ORDER = ["SAY", "EA", "SÖZ", "DİL"];

interface Metric {
  grade: string;
  field: string;
  completion: number;
  active: boolean;
  examTaken: boolean;
  tytChange: number;
}

/**
 * Her öğrenci için kimliğinden türetilen sentetik ölçümler. Rapor yalnızca bunların grup ortalamasını
 * gösterir; satır düzeyinde hiçbir öğrenci, ad veya kimlik bu ekrana çıkmaz.
 */
function metrics(state: State, period: Period): Metric[] {
  return state.orgStudents
    .filter((s) => s.status === "active")
    .map((s) => {
      const r = rng(hashSeed(`${s.id}-rapor-${period}`));
      return {
        grade: s.grade,
        field: s.field,
        completion: Math.min(1, 0.4 + r() * 0.55),
        active: r() < (period === "week" ? 0.86 : 0.93),
        examTaken: r() < (period === "week" ? 0.48 : 0.82),
        tytChange: Math.round(((r() - 0.3) * (period === "week" ? 6 : 12)) * 4) / 4,
      };
    });
}

interface Row {
  key: string;
  label: string;
  n: number;
  completion: number;
  active: number;
  exam: number;
  tyt: number;
}

function aggregate(list: Metric[], key: (m: Metric) => string, label: (k: string) => string, order: string[]): Row[] {
  const groups = new Map<string, Metric[]>();
  list.forEach((m) => groups.set(key(m), [...(groups.get(key(m)) ?? []), m]));
  return [...groups.entries()]
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
    .map(([k, xs]) => ({
      key: k,
      label: label(k),
      n: xs.length,
      completion: xs.reduce((s, x) => s + x.completion, 0) / xs.length,
      active: xs.filter((x) => x.active).length / xs.length,
      exam: xs.filter((x) => x.examTaken).length / xs.length,
      tyt: xs.reduce((s, x) => s + x.tytChange, 0) / xs.length,
    }));
}

/** Kurum raporları: toplu ve isimsiz. En küçük grup eşiğinin altındaki gruplar gizlenir. */
export function ReportsView() {
  const { state } = useStore();
  const [groupBy, setGroupBy] = useState<GroupBy>("grade");
  const [period, setPeriod] = useState<Period>("week");
  const min = state.orgSettings.reportMinGroup;
  const list = useMemo(() => metrics(state, period), [state, period]);
  const total = aggregate(list, () => "all", () => "Kurum geneli", ["all"])[0];

  const rows = useMemo(() => {
    if (groupBy === "grade") return aggregate(list, (m) => m.grade, (k) => GRADE_LABEL[k] ?? k, GRADE_ORDER);
    if (groupBy === "field") return aggregate(list, (m) => m.field, (k) => FIELD_LABEL[k] ?? k, FIELD_ORDER);
    const order = GRADE_ORDER.flatMap((g) => FIELD_ORDER.map((f) => `${g}|${f}`));
    return aggregate(list, (m) => `${m.grade}|${m.field}`, (k) => `${GRADE_LABEL[k.split("|")[0]!]} · ${FIELD_LABEL[k.split("|")[1]!]}`, order);
  }, [list, groupBy]);
  const hidden = rows.filter((r) => r.n < min);
  const periodText = period === "week" ? "bu hafta" : "son 4 hafta";

  return (
    <div>
      <PageHeader title="Raporlar" description="Toplu ve isimsiz istatistikler. Bu ekranda tek bir öğrencinin verisi görünmez." />

      <Banner tone="prototype" className="mb-5" title="Sentetik rapor">
        Sayılar örnek veriden üretilir ve gerçek bir kurumu yansıtmaz. Gerçek üründe rapor yalnızca toplu sorgularla hesaplanır.
      </Banner>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          label="Dönem"
          value={period}
          onValueChange={setPeriod}
          options={[
            { value: "week", label: "Bu hafta" },
            { value: "month", label: "Son 4 hafta" },
          ]}
        />
        <Segmented
          label="Gruplama"
          value={groupBy}
          onValueChange={setGroupBy}
          options={[
            { value: "grade", label: "Sınıf" },
            { value: "field", label: "Alan" },
            { value: "both", label: "Sınıf × alan" },
          ]}
        />
      </div>

      {total ? (
        <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line-subtle bg-line-subtle lg:grid-cols-4">
          <Kpi label="Etkin öğrenci" value={String(total.n)} />
          <Kpi label={`Ort. görev tamamlama (${periodText})`} value={formatPercent(total.completion)} />
          <Kpi label={`En az bir görev işaretleyen (${periodText})`} value={formatPercent(total.active)} />
          <Kpi label={`Deneme giren (${periodText})`} value={formatPercent(total.exam)} />
        </dl>
      ) : null}

      <Card>
        <CardHeader
          title={groupBy === "grade" ? "Sınıfa göre" : groupBy === "field" ? "Alana göre" : "Sınıf ve alana göre"}
          description={`${periodText[0]!.toUpperCase()}${periodText.slice(1)} · ${min} öğrenciden küçük gruplar gizlenir`}
        />
        <div className="max-md:hidden">
          <Table label="Grup raporu" caption={`Gruplara göre ortalama görev tamamlama, en az bir görev işaretleyenlerin oranı, deneme giren oranı ve ortalama TYT net değişimi. ${min} öğrenciden küçük gruplar gizlidir.`}>
            <thead>
              <tr>
                <Th>Grup</Th>
                <Th align="right">Öğrenci</Th>
                <Th>Ort. tamamlama</Th>
                <Th align="right">Görev işaretleyen</Th>
                <Th align="right">Deneme giren</Th>
                <Th align="right">Ort. TYT net değişimi</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) =>
                r.n < min ? (
                  <Tr key={r.key}>
                    <Td className="font-medium text-fg">{r.label}</Td>
                    <Td align="right" className="text-fg-muted">
                      &lt; {min}
                    </Td>
                    <Td colSpan={4} className="text-meta text-fg-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <EyeOff className="size-3.5" aria-hidden /> Gizlendi: grup çok küçük, öğrenciler tanınabilir
                      </span>
                    </Td>
                  </Tr>
                ) : (
                  <Tr key={r.key}>
                    <Td className="font-medium text-fg">{r.label}</Td>
                    <Td align="right" className="num">
                      {r.n}
                    </Td>
                    <Td className="min-w-48">
                      <div className="flex items-center gap-2">
                        <ProgressBar tone="data" value={r.completion * 100} label={`${r.label} ortalama tamamlama`} className="flex-1" />
                        <span className="num w-10 text-right text-meta">{formatPercent(r.completion)}</span>
                      </div>
                    </Td>
                    <Td align="right" className="num">
                      {formatPercent(r.active)}
                    </Td>
                    <Td align="right" className="num">
                      {formatPercent(r.exam)}
                    </Td>
                    <Td align="right" className="num">
                      {formatSignedNet(r.tyt)}
                    </Td>
                  </Tr>
                ),
              )}
            </tbody>
          </Table>
        </div>
        <ul className="divide-y divide-line-subtle border-t border-line-subtle md:hidden">
          {rows.map((r) => (
            <li key={r.key} className="px-4 py-3">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-fg">{r.label}</span>
                <span className="num text-meta text-fg-muted">{r.n < min ? `< ${min} öğrenci` : `${r.n} öğrenci`}</span>
              </p>
              {r.n < min ? (
                <p className="mt-1 flex items-center gap-1.5 text-meta text-fg-muted">
                  <EyeOff className="size-3.5" aria-hidden /> Gizlendi: grup çok küçük
                </p>
              ) : (
                <>
                  <ProgressBar tone="data" className="mt-2" value={r.completion * 100} label={`${r.label} ortalama tamamlama`} valueText={formatPercent(r.completion)} showLabel />
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-meta">
                    <div>
                      <dt className="text-fg-muted">İşaretleyen</dt>
                      <dd className="num font-medium text-fg">{formatPercent(r.active)}</dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">Deneme giren</dt>
                      <dd className="num font-medium text-fg">{formatPercent(r.exam)}</dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">TYT değişimi</dt>
                      <dd className="num font-medium text-fg">{formatSignedNet(r.tyt)}</dd>
                    </div>
                  </dl>
                </>
              )}
            </li>
          ))}
        </ul>
        <CardBody className="border-t border-line-subtle pt-3 text-meta text-fg-muted sm:pt-4">
          {hidden.length ? `${hidden.length} grup gizlendi. ` : "Gizlenen grup yok. "}
          TYT net değişimi, dönemde en az iki deneme giren öğrencilerin ortalamasıdır; sıralama veya yerleşme tahmini değildir.
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Bu raporlar nasıl korunur" icon={<ShieldCheck />} level={2} />
        <CardBody>
          <ul className="list-disc space-y-1.5 pl-5 text-meta text-fg-secondary">
            <li>Ad, kimlik, mesaj, koç notu, gün sonu notu ve yapay zekâ konuşması rapora girmez.</li>
            <li>
              {min} öğrenciden küçük gruplar gösterilmez; gizlenen grupların toplamı başka bir satırdan çıkarılamasın diye kurum geneli yalnızca toplam olarak verilir.{" "}
              <OpenDecision code="Rapor eşiği" note="En küçük grup boyutu (öneri 5) ve küçük grupların birleştirilip birleştirilmeyeceği açık karar." />
            </li>
            <li>
              Raporları sahip ve yöneticiler görür; personelin görüp görmeyeceği açık karar. <OpenDecision code="S-Q14" note="Kurum personeli (staff) rolünün org.reports.view yetkisi açık karar (SECURITY §4.2)." />
            </li>
            <li>Koç bazında karşılaştırma bu ekranda yok: koç performans değerlendirmesi bir ürün kararı gerektirir.</li>
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-meta text-fg-muted">{label}</dt>
      <dd className="num mt-1 text-xl font-semibold text-fg">{value}</dd>
    </div>
  );
}
