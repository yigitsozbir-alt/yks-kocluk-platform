"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChartLine, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { useStore } from "@/state/store";
import { DEMO_STUDENT, type Actor } from "@/state/access";
import { sectionNet, visibleExams } from "@/state/selectors";
import { EXAM_SECTIONS, totalNet } from "@/data/exam-defs";
import type { ExamType } from "@/data/types";
import { formatDayMonth, formatDayMonthShort, formatNet, formatSignedNet } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClass } from "@/components/ui/button";
import { MultiTrendChart } from "@/components/charts/multi-trend";

const LAST = 5;

/** Değişim: artış yeşil + yukarı ok, düşüş nötr gri + aşağı ok (alarm rengi yok); işaret metinde de var. */
export function Delta({ value, suffix }: { value: number | null; suffix?: string }) {
  if (value === null) return <span className="text-fg-muted">—</span>;
  const r = Math.round(value * 100) / 100;
  const Icon = r > 0 ? TrendingUp : r < 0 ? TrendingDown : Minus;
  return (
    <span className={cn("num inline-flex items-center gap-1 font-medium", r > 0 ? "text-success" : "text-fg-secondary")}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {r === 0 ? "0" : formatSignedNet(r)}
      {suffix ? <span className="sr-only"> {suffix}</span> : null}
    </span>
  );
}

/**
 * Net gelişimi: seçilen sınav türünde son 5 deneme. Toplam net ve önceki denemeye göre fark, bölüm
 * netlerinin eğilimi (çok serili grafik: renk + işaretçi + çizgi deseni) ve aynı değerlerin tablosu.
 */
export function NetProgressCard({
  studentId = "elif",
  viewer = DEMO_STUDENT,
  allLink = "/ogrenci/denemeler",
  title = "Net gelişimi",
  headingLevel = 2,
  emptyDescription = "İlk tam denemen girildiğinde net gelişimi burada görünür.",
}: {
  studentId?: string;
  /** Bakan kişi: koç yalnızca görebildiği denemelerden oluşan grafiği görür. */
  viewer?: Actor;
  allLink?: string | null;
  title?: string;
  headingLevel?: 2 | 3;
  emptyDescription?: string;
}) {
  const { state } = useStore();
  const available = (["TYT", "AYT"] as ExamType[]).filter((t) => visibleExams(state, viewer, studentId, t).length);
  const [type, setType] = useState<ExamType>(available[0] ?? "TYT");
  const list = visibleExams(state, viewer, studentId, type).slice(-LAST);
  const sections = EXAM_SECTIONS[type];

  if (!list.length) {
    return (
      <Card>
        <CardHeader level={headingLevel} icon={<ChartLine />} title={title} />
        <EmptyState
          compact
          icon={<ChartLine />}
          title="Henüz tam deneme yok"
          description={emptyDescription}
          action={allLink ? <Link href={allLink} className={buttonClass("primary", "sm")}>Deneme ekle</Link> : undefined}
        />
      </Card>
    );
  }

  const last = list[list.length - 1]!;
  const prev = list.length > 1 ? list[list.length - 2]! : null;
  const first = list[0]!;
  const lastTotal = totalNet(last.sections);
  const totalDelta = prev ? lastTotal - totalNet(prev.sections) : null;
  const data = list.map((e) => ({ label: formatDayMonthShort(e.date), ...Object.fromEntries(sections.map((s) => [s.key, sectionNet(e, s.key)])) }));
  const rows = sections.map((s) => ({
    ...s,
    last: sectionNet(last, s.key),
    change: prev ? sectionNet(last, s.key) - sectionNet(prev, s.key) : null,
    span: list.length > 1 ? sectionNet(last, s.key) - sectionNet(first, s.key) : null,
  }));
  const best = [...rows].filter((r) => (r.span ?? 0) > 0).sort((a, b) => (b.span ?? 0) - (a.span ?? 0))[0];
  const yMax = Math.max(...sections.map((s) => s.questions));

  return (
    <Card>
      <CardHeader
        level={headingLevel}
        icon={<ChartLine />}
        title={title}
        description={`Son ${list.length} ${type} denemesi`}
        action={
          available.length > 1 ? (
            <Segmented size="sm" label="Sınav türü" value={type} onValueChange={setType} options={available.map((t) => ({ value: t, label: t }))} />
          ) : null
        }
      />
      <CardBody className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <p className="text-meta text-fg-muted">
              Son deneme · {last.name} · {formatDayMonth(last.date)}
            </p>
            <p className="mt-1 flex items-baseline gap-3">
              <span className="num text-3xl font-semibold tracking-tight text-fg">{formatNet(lastTotal)}</span>
              <span className="text-meta text-fg-secondary">{type} toplam net</span>
            </p>
          </div>
          {totalDelta !== null ? (
            <p className="text-meta text-fg-secondary">
              Önceki denemeye göre <Delta value={totalDelta} />
            </p>
          ) : null}
        </div>

        <MultiTrendChart
          data={data}
          series={sections.map((s) => ({ key: s.key, label: s.short === "Mat" ? (type === "TYT" ? "Temel Mat." : "Matematik") : s.label }))}
          height={200}
          yMax={yMax}
          label={`${type} bölüm netleri, son ${list.length} deneme. ${rows.map((r) => `${r.label}: ${list.map((e) => formatNet(sectionNet(e, r.key))).join(", ")}`).join(". ")}. Değerler aşağıdaki tabloda da var.`}
        />

        <div className="-mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[20rem] text-meta">
            <caption className="sr-only">
              {type} bölüm netleri: son deneme, önceki denemeye göre değişim ve son {list.length} denemedeki değişim
            </caption>
            <thead>
              <tr className="border-b border-line-subtle text-left text-xs text-fg-muted">
                <th scope="col" className="py-2 pl-4 pr-2 font-medium sm:pl-0">
                  Bölüm
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  Son net
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  Öncekine göre
                </th>
                <th scope="col" className="py-2 pl-2 pr-4 text-right font-medium sm:pr-0">
                  {list.length} denemede
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {rows.map((r) => (
                <tr key={r.key}>
                  <th scope="row" className="py-2 pl-4 pr-2 text-left font-normal text-fg-secondary sm:pl-0">
                    {r.label}
                  </th>
                  <td className="num px-2 py-2 text-right font-medium text-fg">{formatNet(r.last)}</td>
                  <td className="px-2 py-2 text-right">
                    <Delta value={r.change} />
                  </td>
                  <td className="py-2 pl-2 pr-4 text-right sm:pr-0">
                    <Delta value={r.span} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {best ? (
          <p className="rounded-lg bg-success-bg px-3 py-2 text-meta text-success">
            En çok gelişen bölüm: <span className="font-semibold">{best.label}</span> — son {list.length} denemede <span className="num font-semibold">{formatSignedNet(best.span!)}</span> net.
          </p>
        ) : null}

        {allLink ? (
          <Link href={allLink} className="inline-flex items-center gap-1 self-start text-meta font-medium text-link hover:underline">
            Tüm denemeler ve grafikler <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        ) : null}
      </CardBody>
    </Card>
  );
}
