"use client";

import { useMemo, useState } from "react";
import { ChartLine, ChevronRight, Plus, Table2, Trash2, TrendingDown, TrendingUp, UserRound } from "lucide-react";
import { useStore } from "@/state/store";
import { canConvertExam, DEMO_STUDENT, type Actor } from "@/state/access";
import { branchSummary, sectionNet, visibleExams, type BranchSummary } from "@/state/selectors";
import { EXAM_SECTIONS, EXAM_TYPE_LABEL, calcNet, fullExamLabel, hasBranch, isBranch, maxNet, onlySubject, totalNet } from "@/data/exam-defs";
import type { ExamResult, ExamType } from "@/data/types";
import { formatDateShort, formatDayMonthShort, formatNet, formatSignedNet, formatDateLong } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Segmented } from "@/components/ui/segmented";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { NetTrendChart } from "@/components/charts/net-trend";
import { Sparkline } from "@/components/charts/sparkline";
import { BTN_PHONE, ExamForm, useConvertExam } from "@/components/domain/exam-form";

function Delta({ value, suffix }: { value: number | null; suffix?: string }) {
  if (value === null) return <span className="text-meta text-fg-muted">—</span>;
  const up = value >= 0;
  return (
    <Badge tone={up ? "success" : "warning"} icon={up ? <TrendingUp aria-hidden /> : <TrendingDown aria-hidden />}>
      <span className="num">{formatSignedNet(value)}</span>
      {suffix ? <span className="sr-only"> {suffix}</span> : null}
    </Badge>
  );
}

function ExamDetailSheet({ exam, onOpenChange, viewer = DEMO_STUDENT, canDelete = true, readOnlyNote }: { exam: ExamResult | null; onOpenChange: (v: boolean) => void; viewer?: Actor; canDelete?: boolean; readOnlyNote?: string }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const convert = useConvertExam(viewer.role === "coach" ? "coach" : "student");
  const [confirm, setConfirm] = useState(false);
  if (!exam) return null;
  const branch = isBranch(exam);
  const only = branch ? null : onlySubject(exam); // tam deneme ama yalnızca bu ders dolu
  const canConvert = (branch || !!only) && canConvertExam(state, viewer, exam);
  const sections = EXAM_SECTIONS[exam.type].filter((s) => !branch || exam.sections[s.key]);
  const [student, coach] = viewer.role === "coach" ? ["Öğrenci girdi", "Koç girdi"] : ["Sen girdin", "Koçun girdi"];
  return (
    <Sheet open={!!exam} onOpenChange={onOpenChange}>
      <SheetContent
        title={exam.name}
        description={`${branch ? `${exam.type} branş denemesi` : `${EXAM_TYPE_LABEL[exam.type]}${hasBranch(exam.type) ? " tam deneme" : ""}`} · ${formatDateLong(exam.date)}${exam.publisher ? ` · ${exam.publisher}` : ""}`}
        footer={
          canDelete || canConvert ? (
            <>
              {canDelete ? (
                <Button variant="ghost" className={cn("text-danger hover:text-danger sm:mr-auto", BTN_PHONE)} onClick={() => setConfirm(true)}>
                  <Trash2 aria-hidden /> Kaydı sil
                </Button>
              ) : null}
              {canConvert ? (
                <Button
                  variant="secondary"
                  className={BTN_PHONE}
                  onClick={(e) => {
                    convert(exam, e);
                    onOpenChange(false);
                  }}
                >
                  {branch ? "Tam denemeye çevir" : "Branş denemesine çevir"}
                </Button>
              ) : null}
            </>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-end justify-between rounded-lg bg-subtle px-4 py-3">
            <div>
              <p className="text-meta text-fg-muted">{branch ? "Net" : "Toplam net"}</p>
              <p className="num text-2xl font-semibold text-fg">{formatNet(totalNet(exam.sections))}</p>
            </div>
            <p className="num text-meta text-fg-muted">en çok {branch ? sections[0]?.questions : maxNet(exam.type)}</p>
          </div>
          <Table label={`${exam.name} ders sonuçları`}>
            <thead>
              <tr>
                <Th>Test</Th>
                <Th align="right">D</Th>
                <Th align="right">Y</Th>
                <Th align="right">B</Th>
                <Th align="right">Net</Th>
              </tr>
            </thead>
            <tbody>
              {sections.map((s) => {
                const r = exam.sections[s.key] ?? { d: 0, y: 0, b: s.questions };
                return (
                  <Tr key={s.key}>
                    <Td>
                      <span className="font-medium">{s.label}</span>
                      <span className="num block text-xs text-fg-muted">{s.questions} soru</span>
                    </Td>
                    <Td align="right" className="num">{r.d}</Td>
                    <Td align="right" className="num">{r.y}</Td>
                    <Td align="right" className="num text-fg-muted">{r.b}</Td>
                    <Td align="right" className="num font-semibold">{formatNet(calcNet(r))}</Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
          {branch || only ? <p className="text-sm text-fg-secondary">{only ? `Yalnızca ${only.label} dolu; tam deneme olduğu için genel netlere ve ortalamalara girer.` : "Branş denemesi olduğu için genel netlere ve ortalamalara girmez."}</p> : null}
          <p className="flex items-center gap-1.5 text-meta text-fg-muted">
            <UserRound className="size-3.5" aria-hidden />
            Kaynak: {exam.enteredBy === "coach" ? `${coach} (deneme girme izni olduğu dönemde)` : student}
          </p>
          {readOnlyNote ? <p className="text-meta text-fg-muted">{readOnlyNote}</p> : null}
        </div>
        <Dialog open={confirm} onOpenChange={setConfirm}>
          <DialogContent
            size="sm"
            title="Deneme kaydı silinsin mi?"
            description={`“${exam.name}” ${branch ? "branş denemelerinden" : "grafiklerden ve listeden"} kaldırılır. Prototipte bu işlem yalnızca bu sekmede geçerlidir.`}
            footer={
              <>
                <DialogClose asChild>
                  <Button variant="outline">Vazgeç</Button>
                </DialogClose>
                <Button
                  variant="danger"
                  onClick={() => {
                    const { id } = exam;
                    dispatch({ type: "exam/delete", id });
                    setConfirm(false);
                    onOpenChange(false);
                    toast({ title: "Deneme silindi", tone: "info", action: { label: "Geri al", onClick: () => dispatch({ type: "exam/restore", id }) } });
                  }}
                >
                  Sil
                </Button>
              </>
            }
          />
        </Dialog>
      </SheetContent>
    </Sheet>
  );
}

/** Dokunulabilir deneme satırı: telefondaki "Önceki denemeler" ve her genişlikte branş kayıtları. */
function ExamRow({ exam, onOpen }: { exam: ExamResult; onOpen: (e: ExamResult) => void }) {
  return (
    <button type="button" onClick={() => onOpen(exam)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-subtle">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-fg">{exam.name}</span>
        <span className="num block text-meta text-fg-muted">
          {formatDateShort(exam.date)}
          {exam.enteredBy === "coach" ? " · koç girdi" : ""}
        </span>
      </span>
      <span className="num text-sm font-semibold text-fg">{formatNet(totalNet(exam.sections))}</span>
      <ChevronRight className="size-4 text-fg-muted" aria-hidden />
    </button>
  );
}

/** Branş denemeleri, derse göre. Yukarıdaki genel netlerden ayrıdır; kayıt yoksa bölüm hiç görünmez. */
function BranchSection({ type, groups, onOpen }: { type: ExamType; groups: BranchSummary[]; onOpen: (e: ExamResult) => void }) {
  if (!groups.length) return null;
  return (
    <section aria-labelledby={`brans-${type}`} className="flex flex-col gap-3">
      <div>
        <h2 id={`brans-${type}`} className="text-body font-semibold text-fg">
          Branş denemeleri
        </h2>
        <p className="mt-0.5 text-meta text-fg-muted">Tek dersin denemeleri. Genel netlere ve ortalamalara girmez.</p>
      </div>
      {groups.map(({ section, exams, last, best, avg3 }) => (
        <Card key={section.key} className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line-subtle p-4">
            <h3 className="text-sm font-medium text-fg">{section.label}</h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
              {[
                { k: "Son net", v: formatNet(last), of: ` / ${section.questions}` },
                { k: "En yüksek", v: formatNet(best) },
                { k: "Son 3 ortalama", v: formatNet(avg3) },
                { k: "Deneme sayısı", v: String(exams.length) },
              ].map((x) => (
                <div key={x.k} className="flex flex-col gap-0.5">
                  <dt className="text-meta text-fg-muted">{x.k}</dt>
                  <dd className="num text-body font-semibold text-fg">
                    {x.v}
                    {x.of ? <span className="text-sm font-normal text-fg-muted">{x.of}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <ul aria-label={`${section.label} branş denemeleri`} className="divide-y divide-line-subtle">
            {[...exams].reverse().map((e) => (
              <li key={e.id}>
                <ExamRow exam={e} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </section>
  );
}

/** Bir sınav türünün denemeleri. Koç da aynı paneli görür; yalnızca görebildiği denemelerle (`viewer`). */
export function ExamTypePanel({ type, studentId, viewer = DEMO_STUDENT, onAdd, onOpen }: { type: ExamType; studentId: string; viewer?: Actor; onAdd?: () => void; onOpen: (e: ExamResult) => void }) {
  const { state } = useStore();
  const [mode, setMode] = useState<"chart" | "table">("chart");
  const list = visibleExams(state, viewer, studentId, type);
  const sections = EXAM_SECTIONS[type];
  const totals = list.map((e) => totalNet(e.sections));
  const last = list[list.length - 1];
  const lastTotal = totals[totals.length - 1] ?? null;
  const prevTotal = totals.length > 1 ? totals[totals.length - 2]! : null;
  const best = totals.length ? Math.max(...totals) : null;
  const recent = totals.slice(-3);
  const avg3 = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : null;

  const chartData = useMemo(() => list.map((e) => ({ key: e.id, label: formatDayMonthShort(e.date), value: totalNet(e.sections), detail: e.name })), [list]);

  const branches = <BranchSection type={type} groups={branchSummary(state, viewer, studentId, type)} onOpen={onOpen} />;

  if (!list.length) {
    return (
      <div className="flex flex-col gap-6">
        <Card>
          <EmptyState
            icon={<ChartLine />}
            title={viewer.role === "coach" ? `Henüz ${fullExamLabel(type)} denemesi yok` : `Henüz ${fullExamLabel(type)} denemen yok`}
            description={viewer.role === "coach" ? `Koçluk süresince girilen ${type} denemeleri burada görünür.` : type === "YDT" ? "Yabancı dil sınavına giriyorsan YDT denemelerini buraya ekleyebilirsin. Alanın Sayısal olduğu için bu bölüm isteğe bağlıdır." : "İlk tam denemeni eklediğinde net eğilimin ve ders bazında gelişimin burada görünür."}
            action={
              onAdd ? (
                <Button size="sm" onClick={onAdd}>
                  <Plus aria-hidden /> {type} denemesi ekle
                </Button>
              ) : undefined
            }
          />
        </Card>
        {branches}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Özet şeridi — kart kalabalığı yerine tek satır */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line-subtle bg-line-subtle sm:grid-cols-4">
        {[
          { k: "Son net", v: lastTotal, extra: <Delta value={prevTotal !== null && lastTotal !== null ? lastTotal - prevTotal : null} suffix="önceki denemeye göre" /> },
          { k: "En yüksek", v: best },
          { k: "Son 3 ortalama", v: avg3 },
          { k: "Deneme sayısı", v: list.length, int: true },
        ].map((x) => (
          <div key={x.k} className="flex flex-col gap-1 bg-surface px-4 py-3.5">
            <dt className="text-meta text-fg-muted">{x.k}</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <span className="num text-xl font-semibold text-fg">{x.v === null ? "—" : x.int ? x.v : formatNet(x.v)}</span>
              {x.extra}
            </dd>
          </div>
        ))}
      </dl>

      <Card>
        <CardHeader
          title="Toplam net eğilimi"
          description={`${list.length} deneme · en çok ${maxNet(type)} net`}
          action={
            <Segmented
              size="sm"
              label="Gösterim"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "chart", label: "Grafik", icon: <ChartLine aria-hidden />, iconOnly: true },
                { value: "table", label: "Tablo", icon: <Table2 aria-hidden />, iconOnly: true },
              ]}
            />
          }
        />
        <CardBody>
          {mode === "chart" ? (
            <NetTrendChart data={chartData} label={`${type} toplam net eğilimi: ${chartData.map((d) => `${d.label} ${formatNet(d.value)}`).join("; ")}`} />
          ) : (
            <Table label={`${type} toplam net tablosu`}>
              <thead>
                <tr>
                  <Th>Tarih</Th>
                  <Th>Deneme</Th>
                  <Th align="right">Toplam net</Th>
                </tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <Tr key={e.id}>
                    <Td className="num whitespace-nowrap">{formatDateShort(e.date)}</Td>
                    <Td>{e.name}</Td>
                    <Td align="right" className="num font-semibold">{formatNet(totalNet(e.sections))}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>

      <section aria-labelledby={`sec-${type}`} className="flex flex-col gap-3">
        <h2 id={`sec-${type}`} className="text-body font-semibold text-fg">
          Ders bazında gelişim
        </h2>
        <div className={cn("grid gap-3", sections.length > 1 ? "sm:grid-cols-2 xl:grid-cols-4" : "")}>
          {sections.map((s) => {
            const nets = list.map((e) => sectionNet(e, s.key));
            const lastNet = nets[nets.length - 1] ?? 0;
            const prev = nets.length > 1 ? nets[nets.length - 2]! : null;
            return (
              <div key={s.key} className="flex flex-col gap-3 rounded-card border border-line-subtle bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-fg">{s.label}</p>
                    <p className="num mt-1 text-xl font-semibold text-fg">
                      {formatNet(lastNet)}
                      <span className="text-sm font-normal text-fg-muted"> / {s.questions}</span>
                    </p>
                  </div>
                  <Delta value={prev === null ? null : lastNet - prev} suffix="önceki denemeye göre" />
                </div>
                <Sparkline values={nets} width={220} height={40} className="w-full" label={`${s.label} net eğilimi: ${nets.map(formatNet).join(", ")}`} />
                <div className="h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden>
                  <div className="h-full rounded-full bg-chart-1" style={{ width: `${Math.max(0, (lastNet / s.questions) * 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby={`list-${type}`} className="flex flex-col gap-3">
        <h2 id={`list-${type}`} className="text-body font-semibold text-fg">
          Önceki denemeler
        </h2>
        <Card className="overflow-hidden">
          {/* Masaüstü: tablo */}
          <div className="hidden md:block">
            <Table label={`Önceki ${type} denemeleri`}>
              <thead>
                <tr>
                  <Th>Tarih</Th>
                  <Th>Deneme</Th>
                  {sections.map((s) => (
                    <Th key={s.key} align="right">
                      {s.short}
                    </Th>
                  ))}
                  <Th align="right">Toplam</Th>
                  <Th>
                    <span className="sr-only">Ayrıntı</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {[...list].reverse().map((e) => (
                  <Tr key={e.id} interactive onClick={() => onOpen(e)}>
                    <Td className="num whitespace-nowrap text-fg-secondary">{formatDateShort(e.date)}</Td>
                    <Td>
                      <span className="font-medium">{e.name}</span>
                      {e.enteredBy === "coach" ? <span className="ml-2 text-xs text-fg-muted">koç girdi</span> : null}
                    </Td>
                    {sections.map((s) => (
                      <Td key={s.key} align="right" className="num text-fg-secondary">
                        {formatNet(sectionNet(e, s.key))}
                      </Td>
                    ))}
                    <Td align="right" className="num font-semibold">{formatNet(totalNet(e.sections))}</Td>
                    <Td className="w-10">
                      <button type="button" onClick={(ev) => { ev.stopPropagation(); onOpen(e); }} aria-label={`${e.name} ayrıntıları`} className="inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-fg">
                        <ChevronRight className="size-4" aria-hidden />
                      </button>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
          {/* Telefon: liste */}
          <ul className="divide-y divide-line-subtle md:hidden">
            {[...list].reverse().map((e) => (
              <li key={e.id}>
                <ExamRow exam={e} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </Card>
        {last ? <p className="text-xs text-fg-muted">{hasBranch(type) ? "Son tam deneme" : "Son deneme"}: {last.name}. Puan ve sıralama tahmini bu önizlemede yok.</p> : null}
      </section>

      {branches}
    </div>
  );
}

export function ExamsView() {
  const [tab, setTab] = useState<ExamType>("TYT");
  const [formOpen, setFormOpen] = useState(false);
  const [open, setOpen] = useState<ExamResult | null>(null);
  return (
    <div>
      <PageHeader
        title="Denemeler"
        description="Netlerini gir, gelişimini ders ders izle. Grafiklerin her biri tablo olarak da görüntülenebilir."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus aria-hidden /> Deneme ekle
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as ExamType)}>
        <TabsList className="mb-5">
          <TabsTrigger value="TYT">TYT</TabsTrigger>
          <TabsTrigger value="AYT">AYT · Sayısal</TabsTrigger>
          <TabsTrigger value="YDT">YDT</TabsTrigger>
        </TabsList>
        {(["TYT", "AYT", "YDT"] as const).map((t) => (
          <TabsContent key={t} value={t}>
            <ExamTypePanel type={t} studentId="elif" onAdd={() => setFormOpen(true)} onOpen={setOpen} />
          </TabsContent>
        ))}
      </Tabs>
      <ExamForm open={formOpen} onOpenChange={setFormOpen} defaultType={tab} studentId="elif" onSaved={(e) => setTab(e.type)} />
      <ExamDetailSheet exam={open} onOpenChange={(v) => !v && setOpen(null)} />
    </div>
  );
}

export { ExamDetailSheet };
