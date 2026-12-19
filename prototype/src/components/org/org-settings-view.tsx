"use client";

import { useState } from "react";
import { AlertTriangle, Bot, Building2, Eye, Save, ShieldCheck, Share2 } from "lucide-react";
import { useStore, type OrgSettings } from "@/state/store";
import { SCOPE_META, SCOPE_ORDER } from "@/data/scopes";
import type { ScopeKey } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { RadioCards } from "@/components/ui/radio-cards";
import { SwitchField } from "@/components/ui/switch";
import { ALT_EYLEM, useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { cn } from "@/lib/cn";
import { ReauthNote } from "./shared";

const OPTIONAL = SCOPE_ORDER.filter((k) => !SCOPE_META[k].required && !SCOPE_META[k].unavailable);

export function OrgSettingsView() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const s = state.orgSettings;
  const [draft, setDraft] = useState<OrgSettings>(s);
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [closeOpen, setCloseOpen] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(s);

  const set = <K extends keyof OrgSettings>(k: K, v: OrgSettings[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const toggleScope = (k: ScopeKey, on: boolean) => set("defaultScopes", on ? [...draft.defaultScopes, k] : draft.defaultScopes.filter((x) => x !== k));

  const save = () => {
    if (draft.name.trim().length < 2) return setNameErr("Kurum adı en az 2 karakter olmalı.");
    const patch: Partial<OrgSettings> = {};
    (Object.keys(draft) as (keyof OrgSettings)[]).forEach((k) => {
      if (JSON.stringify(draft[k]) !== JSON.stringify(s[k])) Object.assign(patch, { [k]: draft[k] });
    });
    dispatch({ type: "orgSettings/patch", patch: { ...patch, name: draft.name.trim() } });
    toast({ title: "Ayarlar kaydedildi", description: "Değişiklik denetim kaydına yazıldı (prototip).", tone: "success" });
  };

  return (
    <div className="pb-20 md:pb-0">
      <PageHeader title="Ayarlar" description="Kurum genelindeki varsayılanlar ve güvenlik kuralları. Değişiklikler denetim kaydına yazılır." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Kurum bilgisi" icon={<Building2 />} />
          <CardBody>
            <Field label="Kurum adı" required error={nameErr ?? undefined} hint="Öğrenciler ve veliler bu adı görür.">
              {(a) => (
                <Input
                  {...a}
                  value={draft.name}
                  maxLength={60}
                  onChange={(e) => {
                    set("name", e.target.value);
                    setNameErr(null);
                  }}
                />
              )}
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Güvenlik" icon={<ShieldCheck />} />
          <CardBody className="space-y-4">
            <SwitchField label="Sahip, yönetici ve koçlar için iki aşamalı doğrulama" description="Bu roller için her zaman zorunludur; kapatılamaz." checked disabled onCheckedChange={() => undefined} />
            <SwitchField
              label="Personel için iki aşamalı doğrulamayı zorunlu kıl"
              description="Personel rolünün varsayılan kuralı henüz belirlenmedi."
              checked={draft.requireStaffMfa}
              onCheckedChange={(v) => set("requireStaffMfa", v)}
              meta={<OpenDecision code="S-Q14" note="Kurum personeli rolü için MFA zorunluluğu açık karar." />}
            />
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Davetlerde önerilen paylaşımlar" icon={<Share2 />} description="Koçlar öğrenci davet ederken bu kapsamlar önceden işaretli gelir. Son kararı her zaman öğrenci verir ve istediği an değiştirebilir." />
          <CardBody>
            <div className="grid gap-3 sm:grid-cols-2">
              <Checkbox checked disabled onCheckedChange={() => undefined} label={`${SCOPE_META["profile.basic"].label} (zorunlu)`} description={SCOPE_META["profile.basic"].coach} />
              {OPTIONAL.map((k) => (
                <Checkbox key={k} checked={draft.defaultScopes.includes(k)} onCheckedChange={(v) => toggleScope(k, v)} label={SCOPE_META[k].label} description={SCOPE_META[k].coach} />
              ))}
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Yöneticilerin öğrenci görünürlüğü" icon={<Eye />} description="Sahip ve yöneticiler ilişki bilgilerini her durumda görür; devir ve sonlandırma için gerekir." />
          <CardBody className="space-y-3">
            <RadioCards
              label="Yönetici görünürlüğü"
              value={draft.adminVisibility}
              onValueChange={(v) => set("adminVisibility", v)}
              options={[
                { value: "assigned_only", label: "Yalnızca ilişki bilgileri", description: "Yöneticiler öğrenci verisini görmez; yalnızca kendilerine atanmış öğrencilerde koç olarak görür." },
                { value: "all", label: "Kapsam içindeki öğrenci verisi", description: "Yöneticiler, öğrencinin kuruma verdiği kapsamlar içinde plan ve deneme verisini görebilir." },
              ]}
            />
            <p className="text-meta text-fg-muted">
              Varsayılanın hangisi olacağı, “ilişki bilgileri”nin tam listesi, hassas kapsamların dahil olup olmadığı ve değişikliğin öğrenciye bildirilmesi henüz kesin değil. Hiçbir seçenekte koç–öğrenci mesajları görünmez.{" "}
              <OpenDecision code="Q-08" note="admin_student_visibility varsayılanı, meta veri listesi ve hassas kapsamlar açık karar." />
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Bildirimler" />
          <CardBody>
            <SwitchField label="Haftalık kurum özeti" description="Toplu ve isimsiz göstergeler, her pazartesi yöneticilere." checked={draft.weeklyDigest} onCheckedChange={(v) => set("weeklyDigest", v)} meta={<OpenDecision code="Bildirim" note="Bildirim kanalı (e-posta, push, WhatsApp/Telegram) henüz seçilmedi." />} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Koç asistanı" icon={<Bot />} />
          <CardBody>
            <SwitchField label="Kurumda koç asistanını aç" description="Yapay zekâ özellikleri üretimde kapalı; kapı ölçütleri karşılanınca açılabilir." checked={false} disabled onCheckedChange={() => undefined} meta={<OpenDecision code="AI kapısı" note="Üretime geçiş kapısı geçilmeden ai_enabled açılamaz." />} />
          </CardBody>
        </Card>

        <Card className="border-danger-line lg:col-span-2">
          <CardHeader title="Kurumu kapat" icon={<AlertTriangle />} description="Tüm ilişkiler biter. Öğrenciler hesaplarını ve tüm verilerini korur; kurum verisi saklama süresi sonunda silinir." />
          <CardBody>
            <Button variant="danger" onClick={() => setCloseOpen(true)}>
              Kurumu kapat…
            </Button>
          </CardBody>
        </Card>
      </div>

      <div
        {...ALT_EYLEM}
        className={cn(
          "inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-line-subtle bg-surface/95 px-4 py-3 backdrop-blur md:static md:mt-6 md:block md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none",
          dirty ? "fixed" : "hidden",
        )}
      >
        <div className="mx-auto flex max-w-page items-center justify-end gap-3">
          {dirty ? <span className="text-meta text-fg-secondary">Kaydedilmemiş değişiklik var</span> : null}
          <Button variant="secondary" disabled={!dirty} onClick={() => setDraft(s)}>
            Geri al
          </Button>
          <Button disabled={!dirty} onClick={save}>
            <Save aria-hidden /> Kaydet
          </Button>
        </div>
      </div>
      {closeOpen ? <CloseOrgDialog onClose={() => setCloseOpen(false)} /> : null}
    </div>
  );
}

function CloseOrgDialog({ onClose }: { onClose: () => void }) {
  const { state } = useStore();
  const toast = useToast();
  const [typed, setTyped] = useState("");
  const ok = typed.trim() === state.orgSettings.name;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title="Kurumu kapat"
        description="Bu işlem prototipte hiçbir şeyi kapatmaz."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              variant="danger"
              disabled={!ok}
              onClick={() => {
                toast({ title: "Prototip: kurum kapatılmadı", description: "Gerçek üründe önce dışa aktarma imkânı ve son onay adımı gelir.", tone: "info" });
                onClose();
              }}
            >
              Kapatmayı başlat
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm">
          <ul className="list-disc space-y-1.5 pl-5 text-fg-secondary">
            <li>Tüm koçluk ilişkileri sona erer; sohbetler salt okunur olur.</li>
            <li>Öğrenciler hesaplarını, planlarını ve denemelerini korur.</li>
            <li>Kurum notları ve şablonlar saklama süresi sonunda silinir; öncesinde dışa aktarabilirsiniz.</li>
            <li>Paylaşılan koç notlarına öğrencinin ne kadar erişeceği henüz kesin değil.</li>
          </ul>
          <p className="text-meta text-fg-muted">
            <OpenDecision code="Q-09" note="Kurum kapanınca paylaşılan koç notlarına öğrencinin erişim süresi açık karar." /> <OpenDecision code="Q-21" note="Kısıtlı modun süresi ve kurum kapanışının tetikleyicileri açık karar." />
          </p>
          <Field label={`Onaylamak için kurum adını yazın: ${state.orgSettings.name}`}>{(a) => <Input {...a} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />}</Field>
          <ReauthNote />
        </div>
      </DialogContent>
    </Dialog>
  );
}
