"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, Target } from "lucide-react";
import { useStore, type YksGoal } from "@/state/store";
import { activeCoaching } from "@/state/access";
import { examsOf } from "@/state/selectors";
import { EXAM_TYPE_LABEL, fullExamLabel, maxNet, totalNet } from "@/data/exam-defs";
import type { ExamType } from "@/data/types";
import { formatInt, formatNet } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Banner } from "@/components/ui/banner";
import { useToast } from "@/components/ui/toast";

const EXAMS: ExamType[] = ["TYT", "AYT", "YDT"];
/** Hedefle karşılaştırmada tek denemenin dalgalanmasını yumuşatmak için son 3 denemenin ortalaması. */
const WINDOW = 3;

export function recentAverage(nets: number[], n = WINDOW): number | null {
  if (!nets.length) return null;
  const w = nets.slice(-n);
  return Math.round((w.reduce((a, b) => a + b, 0) / w.length) * 100) / 100;
}

/** Hedef netleri çoğunlukla tam sayı: "100,00" yerine "100". */
const fmtGoal = (n: number) => (Number.isInteger(n) ? formatInt(n) : formatNet(n));

const parseNum = (s: string) => {
  const v = Number.parseFloat(s.replace(",", "."));
  return Number.isFinite(v) ? v : NaN;
};

function GoalDialog({ open, onOpenChange, goal }: { open: boolean; onOpenChange: (v: boolean) => void; goal: YksGoal }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [exams, setExams] = useState<ExamType[]>(goal.exams);
  const [university, setUniversity] = useState(goal.university);
  const [department, setDepartment] = useState(goal.department);
  const [rank, setRank] = useState(goal.targetRank ? String(goal.targetRank) : "");
  const [nets, setNets] = useState<Record<ExamType, string>>({ TYT: "", AYT: "", YDT: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const refs = { department: useRef<HTMLInputElement>(null), rank: useRef<HTMLInputElement>(null), TYT: useRef<HTMLInputElement>(null), AYT: useRef<HTMLInputElement>(null), YDT: useRef<HTMLInputElement>(null) };

  useEffect(() => {
    if (!open) return;
    setExams(goal.exams);
    setUniversity(goal.university);
    setDepartment(goal.department);
    setRank(goal.targetRank ? String(goal.targetRank) : "");
    setNets({ TYT: goal.targetNets.TYT != null ? fmtGoal(goal.targetNets.TYT) : "", AYT: goal.targetNets.AYT != null ? fmtGoal(goal.targetNets.AYT) : "", YDT: goal.targetNets.YDT != null ? fmtGoal(goal.targetNets.YDT) : "" });
    setErrors({});
  }, [open, goal]);

  const save = () => {
    const e: Record<string, string> = {};
    if (!exams.length) e.exams = "En az bir sınav seç.";
    if (!department.trim()) e.department = "Hedef bölümü yaz. Örn. “Tıp”.";
    const r = rank.trim() ? Number(rank.replace(/\D/g, "")) : null;
    if (r !== null && (!Number.isInteger(r) || r < 1 || r > 3_000_000)) e.rank = "Sıralama 1 ile 3.000.000 arasında bir tam sayı olmalı.";
    const targetNets: Partial<Record<ExamType, number>> = {};
    for (const x of exams) {
      if (!nets[x].trim()) continue;
      const v = parseNum(nets[x]);
      if (Number.isNaN(v) || v < 0 || v > maxNet(x)) e[x] = `${x} hedef neti 0 ile ${maxNet(x)} arasında olmalı.`;
      else targetNets[x] = Math.round(v * 100) / 100;
    }
    setErrors(e);
    const first = (["department", "rank", "TYT", "AYT", "YDT"] as const).find((k) => e[k]);
    if (Object.keys(e).length) {
      if (first) requestAnimationFrame(() => refs[first].current?.focus());
      return;
    }
    dispatch({ type: "profile/patch", patch: { goal: { exams: EXAMS.filter((x) => exams.includes(x)), university: university.trim(), department: department.trim(), targetRank: r, targetNets } } });
    onOpenChange(false);
    toast({ title: "Hedefin güncellendi", description: [university.trim(), department.trim()].filter(Boolean).join(" · ") });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Hedefini düzenle"
        description={`Hedefini sen belirlersin${activeCoaching(state, "elif") ? "; koçun da görür" : ""}. Uygulama sıralama veya yerleşme tahmini yapmaz.`}
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Vazgeç
            </Button>
            <Button onClick={save}>Kaydet</Button>
          </>
        }
      >
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            save();
          }}
        >
          <fieldset className="flex flex-col gap-2" aria-describedby={errors.exams ? "goal-exams-err" : undefined}>
            <legend className="mb-1 text-sm font-medium text-fg">
              Hedef sınavlar<span className="ml-0.5 text-danger" aria-hidden>*</span>
            </legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {EXAMS.map((x) => (
                <Checkbox key={x} label={EXAM_TYPE_LABEL[x]} checked={exams.includes(x)} onCheckedChange={(v) => setExams((cur) => (v ? [...cur, x] : cur.filter((c) => c !== x)))} invalid={!!errors.exams} />
              ))}
            </div>
            {errors.exams ? (
              <p id="goal-exams-err" className="text-meta text-danger">
                {errors.exams}
              </p>
            ) : null}
          </fieldset>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
            <Field label="Üniversite" optional>
              {(a) => <Input {...a} value={university} maxLength={80} onChange={(e) => setUniversity(e.target.value)} autoComplete="off" />}
            </Field>
            <Field label="Bölüm" required error={errors.department}>
              {(a) => <Input {...a} ref={refs.department} value={department} maxLength={60} onChange={(e) => setDepartment(e.target.value)} autoComplete="off" />}
            </Field>
          </div>
          <Field label="Hedef başarı sırası" optional error={errors.rank} hint="Yalnızca kendine not olarak gösterilir; netlerinle karşılaştırılmaz.">
            {(a) => <Input {...a} ref={refs.rank} inputMode="numeric" value={rank} onChange={(e) => setRank(e.target.value.replace(/[^\d.]/g, "").slice(0, 9))} placeholder="Örn. 9000" className="num" />}
          </Field>
          {exams.length ? (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-3">
              {EXAMS.filter((x) => exams.includes(x)).map((x) => (
                <Field key={x} label={`Hedef ${x} neti`} optional error={errors[x]} hint={`0–${maxNet(x)}`}>
                  {(a) => <Input {...a} ref={refs[x]} inputMode="decimal" value={nets[x]} onChange={(e) => setNets((n) => ({ ...n, [x]: e.target.value.replace(/[^\d,.]/g, "").slice(0, 6) }))} className="num" />}
                </Field>
              ))}
            </div>
          ) : null}
          {Object.keys(errors).length ? (
            <Banner tone="danger" title="Kaydedilemedi">
              Kırmızıyla işaretlenen alanları düzelt.
            </Banner>
          ) : null}
          <button type="submit" className="sr-only">
            Kaydet
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Öğrencinin YKS hedefi ve hedef netine uzaklığı. Tahmin dili kullanılmaz: yalnızca öğrencinin kendi
 * hedef neti ile son denemelerinin ortalaması karşılaştırılır.
 */
export function GoalCard({ studentId = "elif" }: { studentId?: string }) {
  const { state } = useStore();
  const goal = state.profile.goal;
  const [open, setOpen] = useState(false);
  const hasGoal = !!goal.department || Object.keys(goal.targetNets).length > 0;
  const dep = goal.department.toLocaleLowerCase("tr-TR");
  const others = state.profile.targets.filter((t) => !dep || !t.toLocaleLowerCase("tr-TR").includes(dep));

  return (
    <Card>
      <CardHeader
        icon={<Target />}
        title="Hedefim"
        description={`YKS ${state.profile.targetYear} · ${goal.exams.join(" + ") || "sınav seçilmedi"}`}
        action={
          hasGoal ? (
            <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
              <Pencil aria-hidden /> Düzenle<span className="sr-only"> hedefimi</span>
            </Button>
          ) : null
        }
      />
      {hasGoal ? (
        <CardBody className="flex flex-col gap-4">
          <div>
            <p className="text-lg font-semibold leading-tight tracking-tight text-fg">{goal.department || "Bölüm belirtilmedi"}</p>
            {goal.university ? <p className="mt-0.5 text-sm text-fg-secondary">{goal.university}</p> : null}
            {goal.targetRank ? (
              <p className="mt-2 text-meta text-fg-muted">
                Hedef başarı sıran: <span className="num font-medium text-fg-secondary">{formatInt(goal.targetRank)}</span>
              </p>
            ) : null}
          </div>
          <ul className="flex flex-col gap-3.5">
            {goal.exams.map((x) => {
              const target = goal.targetNets[x];
              const nets = examsOf(state, studentId, x).map((e) => totalNet(e.sections));
              const avg = recentAverage(nets);
              const n = Math.min(nets.length, WINDOW);
              if (target == null) {
                return (
                  <li key={x} className="text-meta text-fg-muted">
                    <span className="font-medium text-fg">{x}</span> · hedef net girilmedi
                  </li>
                );
              }
              if (avg == null) {
                return (
                  <li key={x} className="text-meta text-fg-muted">
                    <span className="font-medium text-fg">{x}</span> · hedef {fmtGoal(target)} net · henüz {fullExamLabel(x)} denemen yok
                  </li>
                );
              }
              const gap = Math.round((target - avg) * 100) / 100;
              return (
                <li key={x} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-meta">
                    <span className="font-medium text-fg">{x}</span>
                    <span className="text-fg-secondary">
                      <span className="num font-semibold text-fg">{formatNet(avg)}</span> / <span className="num">{fmtGoal(target)}</span> net
                    </span>
                  </div>
                  <ProgressBar value={Math.min(100, (avg / target) * 100)} label={`${x} hedef netine ilerleme`} valueText={`${formatNet(avg)} / ${fmtGoal(target)} net`} />
                  <p className="text-xs text-fg-muted">
                    {gap > 0 ? (
                      <>
                        Hedefine <span className="num font-medium text-fg-secondary">{formatNet(gap)}</span> net kaldı · son {n} deneme ortalaması
                      </>
                    ) : (
                      <>Hedef netine ulaştın (son {n} deneme ortalaması). Koçunla yeni hedefi konuşabilirsin.</>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
          {others.length ? (
            <p className="text-meta text-fg-muted">
              Diğer hedeflerin: <span className="text-fg-secondary">{others.join(", ")}</span>
            </p>
          ) : null}
          <p className="rounded-lg bg-subtle px-3 py-2 text-xs leading-relaxed text-fg-secondary">Bu kart sıralama veya yerleşme tahmini yapmaz; yalnızca kendi hedef netini son denemelerinle karşılaştırır.</p>
        </CardBody>
      ) : (
        <EmptyState
          compact
          icon={<Target />}
          title="Hedefini belirle"
          description="Hedef bölümünü ve hedef netlerini yazarsan ilerlemeni burada görürsün."
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              Hedef belirle
            </Button>
          }
        />
      )}
      <GoalDialog open={open} onOpenChange={setOpen} goal={goal} />
    </Card>
  );
}
