"use client";

import { useState } from "react";
import { Check, Clock, EyeOff, LifeBuoy, Mail, ShieldAlert, Unlink, X } from "lucide-react";
import { useStore } from "@/state/store";
import { pendingApprovals } from "@/state/selectors";
import { GUARDIAN_AYSE } from "@/data/elif";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardFooter, Section } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { formatDateLong, formatDayMonth, maskEmail } from "@/lib/format";

const CAN_SEE = ["Bağlı koçunun ve kurumunun adı, ilişki durumu", "Haftalık toplu özet (ör. plan tamamlama oranı)", "Kendi verdiği onayların geçmişi"];
const CANNOT_SEE = ["Koçunla mesajların", "Gün sonu enerji ve notların", "Yapay zekâ sohbetlerin", "Görev ayrıntıları ve deneme netleri (bu seviyede)"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function GuardiansView() {
  const { state } = useStore();
  const toast = useToast();
  const [linked, setLinked] = useState(true);
  const approvals = pendingApprovals(state);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Veliler" description="Velin, onay gerektiren işlemlerde karar verir ve sınırlı bir özet görür. Veli olmak tüm verilerine erişmek demek değildir." back={{ href: "/ogrenci/daha-fazla", label: "Daha fazla", mobileOnly: true }} />

      <div className="space-y-8">
        <Section title="Bağlı veli" id="bagli">
          {linked ? (
            <Card as="article">
              <CardBody className="space-y-5 pt-5">
                <div className="flex items-start gap-3">
                  <Avatar name={GUARDIAN_AYSE.name} size="lg" tone="guardian" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-fg">{GUARDIAN_AYSE.name}</h3>
                      <Badge tone="guardian" size="sm">
                        {GUARDIAN_AYSE.relation}
                      </Badge>
                    </div>
                    <p className="text-meta text-fg-muted">
                      {maskEmail(GUARDIAN_AYSE.email)} · {formatDateLong(GUARDIAN_AYSE.since)} tarihinden beri
                    </p>
                    <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-meta text-fg-secondary">
                      <Badge tone="outline" size="sm">
                        Beyan edilmiş bağ
                      </Badge>
                      İkiniz de onayladınız; bu, velayeti kanıtlamaz.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-meta font-medium text-fg-secondary">Görebildikleri</p>
                    <ul className="space-y-1.5 text-sm text-fg">
                      {CAN_SEE.map((t) => (
                        <li key={t} className="flex gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 text-meta font-medium text-fg-secondary">Göremedikleri</p>
                    <ul className="space-y-1.5 text-sm text-fg">
                      {CANNOT_SEE.map((t) => (
                        <li key={t} className="flex gap-2">
                          <EyeOff className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="text-meta leading-relaxed text-fg-muted">
                  Bağ “desteklenmiş” seviyeye çıkarsa velin, yalnızca senin açtığın paylaşımlar içinde ayrıntılı ilerlemeni ve deneme netlerini görebilir. <OpenDecision code="Q-19" note="Veli güvence seviyeleri: L1 özetinin içeriği, L2 için gereken kanıtlar ve hangi onayın hangi seviyeyi gerektirdiği açık karardır." />
                </p>
              </CardBody>
              <CardFooter className="flex-wrap">
                <SafetyDialog />
                <RemoveDialog
                  onConfirm={() => {
                    setLinked(false);
                    toast({ title: "Veli bağı kaldırıldı", description: "Prototip: yalnızca bu ekranda geçerli.", action: { label: "Geri al", onClick: () => setLinked(true) } });
                  }}
                />
              </CardFooter>
            </Card>
          ) : (
            <Banner tone="warning" title="Bağlı velin yok">
              18 yaşından küçük olduğun için koçluk ilişkisi başlatmak ya da paylaşımı genişletmek gibi bazı işlemler bir veli onayı olmadan tamamlanamaz.
            </Banner>
          )}
        </Section>

        {linked ? (
          <Section title="Velinden beklenen onaylar" id="onaylar" description="Senin başlattığın ve velinin kararını bekleyen işlemler.">
            {approvals.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line px-4 py-4 text-sm text-fg-muted">Bekleyen onay yok.</p>
            ) : (
              <ul className="divide-y divide-line-subtle rounded-card border border-line-subtle bg-surface">
                {approvals.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 px-4 py-3">
                    <Clock className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-fg">{a.title}</p>
                      <p className="text-meta text-fg-muted">{formatDayMonth(a.requestedAt)} tarihinde istendi · velinin kararı bekleniyor</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        ) : null}

        <InviteGuardian count={linked ? 1 : 0} />
      </div>
    </div>
  );
}

function RemoveDialog({ onConfirm }: { onConfirm: () => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="ml-auto text-danger hover:text-danger">
          <Unlink aria-hidden /> Bağı kaldır
        </Button>
      </DialogTrigger>
      <DialogContent
        size="sm"
        modalStrict
        title="Veli bağını kaldır"
        description={`${GUARDIAN_AYSE.name} bundan sonra hiçbir bilgini göremez ve senin adına onay veremez. Veli onayı gereken işlemler yeni bir veli bağı kurulana kadar bekler.`}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button variant="danger" onClick={onConfirm}>
                Bağı kaldır
              </Button>
            </DialogClose>
          </>
        }
      />
    </Dialog>
  );
}

function SafetyDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <ShieldAlert aria-hidden /> Bu kişi velim değil / güvende değilim
        </Button>
      </DialogTrigger>
      <DialogContent
        size="sm"
        title="Güvende hissetmiyorsan"
        description="Bu bildirim üretimde öncelikli bir inceleme yoluna gider ve bağ inceleme süresince askıya alınır."
        footer={
          <DialogClose asChild>
            <Button variant="secondary">Kapat</Button>
          </DialogClose>
        }
      >
        <div className="space-y-3 text-sm text-fg-secondary">
          <p className="flex gap-2">
            <LifeBuoy className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
            Acil bir tehlike varsa hemen <strong className="text-fg">112</strong>’yi ara.
          </p>
          <p>Bağı istediğin an “Bağı kaldır” ile kendin de kaldırabilirsin.</p>
          <Banner tone="prototype">Prototip: bu ekrandan hiçbir bildirim gönderilmez. İnceleme süreci ve bildirimin kime ulaşacağı üretim öncesi kesinleşecek.</Banner>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InviteGuardian({ count }: { count: number }) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [relation, setRelation] = useState("");
  const [errors, setErrors] = useState<{ email?: string; relation?: string }>({});
  const limitReached = count >= 2;
  return (
    <Section title="Veli davet et" id="davet" description="Velin bir davet bağlantısıyla hesap açar; bağ ikiniz de onaylayınca kurulur.">
      <form
        noValidate
        className="space-y-4 rounded-card border border-line-subtle bg-surface p-4 shadow-card sm:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const errs: typeof errors = {};
          if (!email.trim()) errs.email = "E-posta adresini gir.";
          else if (!EMAIL_RE.test(email.trim())) errs.email = "Geçerli bir e-posta adresi gir (ör. ad@example.com).";
          if (!relation) errs.relation = "Yakınlık derecesini seç.";
          setErrors(errs);
          if (Object.keys(errs).length) return;
          toast({ title: "Davet hazırlandı (prototip)", description: "Gerçek e-posta gönderilmedi.", tone: "success" });
          setEmail("");
          setRelation("");
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <Field label="Velinin e-postası" required error={errors.email}>
            {(a) => <Input {...a} type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} disabled={limitReached} placeholder="ad@example.com" />}
          </Field>
          <Field label="Yakınlık" required error={errors.relation}>
            {(a) => (
              <Select
                {...a}
                value={relation}
                onValueChange={setRelation}
                placeholder="Seç"
                disabled={limitReached}
                options={[
                  { value: "anne", label: "Anne" },
                  { value: "baba", label: "Baba" },
                  { value: "vasi", label: "Vasi" },
                  { value: "diger", label: "Diğer yasal temsilci" },
                ]}
              />
            )}
          </Field>
        </div>
        <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-meta text-fg-muted">
            Öğrenci başına en fazla 2 veli önerilir. <OpenDecision code="Q-19" note="Öğrenci başına veli ve veli başına bağ sınırı açık karardır (öneri: 2 ve 4)." />
          </p>
          <Button type="submit" variant="secondary" disabled={limitReached}>
            <Mail aria-hidden /> Davet gönder
          </Button>
        </div>
      </form>
      <p className="flex items-center gap-1.5 text-meta text-fg-muted">
        <X className="size-3.5" aria-hidden /> Koçun ve kurumun veli ekleyemez; yalnızca öneride bulunabilir.
      </p>
    </Section>
  );
}
