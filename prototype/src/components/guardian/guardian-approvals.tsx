"use client";

import { useState } from "react";
import { Check, ClipboardCheck, Undo2, X } from "lucide-react";
import { useStore } from "@/state/store";
import { COACHES, ELIF } from "@/data/elif";
import { SCOPE_META } from "@/data/scopes";
import type { GuardianApproval } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { NoAccessControlNote } from "./shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { addDays } from "@/lib/dates";
import { formatDateLong, formatDayMonth } from "@/lib/format";

const KIND_LABEL: Record<GuardianApproval["kind"], string> = {
  scope_expansion: "Paylaşım genişletme",
  relationship_activation: "Koçluk ilişkisi",
  subscription_purchase: "Abonelik",
  ai_enable: "Yapay zekâ",
};

const RESULT_LABEL: Record<GuardianApproval["status"], string> = {
  pending: "Bekliyor",
  approved: "Onayladınız",
  declined: "Reddettiniz",
  withdrawn: "Öğrenci geri çekti",
};

const first = ELIF.name.split(" ")[0];

export function GuardianApprovals() {
  const { state } = useStore();
  const pending = state.approvals.filter((a) => a.status === "pending");
  const done = state.approvals.filter((a) => a.status !== "pending");
  const [dlg, setDlg] = useState<{ kind: "approve" | "decline" | "withdraw"; ap: GuardianApproval } | null>(null);

  return (
    <div>
      <PageHeader title="Onaylar" description={`${first} reşit olmadığı için bazı işlemler sizin onayınızla etkinleşir. Her isteği ayrı ayrı onaylayabilir veya reddedebilirsiniz.`} />
      <NoAccessControlNote className="mb-5" />

      <section aria-labelledby="bekleyen" className="mb-8">
        <h2 id="bekleyen" className="mb-3 text-body font-semibold text-fg">
          Bekleyen ({pending.length})
        </h2>
        {pending.length ? (
          <div className="space-y-4">
            {pending.map((a) => (
              <PendingCard key={a.id} ap={a} onApprove={() => setDlg({ kind: "approve", ap: a })} onDecline={() => setDlg({ kind: "decline", ap: a })} />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState icon={<ClipboardCheck />} title="Bekleyen onay yok" description={`${first} sizden bir onay istediğinde burada görünür.`} compact />
          </Card>
        )}
      </section>

      <section aria-labelledby="gecmis">
        <h2 id="gecmis" className="mb-3 text-body font-semibold text-fg">
          Geçmiş
        </h2>
        <ul className="divide-y divide-line-subtle overflow-hidden rounded-card border border-line-subtle bg-surface">
          {done.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-fg">{a.title}</span>
                <span className="block text-meta text-fg-muted">
                  {KIND_LABEL[a.kind]} · {a.resolvedAt ? formatDayMonth(a.resolvedAt) : "—"}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <Badge tone={a.status === "approved" ? "success" : "neutral"} size="sm">
                  {RESULT_LABEL[a.status]}
                </Badge>
                {a.status === "approved" ? (
                  <Button size="sm" variant="ghost" onClick={() => setDlg({ kind: "withdraw", ap: a })}>
                    <Undo2 aria-hidden /> Rızayı geri çek
                  </Button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {dlg?.kind === "approve" ? <ApproveDialog ap={dlg.ap} onClose={() => setDlg(null)} /> : null}
      {dlg?.kind === "decline" ? <DeclineDialog ap={dlg.ap} onClose={() => setDlg(null)} /> : null}
      {dlg?.kind === "withdraw" ? <WithdrawDialog ap={dlg.ap} onClose={() => setDlg(null)} /> : null}
    </div>
  );
}

function PendingCard({ ap, onApprove, onDecline }: { ap: GuardianApproval; onApprove: () => void; onDecline: () => void }) {
  const { state } = useStore();
  const rel = state.relationships.find((r) => r.id === ap.relationshipId);
  const coach = rel ? COACHES[rel.coachId] : undefined;
  const scope = ap.scope ? SCOPE_META[ap.scope] : undefined;
  const deadline = addDays(ap.requestedAt.slice(0, 10), 7);
  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Badge tone="guardian" size="sm">
              {KIND_LABEL[ap.kind]}
            </Badge>
            <h3 className="mt-2 text-base font-semibold text-fg">{ap.title}</h3>
          </div>
          <span className="text-meta text-fg-muted">{formatDayMonth(ap.requestedAt)} tarihinde istendi</span>
        </div>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-meta text-fg-muted">Ne isteniyor</dt>
            <dd className="text-fg">{ap.detail}</dd>
          </div>
          <div>
            <dt className="text-meta text-fg-muted">Kim için</dt>
            <dd className="text-fg">{coach ? `${coach.name} · ${coach.orgName}` : "—"}</dd>
          </div>
          {scope ? (
            <div>
              <dt className="text-meta text-fg-muted">Hangi veri</dt>
              <dd className="text-fg">
                {scope.label}: {scope.coach}
              </dd>
            </div>
          ) : null}
          <div>
            <dt className="text-meta text-fg-muted">Son gün</dt>
            <dd className="text-fg">
              {formatDateLong(deadline)} <OpenDecision code="Q-22" note="Veli onay isteklerinin geçerlilik süresi açık karar; 7 gün örnek olarak gösterildi." />
            </dd>
          </div>
        </dl>
        <p className="rounded-lg bg-subtle px-3 py-2 text-meta text-fg-secondary">Bu isteği {first} kendisi başlattı. Onaylasanız da {first} bu paylaşımı istediği an kapatabilir.</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onDecline}>
            <X aria-hidden /> Reddet
          </Button>
          <Button onClick={onApprove}>
            <Check aria-hidden /> Onayla
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function ApproveDialog({ ap, onClose }: { ap: GuardianApproval; onClose: () => void }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [ack, setAck] = useState(false);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title="Onayı verin"
        description={ap.title}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              disabled={!ack}
              onClick={() => {
                dispatch({ type: "approval/resolve", id: ap.id, approve: true });
                toast({ title: "Onay verildi", description: `${first} ve koçu bilgilendirilir (prototip: bildirim gönderilmedi).`, tone: "success" });
                onClose();
              }}
            >
              Onaylıyorum
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm">
          <p className="text-fg-secondary">{ap.detail}</p>
          <Checkbox checked={ack} onCheckedChange={setAck} label="Ne paylaşılacağını okudum ve anladım." description="Rızanızı daha sonra “Geçmiş” bölümünden geri çekebilirsiniz." />
          <p className="text-meta text-fg-muted">
            Bu kapsamın bu bağ seviyesinde onaylanabilmesi reşit olmayanlar politikasına bağlıdır. <OpenDecision code="Q-04" note="Reşit olmayanlarda hangi işlemlerin hangi veli seviyesiyle onaylanabileceği (minor_policy) hukuk görüşüyle kesinleşecek." />
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeclineDialog({ ap, onClose }: { ap: GuardianApproval; onClose: () => void }) {
  const { dispatch } = useStore();
  const toast = useToast();
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title="İsteği reddet"
        description={ap.title}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                dispatch({ type: "approval/resolve", id: ap.id, approve: false });
                toast({ title: "İstek reddedildi", description: `${first}'e bildirilir (prototip: bildirim gönderilmedi).`, tone: "success" });
                onClose();
              }}
            >
              Reddet
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-secondary">
          {ap.kind === "relationship_activation"
            ? `Reddederseniz bu koçluk başlamaz; koç ${first}’in hiçbir verisini göremez. ${first}’in hesabı, planları ve denemeleri silinmez.`
            : `Reddetmeniz yalnızca bu isteği kapatır; ${first}’in mevcut paylaşımları ve koçluk ilişkisi değişmez. ${first} isterse daha sonra yeniden isteyebilir.`}
        </p>
      </DialogContent>
    </Dialog>
  );
}

function WithdrawDialog({ ap, onClose }: { ap: GuardianApproval; onClose: () => void }) {
  const toast = useToast();
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title="Rızayı geri çek"
        description={ap.title}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                toast({ title: "Prototip: rıza geri çekilmedi", description: "Gerçek üründe ilgili işlem durur ve öğrenciye bildirim gider.", tone: "info" });
                onClose();
              }}
            >
              Geri çek
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-fg-secondary">
          {ap.kind === "relationship_activation" ? (
            <p>Koçluk ilişkisi duraklatılır. {first}’in hesabı, planları ve denemeleri silinmez; koç bu süreçte yeni veri göremez.</p>
          ) : (
            <p>Bu onayla açılan paylaşım kapanır. {first}’in diğer paylaşımları değişmez.</p>
          )}
          <p className="text-meta text-fg-muted">
            Rızanın geri çekilmesinin ilişkiyi duraklatıp duraklatmayacağı veya bitireceği henüz kesin değil. <OpenDecision code="Q-22" note="Veli bağının ve rızanın yaşam döngüsü açık karar." />
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
