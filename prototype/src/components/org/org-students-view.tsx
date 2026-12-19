"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useStore } from "@/state/store";
import type { OrgStudentRow } from "@/data/org";
import type { RelationshipStatus } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { daysSince, relativeTime } from "@/lib/dates";
import { formatDayMonth, matchesSearch, trCollator } from "@/lib/format";
import { BILLING_LABEL, coachCapacity, coachLoad, coachOptions, memberName, REL_STATUS } from "./shared";

const PAGE = 20;
type SortKey = "name" | "coach" | "activity" | "since";

export function OrgStudentsView() {
  const { state } = useStore();
  const [q, setQ] = useState("");
  const [coach, setCoach] = useState("all");
  const [status, setStatus] = useState<"all" | RelationshipStatus>("all");
  const [sort, setSort] = useState<SortKey>("name");
  const [page, setPage] = useState(0);
  const [reassign, setReassign] = useState<OrgStudentRow | null>(null);

  const rows = useMemo(() => {
    const list = state.orgStudents
      .filter((s) => (coach === "all" ? true : coach === "none" ? s.coachId === null : s.coachId === coach))
      .filter((s) => (status === "all" ? true : s.status === status))
      .filter((s) => !q || matchesSearch(s.name, q));
    const by: Record<SortKey, (a: OrgStudentRow, b: OrgStudentRow) => number> = {
      name: (a, b) => trCollator.compare(a.name, b.name),
      coach: (a, b) => trCollator.compare(memberName(state, a.coachId), memberName(state, b.coachId)) || trCollator.compare(a.name, b.name),
      activity: (a, b) => b.lastActivity.localeCompare(a.lastActivity),
      since: (a, b) => b.since.localeCompare(a.since),
    };
    return [...list].sort(by[sort]);
  }, [state, coach, status, q, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const slice = rows.slice(current * PAGE, current * PAGE + PAGE);
  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(0);
  };

  return (
    <div>
      <PageHeader title="Öğrenciler" description={`${state.orgStudents.length} öğrenci ilişkisi. Bu liste yalnızca ilişki bilgilerini gösterir.`} />

      <Banner tone="info" title="Görünürlük: yalnızca ilişki bilgileri" className="mb-5">
        <span>
          Ad, koç, ilişki durumu, ödeme biçimi, başlangıç ve son etkinlik. Plan, deneme, mesaj ve gün sonu notları burada görünmez.{" "}
          <OpenDecision code="Q-08" note="Kurum yöneticisinin hangi meta veri alanlarını göreceği ve görünürlük ayarının varsayılanı açık karar. Bu liste UX §4.5 önerisine göre çizildi." />
        </span>
      </Banner>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem_12rem]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Öğrenci ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
          <Input type="search" value={q} onChange={(e) => resetPage(setQ)(e.target.value)} placeholder="Öğrenci adı ara" className="pl-9" />
        </label>
        <Select aria-label="Koça göre filtrele" value={coach} onValueChange={resetPage(setCoach)} options={[{ value: "all", label: "Tüm koçlar" }, { value: "none", label: "Koç atanmamış" }, ...coachOptions(state, { includeSuspended: true })]} />
        <Select
          aria-label="Duruma göre filtrele"
          value={status}
          onValueChange={(v) => resetPage(setStatus)(v as "all" | RelationshipStatus)}
          options={[{ value: "all", label: "Tüm durumlar" }, ...(["active", "pending_seat", "pending_guardian", "ended"] as const).map((k) => ({ value: k, label: REL_STATUS[k].label }))]}
        />
        <Select
          aria-label="Sırala"
          value={sort}
          onValueChange={(v) => setSort(v as SortKey)}
          options={[
            { value: "name", label: "Ada göre" },
            { value: "coach", label: "Koça göre" },
            { value: "activity", label: "Son etkinlik" },
            { value: "since", label: "En yeni ilişki" },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title="Eşleşen öğrenci yok"
          description="Arama ve filtreleri değiştir."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQ("");
                setCoach("all");
                setStatus("all");
              }}
            >
              Filtreleri temizle
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-card border border-line-subtle bg-surface md:block">
            <Table label="Kurum öğrencileri">
              <thead>
                <tr>
                  <Th>Öğrenci</Th>
                  <Th>Koç</Th>
                  <Th>Durum</Th>
                  <Th>Ödeme</Th>
                  <Th>Başlangıç</Th>
                  <Th>Son etkinlik</Th>
                  <Th>
                    <span className="sr-only">İşlemler</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {slice.map((s) => (
                  <Tr key={s.id}>
                    <Td>
                      <span className="block font-medium">{s.name}</span>
                      <span className="text-xs text-fg-muted">
                        {s.grade === "Mezun" ? "Mezun" : `${s.grade}. sınıf`} · {s.field}
                      </span>
                    </Td>
                    <Td className="text-meta">{memberName(state, s.coachId)}</Td>
                    <Td>
                      <Badge tone={REL_STATUS[s.status].tone} size="sm">
                        {REL_STATUS[s.status].label}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">{BILLING_LABEL[s.billing]}</Td>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">{formatDayMonth(s.since)}</Td>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">
                      {relativeTime(s.lastActivity)}
                      {daysSince(s.lastActivity) >= 3 ? <span className="sr-only"> (3 günden uzun süredir etkinlik yok)</span> : null}
                    </Td>
                    <Td align="right">
                      {s.status !== "ended" ? <IconButton size="sm" icon={<ArrowLeftRight />} label={s.coachId === null ? `${s.name}: koç ata` : `${s.name}: koçu değiştir`} onClick={() => setReassign(s)} /> : null}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
          <ul className="space-y-2 md:hidden">
            {slice.map((s) => (
              <li key={s.id} className="flex items-start gap-3 rounded-card border border-line-subtle bg-surface p-3.5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-fg">{s.name}</p>
                  <p className="text-xs text-fg-muted">
                    {memberName(state, s.coachId)} · {relativeTime(s.lastActivity)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={REL_STATUS[s.status].tone} size="sm">
                      {REL_STATUS[s.status].label}
                    </Badge>
                    <Badge tone="outline" size="sm">
                      {BILLING_LABEL[s.billing]}
                    </Badge>
                  </div>
                </div>
                {s.status !== "ended" ? <IconButton size="sm" icon={<ArrowLeftRight />} label={s.coachId === null ? `${s.name}: koç ata` : `${s.name}: koçu değiştir`} onClick={() => setReassign(s)} /> : null}
              </li>
            ))}
          </ul>
          <nav aria-label="Sayfalar" className="mt-4 flex items-center justify-between gap-3">
            <p className="text-meta text-fg-muted" aria-live="polite">
              {current * PAGE + 1}–{Math.min(rows.length, current * PAGE + PAGE)} / {rows.length}
            </p>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" disabled={current === 0} onClick={() => setPage(current - 1)}>
                <ChevronLeft aria-hidden /> Önceki
              </Button>
              <span className="num text-meta text-fg-secondary">
                {current + 1}/{pages}
              </span>
              <Button size="sm" variant="secondary" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                Sonraki <ChevronRight aria-hidden />
              </Button>
            </div>
          </nav>
        </>
      )}
      {reassign ? <ReassignDialog rows={[reassign]} onClose={() => setReassign(null)} /> : null}
    </div>
  );
}

/** Tek veya toplu koç devri. Aynı ilişki sürer; yalnızca koç ataması değişir (PRD J4). */
export function ReassignDialog({ rows, onClose }: { rows: OrgStudentRow[]; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const fromIds = new Set(rows.map((r) => r.coachId));
  const assigning = rows.every((r) => r.coachId === null);
  const options = coachOptions(state)
    .filter((o) => !(fromIds.size === 1 && fromIds.has(o.value)))
    .map((o) => {
      const cap = coachCapacity(state, o.value);
      const load = coachLoad(state, o.value);
      return { ...o, label: cap === null ? `${o.label} · ${load} öğrenci` : `${o.label} · ${load}/${cap}${load + rows.length > cap ? " (sınır aşılır)" : ""}` };
    });
  const [target, setTarget] = useState(options[0]?.value ?? "");
  const single = rows.length === 1 ? rows[0] : undefined;
  const cap = target ? coachCapacity(state, target) : null;
  const load = target ? coachLoad(state, target) : 0;
  const over = cap !== null && load + rows.length > cap;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={assigning ? (single ? `${single.name}: koç ata` : `${rows.length} öğrenciye koç ata`) : single ? `${single.name}: koçu değiştir` : `${rows.length} öğrenciyi devret`}
        description={assigning ? "Öğrenci kuruma katıldı; henüz bir koçla eşleşmedi." : single ? `Şu anki koç: ${memberName(state, single.coachId)}` : `Şu anki koç: ${[...fromIds].map((id) => memberName(state, id)).join(", ")}`}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              disabled={!target}
              onClick={() => {
                rows.forEach((r) => dispatch({ type: "orgStudent/reassign", id: r.id, coachId: target }));
                toast({ title: assigning ? (single ? "Koç atandı" : `${rows.length} öğrenciye koç atandı`) : single ? "Koç değiştirildi" : `${rows.length} öğrenci devredildi`, description: `Koç: ${memberName(state, target)}. Öğrencilere bildirim gider (prototip: gönderilmedi).`, tone: "success" });
                onClose();
              }}
            >
              <ArrowLeftRight aria-hidden /> {assigning ? "Ata" : "Devret"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={assigning ? "Koç" : "Yeni koç"} hint={target ? `${memberName(state, target)} şu an ${load} öğrenciyle çalışıyor${cap === null ? "; öğrenci sınırı belirlenmedi." : `; sınır ${cap}.`}` : undefined}>
            {(a) => <Select {...a} value={target} onValueChange={setTarget} options={options} />}
          </Field>
          {over ? (
            <Banner tone="warning" title="Koçun öğrenci sınırı aşılacak">
              Kurumun bu koç için belirlediği sınır {cap}. Prototip atamayı engellemez; üretimde sınırın uyarı mı yoksa engel mi olacağı açık karar.
            </Banner>
          ) : null}
          <ul className="list-disc space-y-1.5 pl-5 text-meta text-fg-secondary">
            <li>İlişki ve öğrencinin paylaşım izinleri aynı kalır; koltuk değişmez.</li>
            <li>Yeni koç, eski koçla yapılan mesajları göremez.</li>
            <li>Plan, görev ve denemeleri izinler dahilinde görür.</li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
