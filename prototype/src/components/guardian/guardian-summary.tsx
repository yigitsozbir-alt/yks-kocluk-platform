"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Check, ClipboardCheck, Eye, EyeOff, Link2, ShieldQuestion } from "lucide-react";
import { useStore } from "@/state/store";
import { COACHES, ELIF, ELIF_WEEK_HISTORY, GUARDIAN_AYSE } from "@/data/elif";
import { totalNet } from "@/data/exam-defs";
import { CURRENT_WEEK, countedTasks, examsOf, pastWeeks, pendingApprovals, tasksInWeek, weekProgress } from "@/state/selectors";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { ColumnBars, type ColumnDatum } from "@/components/charts/column-bars";
import { NetTrendChart } from "@/components/charts/net-trend";
import { WeekBars, buildDayBars } from "@/components/charts/week-bars";
import { OpenDecision } from "@/components/domain/open-decision";
import { DEMO_TODAY } from "@/lib/dates";
import { formatDayMonth, formatDayMonthShort, formatNet, formatPercent } from "@/lib/format";
import { REL_STATUS } from "@/components/org/shared";
import { relativeTime } from "@/lib/dates";
import { NoAccessControlNote } from "./shared";

const NEVER = ["Koç ile Elif arasındaki mesajlar", "Gün sonu notları ve yansıtmalar", "Koç notları", "Yapay zekâ konuşmaları", "Başka öğrencilerle kıyaslama veya sıralama"];
const SEE_L1 = ["Haftalık toplam görev tamamlama oranı", "Koçluk ilişkileri: kurum, koç ve durum", "Sizden istenen onaylar", "Ödeyicisi olduğunuz abonelikler"];
const SEE_L2 = ["Günlük ilerleme (görev sayıları)", "TYT toplam netleri (Elif paylaşırsa)"];

export function GuardianSummary() {
  const { state, dispatch } = useStore();
  const level = state.guardianLevelPreview;
  const pending = pendingApprovals(state);
  const rels = state.relationships.filter((r) => r.studentId === "elif");
  const started = rels.filter((r) => !r.neverStarted).length;

  const weekTasks = countedTasks(state, tasksInWeek(state, "elif", CURRENT_WEEK));
  const thisWeek = weekProgress(weekTasks).ratio;
  const history = useMemo(() => pastWeeks(state, "elif", ELIF_WEEK_HISTORY.slice(-4)), [state]);
  const lastWeek = history.at(-1)!.completion;
  const weeks: ColumnDatum[] = useMemo(() => {
    const past = history.map((w) => ({ label: formatDayMonthShort(w.weekStart), fullLabel: `${formatDayMonth(w.weekStart)} haftası`, value: Math.round(w.completion * 100) }));
    // Günü gelen görev yoksa bu haftanın sütunu çizilmez.
    if (thisWeek === null) return past;
    return [...past, { label: formatDayMonthShort(CURRENT_WEEK), fullLabel: `${formatDayMonth(CURRENT_WEEK)} haftası (şu ana kadar)`, value: thisWeek * 100, current: true }];
  }, [history, thisWeek]);
  const days = buildDayBars(weekTasks, CURRENT_WEEK, DEMO_TODAY);
  const tyt = examsOf(state, "elif", "TYT").slice(-8);
  const trend = tyt.map((e) => ({ key: e.id, label: formatDayMonthShort(e.date), value: totalNet(e.sections), detail: e.name }));

  return (
    <div>
      <PageHeader title="Özet" description={`${ELIF.name} ile ilgili görebildiğiniz bilgiler. Kapsamı, bağınızın seviyesi ve ${ELIF.name.split(" ")[0]}'in paylaşım tercihleri birlikte belirler.`} />

      <NoAccessControlNote className="mb-5" />

      {/* Durum özeti */}
      <section aria-label="Durum özeti" className="mb-6 overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <Avatar name={ELIF.name} size="md" tone="student" />
            <div>
              <p className="font-semibold text-fg">{ELIF.name}</p>
              <p className="text-meta text-fg-muted">
                Bağınız: {GUARDIAN_AYSE.relation} · {formatDayMonth(GUARDIAN_AYSE.since)} tarihinden beri
              </p>
            </div>
          </div>
          <Segmented
            label="Görünüm seviyesi"
            size="sm"
            value={level}
            onValueChange={(v) => dispatch({ type: "guardian/levelPreview", level: v })}
            options={[
              { value: "L1", label: "Şu anki" },
              { value: "L2", label: "Desteklenmiş (önizleme)" },
            ]}
          />
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-line-subtle bg-line-subtle sm:grid-cols-4">
          <Stat label="Bu hafta tamamlama" value={thisWeek !== null ? formatPercent(thisWeek) : "—"} sub={thisWeek !== null ? "şu ana kadar" : "günü gelen görev yok"} />
          <Stat label="Geçen hafta" value={formatPercent(lastWeek)} />
          <Stat label="Bekleyen onay" value={String(pending.length)} sub={pending.length ? "yanıtınızı bekliyor" : "yok"} warn={pending.length > 0} />
          <Stat label="Etkin koçluk" value={String(rels.filter((r) => r.status === "active").length)} sub={started > 1 ? `${started} ilişkiden` : undefined} />
        </dl>
      </section>

      {pending.length ? (
        <Card className="mb-6 border-warning-line">
          <CardHeader title="Onayınızı bekleyenler" icon={<ClipboardCheck />} description="Her isteği ayrı ayrı onaylayabilir veya reddedebilirsiniz. Onay vermezseniz hiçbir şey değişmez." />
          <ul className="divide-y divide-line-subtle border-t border-line-subtle">
            {pending.map((a) => (
              <li key={a.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-fg">{a.title}</p>
                  <p className="text-meta text-fg-secondary">{a.detail}</p>
                  <p className="mt-0.5 text-xs text-fg-muted">İstendi: {relativeTime(a.requestedAt)}</p>
                </div>
                <Button asChild size="sm" variant="secondary" className="self-start sm:self-center">
                  <Link href="/veli/onaylar">
                    İncele<span className="sr-only">: {a.title}</span> <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {level === "L2" ? (
        <Banner tone="prototype" title="Önizleme" className="mb-5">
          Bağınız “desteklenmiş” seviyede olsaydı göreceğiniz ek bilgiler. Bu bilgiler yalnızca {ELIF.name.split(" ")[0]}’in sizinle paylaşmayı seçtiği alanlarla sınırlıdır.
        </Banner>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Haftalık özet" description="Toplu durum: planlanan görevlerin tamamlanma oranı" />
            <CardBody>
              <p className="text-sm text-fg-secondary">
                Bu hafta şu ana kadar <strong className="num text-lg font-semibold text-fg">{thisWeek !== null ? formatPercent(thisWeek) : "—"}</strong>
                <span className="text-fg-muted"> · geçen hafta {formatPercent(lastWeek)}</span>
              </p>
              <div className="mt-4">
                <ColumnBars data={weeks} max={100} format="percent" valueHeader="Tamamlanma oranı" caption={`Son ${weeks.length} haftanın görev tamamlanma oranı`} />
              </div>
              <p className="mt-4 text-meta text-fg-muted">
                Haftalık özetin tam içeriği henüz kesin değil. <OpenDecision code="Q-19" note="L1 velinin göreceği haftalık özetin içeriği açık karar (SECURITY §7.6)." />
              </p>
            </CardBody>
          </Card>

          {level === "L2" ? (
            <>
              <Card>
                <CardHeader title="Günlük ilerleme" description="Bu hafta, gün gün" action={<Badge tone="outline">Önizleme</Badge>} />
                <CardBody>
                  <WeekBars days={days} caption="Bu haftanın günlük planlanan ve tamamlanan görev sayıları" />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="TYT deneme netleri" description={`Son ${trend.length} deneme`} action={<Badge tone="outline">Önizleme</Badge>} />
                <CardBody>
                  {trend.length ? (
                    <NetTrendChart data={trend} height={200} label={`TYT toplam net eğilimi: ${trend.map((d) => `${d.label} ${formatNet(d.value)}`).join("; ")}`} />
                  ) : (
                    <p className="text-sm text-fg-muted">Henüz tam deneme yok.</p>
                  )}
                  <p className="mt-3 text-meta text-fg-muted">Sıralama veya başka öğrencilerle kıyaslama gösterilmez.</p>
                </CardBody>
              </Card>
            </>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Koçluk ilişkileri" icon={<Link2 />} />
            <CardBody>
              <ul className="space-y-3">
                {rels.map((r) => {
                  const c = COACHES[r.coachId];
                  return (
                    <li key={r.id} className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block text-sm font-medium text-fg">{c?.orgName ?? "—"}</span>
                        <span className="block text-meta text-fg-muted">Koç: {c?.name ?? "—"}</span>
                      </span>
                      <Badge tone={REL_STATUS[r.status].tone} size="sm">
                        {r.neverStarted ? "Başlamadı" : REL_STATUS[r.status].label}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Görebildikleriniz ve göremedikleriniz" icon={<Eye />} level={2} />
            <CardBody className="space-y-4 text-sm">
              <div>
                <h3 className="mb-1.5 text-meta font-medium text-fg-secondary">Görebildikleriniz</h3>
                <ul className="space-y-1.5">
                  {SEE_L1.map((t) => (
                    <li key={t} className="flex gap-2 text-fg">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      {t}
                    </li>
                  ))}
                  {SEE_L2.map((t) => (
                    <li key={t} className={level === "L2" ? "flex gap-2 text-fg" : "flex gap-2 text-fg-muted"}>
                      {level === "L2" ? <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />}
                      <span>
                        {t}
                        <span className="text-fg-muted"> · {level === "L2" ? "desteklenmiş seviyede" : "yalnızca desteklenmiş seviyede"}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-1.5 text-meta font-medium text-fg-secondary">Hiçbir seviyede göremedikleriniz</h3>
                <ul className="space-y-1.5">
                  {NEVER.map((t) => (
                    <li key={t} className="flex gap-2 text-fg-secondary">
                      <EyeOff className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-meta text-fg-muted">Bu sınırlar {ELIF.name.split(" ")[0]}’in mahremiyetini korur ve sizin onayınızla da değişmez.</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Bağ seviyesi" icon={<ShieldQuestion />} />
            <CardBody className="space-y-3 text-sm">
              <p>
                <Badge tone="guardian">Beyan edilmiş bağ</Badge>
              </p>
              <p className="text-fg-secondary">Bağınız siz ve {ELIF.name.split(" ")[0]} tarafından onaylandı. Bu seviyede ilişki onayları ve paylaşım genişletme onayları verebilir, rızanızı geri çekebilirsiniz.</p>
              <details className="group rounded-lg border border-line-subtle px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium text-fg">Desteklenmiş seviye nasıl olur?</summary>
                <div className="mt-2 space-y-2 text-meta text-fg-secondary">
                  <p>Bağımsız destek kanıtlarıyla (ör. kendi kartınızla küçük bir doğrulama ödemesi, telefon doğrulaması) yükseltilebilir. Bu kanıtların hiçbiri yasal velayeti kanıtlamaz; yalnızca sahte bağ kurmayı zorlaştırır.</p>
                  <p>
                    Hangi kanıt birleşiminin yeterli sayılacağı henüz kesin değil. <OpenDecision code="Q-19" note="L2 için gereken kanıt birleşimi açık karar (öneri: bir orta veya iki bağımsız zayıf kanıt)." />
                  </p>
                </div>
              </details>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Onay geçmişiniz" icon={<ClipboardCheck />} />
            <CardBody>
              <ul className="space-y-2 text-sm">
                {state.approvals
                  .filter((a) => a.status !== "pending")
                  .map((a) => (
                    <li key={a.id} className="flex items-start justify-between gap-3">
                      <span className="text-fg">{a.title}</span>
                      <Badge tone={a.status === "approved" ? "success" : "neutral"} size="sm">
                        {a.status === "approved" ? "Onaylandı" : a.status === "withdrawn" ? "Öğrenci geri çekti" : "Reddedildi"}
                      </Badge>
                    </li>
                  ))}
              </ul>
              <Link href="/veli/onaylar" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">
                Tüm onaylar <ArrowRight className="size-4" aria-hidden />
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-meta text-fg-muted">{label}</dt>
      <dd className="mt-0.5">
        <span className={`num block text-xl font-semibold ${warn ? "text-warning" : "text-fg"}`}>{value}</span>
        {sub ? <span className="block text-xs text-fg-muted">{sub}</span> : null}
      </dd>
    </div>
  );
}
