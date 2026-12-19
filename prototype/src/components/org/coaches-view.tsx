"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Gauge, UserPlus, UserRoundCheck, Users } from "lucide-react";
import { Checkbox as C } from "radix-ui";
import { Check } from "lucide-react";
import { useStore } from "@/state/store";
import type { OrgStudentRow } from "@/data/org";
import type { Member } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { relativeTime } from "@/lib/dates";
import { InviteMemberDialog } from "./members-view";
import { ReassignDialog } from "./org-students-view";
import { coachCapacity, coachLoad, memberName, unassignedStudents } from "./shared";

const FIELD_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit ağırlık", SÖZ: "Sözel", DİL: "Dil" };
const gradeText = (g: string) => (g === "Mezun" ? "Mezun" : `${g}. sınıf`);

interface CoachStat {
  m: Member;
  active: number;
  pending: number;
  load: number;
  cap: number | null;
}

/** Koçlar: kapasite, yük ve atanmamış öğrenciler. Sınır prototipte yalnızca uyarıdır. */
export function CoachesView() {
  const { state } = useStore();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [capFor, setCapFor] = useState<Member | null>(null);
  const [assignTo, setAssignTo] = useState<Member | null>(null);
  const [assignRows, setAssignRows] = useState<OrgStudentRow[] | null>(null);
  const unassigned = unassignedStudents(state);

  const stats: CoachStat[] = state.members
    .filter((m) => m.role === "coach")
    .map((m) => {
      const mine = state.orgStudents.filter((s) => s.coachId === m.id && s.status !== "ended");
      return { m, active: mine.filter((s) => s.status === "active").length, pending: mine.filter((s) => s.status !== "active").length, load: coachLoad(state, m.id), cap: coachCapacity(state, m.id) };
    });
  const activeCoaches = stats.filter((s) => s.m.status === "active");
  // Özet sayıları "Etkin koç" ile aynı kümeden: askıdaki koç sınır sayılarına girmez.
  const nearLimit = activeCoaches.filter((s) => s.cap !== null && s.load / s.cap >= 0.9).length;
  const noLimit = activeCoaches.filter((s) => s.cap === null).length;

  return (
    <div>
      <PageHeader
        title="Koçlar"
        description="Koç başına öğrenci yükü, sınırlar ve koç ataması bekleyen öğrenciler."
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus aria-hidden /> Koç davet et
          </Button>
        }
      />

      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line-subtle bg-line-subtle sm:grid-cols-4">
        <Kpi label="Etkin koç" value={activeCoaches.length} />
        <Kpi label="Koç bekleyen öğrenci" value={unassigned.length} warn={unassigned.length > 0} />
        <Kpi label="Sınıra yakın koç" value={nearLimit} hint="%90 ve üstü" />
        <Kpi label="Sınırı belirlenmemiş" value={noLimit} />
      </dl>

      <Card id="atanmamis" className="mb-6 scroll-mt-20">
        <CardHeader
          title={`Koç ataması bekleyenler (${unassigned.length})`}
          icon={<UserRoundCheck />}
          description="Kurum davetiyle katılmış, henüz bir koçla eşleşmemiş öğrenciler. Koltuk kullanırlar."
          action={
            unassigned.length > 1 ? (
              <Button size="sm" onClick={() => setAssignRows(unassigned)}>
                Tümüne koç ata
              </Button>
            ) : null
          }
        />
        <CardBody>
          {unassigned.length ? (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {unassigned.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-line-subtle px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-fg">{s.name}</span>
                    <span className="block text-xs text-fg-muted">
                      {gradeText(s.grade)} · {FIELD_LABEL[s.field] ?? s.field} · {relativeTime(s.since)} katıldı
                    </span>
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => setAssignRows([s])}>
                    Koç ata<span className="sr-only">: {s.name}</span>
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-secondary">Bütün öğrenciler bir koça atanmış.</p>
          )}
        </CardBody>
      </Card>

      <section aria-labelledby="koc-listesi">
        <h2 id="koc-listesi" className="mb-3 text-body font-semibold text-fg">
          Koç yükü
        </h2>
        {/* Masaüstü: tablo */}
        <div className="max-md:hidden">
          <div className="overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
            <Table label="Koç yükü tablosu" caption="Her koçun etkin ve bekleyen öğrenci sayısı, öğrenci sınırı ve doluluk.">
              <thead>
                <tr>
                  <Th>Koç</Th>
                  <Th align="right">Etkin</Th>
                  <Th align="right">Bekleyen</Th>
                  <Th>Doluluk</Th>
                  <Th>
                    <span className="sr-only">İşlemler</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <Tr key={s.m.id}>
                    <Td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={s.m.name} size="sm" tone="coach" />
                        <span>
                          <span className="block font-medium text-fg">{s.m.name}</span>
                          {s.m.status === "suspended" ? (
                            <Badge tone="warning" size="sm">
                              Askıda
                            </Badge>
                          ) : null}
                        </span>
                      </span>
                    </Td>
                    <Td align="right" className="num">
                      {s.active}
                    </Td>
                    <Td align="right" className="num text-fg-secondary">
                      {s.pending}
                    </Td>
                    <Td className="min-w-56">
                      <Capacity stat={s} />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => setCapFor(s.m)}>
                          <Gauge aria-hidden /> Sınır<span className="sr-only">: {s.m.name}</span>
                        </Button>
                        <Button size="sm" variant="secondary" disabled={s.m.status !== "active" || !unassigned.length} onClick={() => setAssignTo(s.m)}>
                          Öğrenci ata<span className="sr-only">: {s.m.name}</span>
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </div>
        {/* Telefon: kartlar */}
        <ul className="space-y-3 md:hidden">
          {stats.map((s) => (
            <li key={s.m.id} className="rounded-card border border-line-subtle bg-surface p-4 shadow-card">
              <div className="flex items-center gap-3">
                <Avatar name={s.m.name} size="md" tone="coach" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-fg">{s.m.name}</p>
                  <p className="text-meta text-fg-muted">
                    {s.active} etkin · {s.pending} bekleyen
                  </p>
                </div>
                {s.m.status === "suspended" ? (
                  <Badge tone="warning" size="sm">
                    Askıda
                  </Badge>
                ) : null}
              </div>
              <Capacity stat={s} className="mt-3" />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button size="sm" variant="ghost" onClick={() => setCapFor(s.m)}>
                  <Gauge aria-hidden /> Sınır<span className="sr-only">: {s.m.name}</span>
                </Button>
                <Button size="sm" variant="secondary" disabled={s.m.status !== "active" || !unassigned.length} onClick={() => setAssignTo(s.m)}>
                  Öğrenci ata<span className="sr-only">: {s.m.name}</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-meta text-fg-muted">
          Öğrenci sınırı kurum tarafından koç başına belirlenir; prototipte yalnızca uyarı verir, atamayı engellemez.{" "}
          <OpenDecision code="Koç kapasitesi" note="Koç başına varsayılan öğrenci sınırı, sınırın uyarı mı engel mi olacağı ve koçun kendi sınırını belirleyip belirleyemeyeceği açık karar." />
        </p>
        <p className="mt-1 text-meta text-fg-muted">
          Devir ve askıdaki koçların öğrencileri için{" "}
          <Link href="/kurum/iliskiler#devir" className="font-medium text-link underline-offset-2 hover:underline">
            İlişkiler
          </Link>{" "}
          ekranına bakın.
        </p>
      </section>

      <InviteMemberDialog open={inviteOpen} onOpenChange={setInviteOpen} />
      {capFor ? <CapacityDialog member={capFor} onClose={() => setCapFor(null)} /> : null}
      {assignTo ? <AssignToCoachDialog member={assignTo} students={unassigned} onClose={() => setAssignTo(null)} /> : null}
      {assignRows ? <ReassignDialog rows={assignRows} onClose={() => setAssignRows(null)} /> : null}
    </div>
  );
}

function Kpi({ label, value, hint, warn }: { label: string; value: number; hint?: string; warn?: boolean }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-meta text-fg-muted">
        {label}
        {hint ? <span className="sr-only"> ({hint})</span> : null}
      </dt>
      <dd className={`num mt-1 text-xl font-semibold ${warn ? "text-warning" : "text-fg"}`}>{value}</dd>
    </div>
  );
}

function Capacity({ stat: s, className }: { stat: CoachStat; className?: string }) {
  if (s.cap === null)
    return (
      <p className={`text-meta text-fg-secondary ${className ?? ""}`}>
        <span className="num font-medium text-fg">{s.load}</span> öğrenci · <span className="text-fg-muted">sınır belirlenmedi</span>
      </p>
    );
  const over = s.load > s.cap;
  return (
    <div className={`flex items-center gap-3 ${className ?? ""}`}>
      <ProgressBar className="flex-1" value={Math.min(s.load, s.cap)} max={s.cap} label={`${s.m.name} doluluk`} valueText={`${s.load} / ${s.cap}`} tone={s.load / s.cap >= 0.9 ? "warning" : "primary"} />
      <span className="num shrink-0 text-meta text-fg-secondary">
        <span className="font-medium text-fg">{s.load}</span> / {s.cap}
        {over ? " · sınır aşıldı" : ""}
      </span>
    </div>
  );
}

function CapacityDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const current = coachCapacity(state, member.id);
  const load = coachLoad(state, member.id);
  const [value, setValue] = useState(current === null ? "" : String(current));
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const save = (cap: number | null) => {
    dispatch({ type: "coach/capacity", coachId: member.id, capacity: cap });
    toast({ title: cap === null ? "Sınır kaldırıldı" : "Sınır kaydedildi", description: cap === null ? `${member.name} için öğrenci sınırı belirlenmedi.` : `${member.name}: en çok ${cap} öğrenci (prototip).`, tone: "success" });
    onClose();
  };
  const submit = () => {
    const n = Number(value);
    if (!value.trim() || !Number.isInteger(n) || n < 1 || n > 200) {
      setErr("1 ile 200 arasında bir tam sayı yazın.");
      ref.current?.focus();
      return;
    }
    save(n);
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={`${member.name}: öğrenci sınırı`}
        description={`Şu an ${load} öğrenci (etkin ve bekleyen).`}
        footer={
          <>
            {current !== null ? (
              <Button variant="ghost" className="mr-auto" onClick={() => save(null)}>
                Sınırı kaldır
              </Button>
            ) : null}
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button onClick={submit}>Kaydet</Button>
          </>
        }
      >
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-3"
        >
          <Field label="En çok öğrenci" required error={err ?? undefined} hint="Sınır yalnızca uyarı verir; mevcut öğrenciler etkilenmez.">
            {(a) => (
              <Input
                {...a}
                ref={ref}
                type="number"
                inputMode="numeric"
                min={1}
                max={200}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setErr(null);
                }}
                className="max-w-32"
              />
            )}
          </Field>
          {value && Number(value) > 0 && Number(value) < load ? (
            <Banner tone="warning">
              Koç şu an {load} öğrenciyle çalışıyor; sınır bunun altında. Kimse otomatik devredilmez, yalnızca yeni atamalarda uyarı görünür.
            </Banner>
          ) : null}
          <button type="submit" hidden />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Bir koça, atanmamış öğrencilerden birini ya da birkaçını ata. */
function AssignToCoachDialog({ member, students, onClose }: { member: Member; students: OrgStudentRow[]; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const cap = coachCapacity(state, member.id);
  const load = coachLoad(state, member.id);
  const over = cap !== null && load + picked.size > cap;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={`${member.name}: öğrenci ata`}
        description={cap === null ? `Şu an ${load} öğrenci · sınır belirlenmedi` : `Şu an ${load} / ${cap} öğrenci`}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              disabled={!picked.size}
              onClick={() => {
                picked.forEach((id) => dispatch({ type: "orgStudent/reassign", id, coachId: member.id }));
                toast({ title: `${picked.size} öğrenci atandı`, description: `Koç: ${memberName(state, member.id)}. Öğrencilere bildirim gider (prototip: gönderilmedi).`, tone: "success" });
                onClose();
              }}
            >
              <Users aria-hidden /> {picked.size ? `${picked.size} öğrenciyi ata` : "Ata"}
            </Button>
          </>
        }
      >
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-fg">Koç bekleyen öğrenciler</legend>
          {students.map((s) => {
            const on = picked.has(s.id);
            return (
              <label key={s.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line-subtle px-3 py-2 hover:bg-hover">
                <C.Root
                  checked={on}
                  onCheckedChange={(v) =>
                    setPicked((p) => {
                      const n = new Set(p);
                      if (v === true) n.add(s.id);
                      else n.delete(s.id);
                      return n;
                    })
                  }
                  className="inline-flex size-[18px] shrink-0 items-center justify-center rounded-checkbox border border-line-strong bg-surface text-on-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary"
                >
                  <C.Indicator>
                    <Check className="size-3.5" strokeWidth={3} aria-hidden />
                  </C.Indicator>
                </C.Root>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-fg">{s.name}</span>
                  <span className="block text-xs text-fg-muted">
                    {gradeText(s.grade)} · {FIELD_LABEL[s.field] ?? s.field}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
        {over ? (
          <Banner tone="warning" className="mt-3" title="Koçun öğrenci sınırı aşılacak">
            Sınır {cap}; bu seçimle {load + picked.size} olur. Prototip atamayı engellemez.
          </Banner>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
