"use client";

import { useMemo, useState } from "react";
import { EyeOff, ShieldCheck } from "lucide-react";
import { useStore } from "@/state/store";
import { orgMetrics, orgReport, type ReportGroup, type ReportPeriod } from "@/state/org-report";
import { PageHeader } from "@/components/shell/page-header";
import { Banner } from "@/components/ui/banner";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { OpenDecision } from "@/components/domain/open-decision";
import { formatPercent, formatSignedNet } from "@/lib/format";

type GroupBy = "grade" | "field" | "both";

const FIELD_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit ağırlık", SÖZ: "Sözel", DİL: "Dil" };
const GRADE_LABEL: Record<string, string> = { "9": "9. sınıf", "10": "10. sınıf", "11": "11. sınıf", "12": "12. sınıf", Mezun: "Mezun" };
const groupLabel = (g: Pick<ReportGroup, "grade" | "field">) => [g.grade && (GRADE_LABEL[g.grade] ?? g.grade), g.field && (FIELD_LABEL[g.field] ?? g.field)].filter(Boolean).join(" · ");
/** Küçük grup da onu ele verecek grup da aynı metni taşır; hangisinin küçük olduğu söylenmez. */
const HIDDEN_TEXT = "Gizlendi: bu grup ya da bağlantılı bir grup çok küçük";

/** Kurum raporları: toplu ve isimsiz. En küçük grup eşiğinin altındaki gruplar gizlenir. */
export function ReportsView() {
  const { state } = useStore();
  const [groupBy, setGroupBy] = useState<GroupBy>("grade");
  const [period, setPeriod] = useState<ReportPeriod>("week");
  const min = state.orgSettings.reportMinGroup;
  const report = useMemo(() => orgReport(orgMetrics(state.orgStudents, period), min), [state.orgStudents, period, min]);
  const total = report.total.stats;
  const rows = groupBy === "grade" ? report.byGrade : groupBy === "field" ? report.byField : report.byBoth;
  const hidden = rows.filter((g) => !g.stats);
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
      ) : (
        <Banner tone="info" className="mb-6" title="Ortalamalar için yeterli öğrenci yok">
          Kurumda en az {min} etkin öğrenci olunca rapor görünür. Daha az öğrencide ortalamalar kişileri ele verir.
        </Banner>
      )}

      <Card>
        <CardHeader
          title={groupBy === "grade" ? "Sınıfa göre" : groupBy === "field" ? "Alana göre" : "Sınıf ve alana göre"}
          description={`${periodText[0]!.toUpperCase()}${periodText.slice(1)} · ${min} öğrenciden küçük gruplar ve onları ele verecek gruplar gizlenir`}
        />
        <div className="max-md:hidden">
          <Table label="Grup raporu" caption={`Gruplara göre ortalama görev tamamlama, en az bir görev işaretleyenlerin oranı, deneme giren oranı ve ortalama TYT net değişimi. ${min} öğrenciden küçük gruplar ve onları ele verecek gruplar gizlidir.`}>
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
              {rows.map(({ stats: r, ...g }) =>
                !r ? (
                  <Tr key={g.key}>
                    <Td className="font-medium text-fg">{groupLabel(g)}</Td>
                    <Td align="right" className="text-fg-muted">
                      —
                    </Td>
                    <Td colSpan={4} className="text-meta text-fg-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <EyeOff className="size-3.5" aria-hidden /> {HIDDEN_TEXT}
                      </span>
                    </Td>
                  </Tr>
                ) : (
                  <Tr key={g.key}>
                    <Td className="font-medium text-fg">{groupLabel(g)}</Td>
                    <Td align="right" className="num">
                      {r.n}
                    </Td>
                    <Td className="min-w-48">
                      <div className="flex items-center gap-2">
                        <ProgressBar tone="data" value={r.completion * 100} label={`${groupLabel(g)} ortalama tamamlama`} className="flex-1" />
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
          {rows.map(({ stats: r, ...g }) => (
            <li key={g.key} className="px-4 py-3">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-fg">{groupLabel(g)}</span>
                {r ? <span className="num text-meta text-fg-muted">{r.n} öğrenci</span> : null}
              </p>
              {!r ? (
                <p className="mt-1 flex items-start gap-1.5 text-meta text-fg-muted">
                  <EyeOff className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {HIDDEN_TEXT}
                </p>
              ) : (
                <>
                  <ProgressBar tone="data" className="mt-2" value={r.completion * 100} label={`${groupLabel(g)} ortalama tamamlama`} valueText={formatPercent(r.completion)} showLabel />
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
              {min} öğrenciden küçük gruplar gösterilmez. Gizli bir grubun sayıları görünen satırlardan hesaplanabilecekse o satırlardan biri de gizlenir.{" "}
              <OpenDecision code="Rapor eşiği" note="En küçük grup boyutu (öneri 5) ve kesin gizleme yöntemi, kurum aşamasından önce karara bağlanacak." />
            </li>
            <li>
              Raporları sahip ve yöneticiler görür. <OpenDecision code="S-Q14" note="Kurum personeli (staff) rolünün org.reports.view yetkisi açık karar (SECURITY §4.2)." />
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
