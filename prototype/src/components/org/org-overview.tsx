"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Armchair, GraduationCap, Hourglass, ShieldAlert, Users } from "lucide-react";
import { useStore } from "@/state/store";
import { auditOf } from "@/state/selectors";
import { ORG_KAVSAK } from "@/data/elif";
import { AUDIT_CATEGORY_LABEL, ROLE_LABEL } from "@/data/org";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { ColumnBars, type ColumnDatum } from "@/components/charts/column-bars";
import { OpenDecision } from "@/components/domain/open-decision";
import { relativeTime } from "@/lib/dates";
import { formatInt } from "@/lib/format";
import { coachCapacity, seatUsage, unassignedStudents } from "./shared";

/** Kurum genelinde toplu ve isimsiz haftalık eğilim (sentetik). Tek tek öğrenci ayırt edilemez. */
const WEEKLY_COMPLETION: ColumnDatum[] = [
  ["13 Eki", 61],
  ["20 Eki", 64],
  ["27 Eki", 58],
  ["3 Kas", 66],
  ["10 Kas", 69],
  ["17 Kas", 67],
  ["24 Kas", 71],
  ["1 Ara", 73],
].map(([label, value], i, arr) => ({ label: String(label), fullLabel: `${label} haftası`, value: Number(value), current: i === arr.length - 1 }));

const WEEKLY_ACTIVE: ColumnDatum[] = [
  ["13 Eki", 68],
  ["20 Eki", 72],
  ["27 Eki", 74],
  ["3 Kas", 77],
  ["10 Kas", 80],
  ["17 Kas", 83],
  ["24 Kas", 85],
  ["1 Ara", 88],
].map(([label, value], i, arr) => ({ label: String(label), fullLabel: `${label} haftası`, value: Number(value), current: i === arr.length - 1 }));

export function OrgOverview() {
  const { state } = useStore();
  const seats = seatUsage(state);
  const coaches = state.members.filter((m) => m.role === "coach");
  const activeStudents = state.orgStudents.filter((s) => s.status === "active").length;
  const perCoach = coaches
    .map((c) => ({ c, n: state.orgStudents.filter((s) => s.coachId === c.id && s.status !== "ended").length }))
    .sort((a, b) => b.n - a.n);
  const maxPer = Math.max(1, ...perCoach.map((x) => x.n));
  const limited = coaches.filter((c) => coachCapacity(state, c.id) !== null).length;
  const suspendedWithStudents = perCoach.filter((x) => x.c.status === "suspended" && x.n > 0);
  const noMfa = state.members.filter((m) => !m.mfa && m.role !== "staff");
  const pendingMembers = state.memberInvitations.filter((i) => i.status === "pending").length;
  const unassigned = unassignedStudents(state);

  return (
    <div>
      <PageHeader title="Genel bakış" description={`${state.orgSettings.name} · Kurum paketi (örnek). Öğrenci içeriği değil, toplu ve isimsiz göstergeler.`} />

      <div className="space-y-3">
        {seats.pendingSeat > 0 ? (
          <Banner
            tone="warning"
            title={seats.free ? `${seats.pendingSeat} öğrenci koltuk bekliyor` : `Koltukların tamamı dolu (${seats.used}/${seats.total})`}
            action={
              <Button asChild size="sm" variant="secondary">
                <Link href="/kurum/faturalama#koltuklar">Koltukları yönet</Link>
              </Button>
            }
          >
            {seats.free
              ? `${seats.free} koltuk boş (${seats.used}/${seats.total}). Prototipte boşalan koltuk bekleyen öğrenciye kendiliğinden verilmez; koltuk ekleyince sırayla etkinleşirler.`
              : `${seats.pendingSeat} öğrenci daveti kabul etti ve koltuk bekliyor. Mevcut ilişkiler etkilenmez.`}{" "}
            <OpenDecision code="Q-07" note="pending_seat durumunda en fazla ne kadar beklenebileceği açık." />
          </Banner>
        ) : null}
        {unassigned.length ? (
          <Banner
            tone="info"
            title={`${unassigned.length} öğrenci koç ataması bekliyor`}
            action={
              <Button asChild size="sm" variant="secondary">
                <Link href="/kurum/koclar#atanmamis">Koç ata</Link>
              </Button>
            }
          >
            Kuruma katıldılar ve koltuk kullanıyorlar; koç atanana kadar plan alamazlar.
          </Banner>
        ) : null}
        {suspendedWithStudents.map(({ c, n }) => (
          <Banner
            key={c.id}
            tone="danger"
            title={`${c.name} askıda — ${n} öğrencinin koçu yok`}
            action={
              <Button asChild size="sm" variant="secondary">
                <Link href="/kurum/iliskiler#devir">Devret</Link>
              </Button>
            }
          >
            Öğrenciler kendi verilerine erişmeye devam eder; yeni plan atanamaz.
          </Banner>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<GraduationCap />} label="Etkin öğrenci" value={formatInt(activeStudents)} sub={`${seats.pendingSeat + seats.pendingGuardian} bekleyen ilişki`} href="/kurum/ogrenciler" />
        <Kpi
          icon={<Armchair />}
          label="Koltuk kullanımı"
          value={`${seats.used}/${seats.total}`}
          sub={<ProgressBar value={seats.used} max={seats.total} label="Koltuk kullanımı" tone={seats.free === 0 ? "warning" : "primary"} size="xs" className="mt-1" />}
          href="/kurum/faturalama#koltuklar"
        />
        <Kpi icon={<Users />} label="Koç" value={String(coaches.filter((c) => c.status === "active").length)} sub={pendingMembers ? `${pendingMembers} üye daveti bekliyor` : "Bekleyen davet yok"} href="/kurum/koclar" />
        <Kpi icon={<Hourglass />} label="Veli onayı bekleyen" value={String(seats.pendingGuardian)} sub="Koltuk tüketmez" href="/kurum/iliskiler" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Koç başına öğrenci" description="Etkin ve bekleyen ilişkiler" action={<Link href="/kurum/iliskiler" className="text-sm font-medium text-link hover:underline">İlişkiler</Link>} />
          <CardBody>
            <ul className="space-y-3">
              {perCoach.map(({ c, n }) => (
                <li key={c.id} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate text-fg">
                    {c.name}
                    {c.status === "suspended" ? <span className="sr-only"> (askıda)</span> : null}
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-subtle" aria-hidden>
                    <span className={c.status === "suspended" ? "block h-full rounded-full bg-chart-neutral" : "block h-full rounded-full bg-chart-1"} style={{ width: `${(n / maxPer) * 100}%` }} />
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="num w-6 text-right font-medium text-fg">{n}</span>
                    {c.status === "suspended" ? (
                      <Badge tone="danger" size="sm">
                        Askıda
                      </Badge>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-meta text-fg-muted">{limited ? `${coaches.length} koçun ${limited} tanesi için öğrenci sınırı belirlendi.` : "Hiçbir koç için öğrenci sınırı belirlenmedi."}</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Kurum geneli eğilimler" description="Toplu ve isimsiz; son 8 hafta" />
          <CardBody className="space-y-6">
            <div>
              <h3 className="mb-2 text-meta font-medium text-fg-secondary">Planlanan görevlerin tamamlanma oranı</h3>
              <ColumnBars data={WEEKLY_COMPLETION} max={100} format="percent" valueHeader="Tamamlanma oranı" caption="Kurum geneli haftalık görev tamamlanma oranı, son 8 hafta" />
            </div>
            <div>
              <h3 className="mb-2 text-meta font-medium text-fg-secondary">Haftada en az bir görev işaretleyen öğrenci</h3>
              <ColumnBars data={WEEKLY_ACTIVE} unit="" valueHeader="Öğrenci sayısı" caption="Haftada en az bir görev işaretleyen öğrenci sayısı, son 8 hafta" />
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Güvenlik" icon={<ShieldAlert />} />
          <CardBody>
            {noMfa.length ? (
              <ul className="space-y-2 text-sm">
                {noMfa.map((m) => (
                  <li key={m.id} className="flex items-start justify-between gap-3">
                    <span>
                      <span className="font-medium text-fg">{m.name}</span>
                      <span className="block text-meta text-fg-muted">İki aşamalı doğrulama kurulmadı — {ROLE_LABEL[m.role].toLocaleLowerCase("tr")} rolüne giriş yapamaz.</span>
                    </span>
                    <Badge tone="warning" size="sm">
                      Eksik
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-secondary">Tüm zorunlu rollerde iki aşamalı doğrulama açık.</p>
            )}
            <Link href="/kurum/uyeler" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">
              Üyelere git <ArrowRight className="size-4" aria-hidden />
            </Link>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Son olaylar" action={<Link href="/kurum/denetim" className="text-sm font-medium text-link hover:underline">Denetim kaydı</Link>} />
          <CardBody>
            <ul className="divide-y divide-line-subtle">
              {auditOf(state, ORG_KAVSAK.id).slice(0, 5).map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="min-w-0">
                    <span className="block text-sm text-fg">{e.action}</span>
                    <span className="block truncate text-meta text-fg-muted">
                      {e.actor} · {e.target}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-xs text-fg-muted">
                    {relativeTime(e.at)}
                    <span className="block">{AUDIT_CATEGORY_LABEL[e.category]}</span>
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>

      <p className="mt-6 text-meta text-fg-muted">
        Kurum yöneticisi öğrencilerin mesajlarını, gün sonu notlarını ve yapay zekâ konuşmalarını görmez. Öğrenci listesinde görünen alanlar kurumun görünürlük ayarına bağlıdır. <OpenDecision code="Q-08" note="Görünürlük ayarının varsayılanı ve meta veri alanlarının listesi açık karar." />
      </p>
    </div>
  );
}

function Kpi({ icon, label, value, sub, href }: { icon: ReactNode; label: string; value: string; sub: ReactNode; href: string }) {
  return (
    <Link href={href} className="group rounded-card border border-line-subtle bg-surface p-4 shadow-card transition-colors hover:border-line focus-visible:outline-2">
      <span className="flex items-center gap-2 text-meta font-medium text-fg-secondary">
        <span className="[&_svg]:size-4 [&_svg]:text-fg-muted" aria-hidden>
          {icon}
        </span>
        {label}
      </span>
      <span className="num mt-2 block text-2xl font-semibold tracking-tight text-fg">{value}</span>
      <div className="mt-1 text-meta text-fg-muted">{sub}</div>
    </Link>
  );
}
