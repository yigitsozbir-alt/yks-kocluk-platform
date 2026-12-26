"use client";

import { useState } from "react";
import { Armchair, CreditCard, FileText, Minus, Plus, Receipt } from "lucide-react";
import { useStore } from "@/state/store";
import { BILLING_HISTORY } from "@/data/org";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { ProgressBar } from "@/components/ui/progress";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { formatDayMonth } from "@/lib/format";
import { ReauthNote, seatUsage } from "./shared";

export function OrgBillingView() {
  const { state } = useStore();
  const seats = seatUsage(state);
  const [open, setOpen] = useState(false);
  const studentPays = state.orgStudents.filter((s) => s.billing === "student_pays" && s.status !== "ended").length;

  return (
    <div>
      <PageHeader title="Faturalama" description="Paket, koltuklar ve fatura geçmişi. Fiyatlar henüz belirlenmediği için tutar gösterilmez." />
      <Banner tone="prototype" title="Ödeme altyapısı bağlı değil" className="mb-6">
        Bu ekranda gerçek ödeme alınmaz, kart bilgisi istenmez ve fatura kesilmez. Tutarlar fiyatlandırma kararı verildikten sonra eklenecek. <OpenDecision code="BM-Q2" note="Paket yapısı ve fiyatlar açık karar." />
      </Banner>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card id="koltuklar">
          <CardHeader title="Kurum paketi" icon={<Armchair />} description="Koltuk bazlı: her etkin, kurumun ödediği koçluk ilişkisi bir koltuk kullanır." action={<Badge tone="org">Etkin (örnek)</Badge>} />
          <CardBody className="space-y-5">
            <ProgressBar value={seats.used} max={seats.total} label="Koltuk kullanımı" showLabel valueText={`${seats.used} / ${seats.total}`} tone={seats.free === 0 ? "warning" : "primary"} size="md" />
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <Stat label="Kullanılan" value={seats.used} />
              <Stat label="Boş" value={seats.free} />
              <Stat label="Koltuk bekleyen" value={seats.pendingSeat} />
              <Stat label="Veli onayı bekleyen" value={seats.pendingGuardian} hint="Koltuk tüketmez" />
            </dl>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => setOpen(true)}>Koltuk sayısını değiştir</Button>
              <p className="text-meta text-fg-muted">Yenileme tarihi: 1 Ocak 2027 (örnek)</p>
            </div>
            <p className="text-meta text-fg-muted">
              {studentPays} ilişkide ödemeyi öğrenci veya veli yapıyor; bu ilişkilerin koltuk tüketip tüketmeyeceği belirlenmedi. <OpenDecision code="BM-Q1" note="student_pays ve platform dışı ödeme modlarının koltuk tüketimi açık karar." />
            </p>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Ödeme yöntemi" icon={<CreditCard />} />
            <CardBody>
              <p className="text-sm text-fg-secondary">Ödeme kuruluşu seçilmedi. Kart bilgileri platformda saklanmayacak; ödeme kuruluşunun güvenli sayfasında girilecek.</p>
              <p className="mt-3 text-meta text-fg-muted">
                <OpenDecision code="PSP" note="Ödeme kuruluşu (PSP) henüz seçilmedi." />
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Fatura bilgileri" icon={<FileText />} />
            <CardBody className="text-sm">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                <dt className="text-fg-muted">Unvan</dt>
                <dd className="text-fg">Kavşak Eğitim (örnek)</dd>
                <dt className="text-fg-muted">Vergi no</dt>
                <dd className="num text-fg">••••••4821</dd>
                <dt className="text-fg-muted">e-Belge</dt>
                <dd className="text-fg-secondary">Entegratör seçilmedi</dd>
              </dl>
            </CardBody>
          </Card>
        </div>
      </div>

      <section aria-labelledby="fatura-gecmisi" className="mt-8">
        <h2 id="fatura-gecmisi" className="mb-3 flex items-center gap-2 text-body font-semibold text-fg">
          <Receipt className="size-4 text-fg-muted" aria-hidden /> Fatura geçmişi
        </h2>
        <div className="overflow-hidden rounded-card border border-line-subtle bg-surface">
          <Table label="Fatura geçmişi">
            <thead>
              <tr>
                <Th>Dönem</Th>
                <Th align="right">Koltuk</Th>
                <Th>Durum</Th>
                <Th>Düzenlenme</Th>
                <Th align="right">Tutar</Th>
              </tr>
            </thead>
            <tbody>
              {BILLING_HISTORY.map((b) => (
                <Tr key={b.id}>
                  <Td className="font-medium">{b.period}</Td>
                  <Td align="right" className="num">
                    {b.seats}
                  </Td>
                  <Td>
                    <Badge tone={b.status.startsWith("Ödendi") ? "success" : b.status.startsWith("Pilot") ? "info" : "neutral"} size="sm">
                      {b.status}
                    </Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-meta text-fg-secondary">{formatDayMonth(b.issuedAt)}</Td>
                  <Td align="right" className="text-meta text-fg-muted">
                    Belirlenmedi
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </section>
      {open ? <SeatDialog onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div>
      <dt className="text-meta text-fg-muted">{label}</dt>
      <dd className="num text-xl font-semibold text-fg">
        {value}
        {hint ? <span className="block text-xs font-normal text-fg-muted">{hint}</span> : null}
      </dd>
    </div>
  );
}

function SeatDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const seats = seatUsage(state);
  const [n, setN] = useState(seats.total);
  const min = seats.used;
  const activates = Math.min(seats.pendingSeat, Math.max(0, n - seats.used));
  const decreasing = n < seats.total;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title="Koltuk sayısını değiştir"
        description="Artış hemen geçerli olur; azaltma dönem sonunda uygulanır."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              disabled={n === seats.total}
              onClick={() => {
                dispatch({ type: "orgSettings/patch", patch: { seats: n } });
                toast({
                  title: `Koltuk sayısı ${n} (prototip)`,
                  description: activates ? `${activates} bekleyen ilişki etkinleşti. Ödeme alınmadı.` : "Ödeme alınmadı.",
                  tone: "success",
                });
                onClose();
              }}
            >
              Onayla
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-4 py-2">
            <IconButton variant="outline" size="lg" icon={<Minus />} label="Bir koltuk azalt" disabled={n <= min} onClick={() => setN((x) => Math.max(min, x - 1))} />
            <output className="num w-20 text-center text-3xl font-semibold text-fg" aria-live="polite" aria-label={`${n} koltuk`}>
              {n}
            </output>
            <IconButton variant="outline" size="lg" icon={<Plus />} label="Bir koltuk ekle" onClick={() => setN((x) => x + 1)} />
          </div>
          <p className="text-center text-meta text-fg-muted">En az {min}: kullanılan koltuk sayısının altına inilemez.</p>
          {activates > 0 && n !== seats.total ? <p className="rounded-lg bg-success-bg px-3 py-2 text-meta text-success">{activates} koltuk bekleyen ilişki hemen etkinleşir.</p> : null}
          {decreasing ? <p className="rounded-lg bg-subtle px-3 py-2 text-meta text-fg-secondary">Azaltma bir sonraki dönem başında geçerli olur (prototipte hemen uygulanır).</p> : null}
          <p className="text-meta text-fg-muted">
            Ücret ve kıst (proration) hesabı fiyatlar belirlenince burada gösterilecek. <OpenDecision code="BM-Q2" note="Fiyatlar ve kıst hesabı açık karar." />
          </p>
          <ReauthNote />
        </div>
      </DialogContent>
    </Dialog>
  );
}
