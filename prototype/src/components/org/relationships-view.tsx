"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeftRight, Armchair, CheckCircle2, Hourglass, UserX } from "lucide-react";
import { useStore } from "@/state/store";
import type { OrgStudentRow } from "@/data/org";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { OpenDecision } from "@/components/domain/open-decision";
import { relativeTime } from "@/lib/dates";
import { ReassignDialog } from "./org-students-view";
import { memberName, REL_STATUS, seatUsage, unassignedStudents } from "./shared";

export function RelationshipsView() {
  const { state } = useStore();
  const [dialogRows, setDialogRows] = useState<OrgStudentRow[] | null>(null);
  const seats = seatUsage(state);
  const suspended = state.members.filter((m) => m.role === "coach" && m.status === "suspended").map((m) => m.id);
  const orphaned = state.orgStudents.filter((s) => s.status !== "ended" && s.coachId !== null && (suspended.includes(s.coachId) || !state.members.some((m) => m.id === s.coachId)));
  const unassigned = unassignedStudents(state);
  const pendingSeat = state.orgStudents.filter((s) => s.status === "pending_seat");
  const pendingGuardian = state.orgStudents.filter((s) => s.status === "pending_guardian");
  const coaches = state.members.filter((m) => m.role === "coach");

  return (
    <div>
      <PageHeader title="İlişkiler" description="Koç–öğrenci ilişkilerinin durumu, devir ve bekleyen etkinleştirmeler." />

      <div className="space-y-6">
        <Card id="devir">
          <CardHeader
            title="Devir bekleyenler"
            icon={<UserX />}
            description="Koçu askıda olan veya kurumdan ayrılan öğrenciler"
            action={
              orphaned.length ? (
                <Button size="sm" onClick={() => setDialogRows(orphaned)}>
                  <ArrowLeftRight aria-hidden /> Tümünü devret
                </Button>
              ) : null
            }
          />
          <CardBody>
            {orphaned.length ? (
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {orphaned.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-line-subtle px-3 py-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-fg">{s.name}</span>
                      <span className="block text-xs text-fg-muted">{memberName(state, s.coachId)}</span>
                    </span>
                    <IconButton size="sm" icon={<ArrowLeftRight />} label={`${s.name}: koçu değiştir`} onClick={() => setDialogRows([s])} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-fg-secondary">
                <CheckCircle2 className="size-4 text-success" aria-hidden /> Devir bekleyen öğrenci yok.
              </p>
            )}
            {unassigned.length ? (
              <p className="mt-3 text-meta text-fg-secondary">
                Ayrıca {unassigned.length} öğrenci henüz hiçbir koça atanmadı.{" "}
                <Link href="/kurum/koclar#atanmamis" className="font-medium text-link underline-offset-2 hover:underline">
                  Koç ata
                </Link>
              </p>
            ) : null}
          </CardBody>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title={`Koltuk bekleyenler (${pendingSeat.length})`}
              icon={<Armchair />}
              description={`Koltuk: ${seats.used}/${seats.total}. Öğrenci kabul etti; koltuk açılınca sırayla etkinleşir.`}
              action={
                pendingSeat.length ? (
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/kurum/faturalama#koltuklar">Koltuk ekle</Link>
                  </Button>
                ) : null
              }
            />
            <CardBody>
              <PendingList rows={pendingSeat} empty="Koltuk bekleyen ilişki yok." />
              <p className="mt-3 text-meta text-fg-muted">
                Bekleme süresinin bir sınırı olup olmayacağı belirlenmedi. <OpenDecision code="Q-07" note="pending_seat bekleme süresi ve etkin ilişki sınırları açık karar." />
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={`Veli onayı bekleyenler (${pendingGuardian.length})`} icon={<Hourglass />} description="Öğrenci reşit değil; ilişki veli onaylayınca etkinleşir. Koltuk tüketmez." />
            <CardBody>
              <PendingList rows={pendingGuardian} empty="Veli onayı bekleyen ilişki yok." />
              <p className="mt-3 text-meta text-fg-muted">
                Kurum veliyle doğrudan iletişim kurmaz; onay isteği öğrencinin bağlı velisine gider. Etkin veli bağı yoksa ne olacağı açık karar. <OpenDecision code="Q-19" note="Veli güvence modeli ve bağı olmayan reşit olmayan öğrencinin akışı açık karar." />
              </p>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader title="Koç dağılımı" />
          <div className="border-t border-line-subtle">
            <Table label="Koçlara göre ilişki dağılımı">
              <thead>
                <tr>
                  <Th>Koç</Th>
                  <Th align="right">Etkin</Th>
                  <Th align="right">Bekleyen</Th>
                  <Th align="right">Toplam</Th>
                </tr>
              </thead>
              <tbody>
                {coaches.map((c) => {
                  const mine = state.orgStudents.filter((s) => s.coachId === c.id && s.status !== "ended");
                  const act = mine.filter((s) => s.status === "active").length;
                  return (
                    <Tr key={c.id}>
                      <Td>
                        <span className="font-medium">{c.name}</span>{" "}
                        {c.status === "suspended" ? (
                          <Badge tone="danger" size="sm" className="ml-1">
                            Askıda
                          </Badge>
                        ) : null}
                      </Td>
                      <Td align="right" className="num">
                        {act}
                      </Td>
                      <Td align="right" className="num">
                        {mine.length - act}
                      </Td>
                      <Td align="right" className="num font-medium">
                        {mine.length}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </Card>
      </div>
      {dialogRows ? <ReassignDialog rows={dialogRows} onClose={() => setDialogRows(null)} /> : null}
    </div>
  );
}

function PendingList({ rows, empty }: { rows: OrgStudentRow[]; empty: string }) {
  const { state } = useStore();
  if (!rows.length) return <p className="text-sm text-fg-secondary">{empty}</p>;
  return (
    <ul className="divide-y divide-line-subtle">
      {rows.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <span className="min-w-0">
            <span className="block text-sm font-medium text-fg">{s.name}</span>
            <span className="block text-xs text-fg-muted">
              {memberName(state, s.coachId)} · {relativeTime(s.since)} kabul edildi
            </span>
          </span>
          <Badge tone={REL_STATUS[s.status].tone} size="sm">
            {REL_STATUS[s.status].label}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
