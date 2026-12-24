"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, Laptop, LogOut, Smartphone } from "lucide-react";
import { NAV, type Ctx } from "@/components/shell/nav-config";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { SwitchField } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { DataRightsList } from "./data-rights";
import { ThemeChoice } from "./theme-choice";
import { maskEmail } from "@/lib/format";

interface NotifyPref {
  id: string;
  label: string;
  description: string;
}

const NOTIFY: Record<Ctx, NotifyPref[]> = {
  student: [
    { id: "msg", label: "Yeni mesaj", description: "Koçun yazdığında" },
    { id: "plan", label: "Plan güncellendi", description: "Koçun yeni görev atadığında" },
    { id: "remind", label: "Gün sonu hatırlatması", description: "Saat 21:00’de, görevlerin bitmediyse" },
  ],
  coach: [
    { id: "msg", label: "Yeni mesaj", description: "Öğrencilerinden biri yazdığında" },
    { id: "invite", label: "Davet yanıtlandı", description: "Bir öğrenci davetini kabul ettiğinde veya reddettiğinde" },
    { id: "flags", label: "Haftalık dikkat özeti", description: "Pazartesi sabahı, dikkat işareti olan öğrenciler" },
  ],
  org: [
    { id: "seats", label: "Koltuk uyarısı", description: "Kullanım %90’ı geçtiğinde" },
    { id: "members", label: "Üyelik değişiklikleri", description: "Davet kabulü, rol değişikliği" },
  ],
  guardian: [
    { id: "approvals", label: "Onay istekleri", description: "Öğrenci yeni bir onay istediğinde" },
    { id: "summary", label: "Haftalık özet", description: "Pazar akşamı, sınırlı özet" },
  ],
};

/** Zorunluluk kayıt ekranıyla aynıdır (register.tsx, PRD FR-AUTH-04): koç ve kurum hesaplarında zorunlu. */
const MFA: Record<Ctx, { note: string; required: boolean }> = {
  student: { note: "Önerilir. Hesabına başka biri girmeye çalışırsa ek bir koruma katmanı ekler.", required: false },
  coach: { note: "Koç hesapları için zorunludur; öğrencilerinin verisini korur.", required: true },
  org: { note: "Yönetici rolleri için zorunludur.", required: true },
  guardian: { note: "Önerilir; desteklenmiş veli bağlarında zorunlu olması değerlendiriliyor.", required: false },
};

/** Tüm bağlamlarda ortak hesap ayarları. Güvenlik bölümleri yalnızca arayüz örneğidir; hiçbir koruma sağlamaz. */
export function AccountSettings({ ctx, backHref }: { ctx: Ctx; backHref?: string }) {
  const toast = useToast();
  const cfg = NAV[ctx];
  const formal = ctx === "guardian" || ctx === "org";
  const [prefs, setPrefs] = useState<Record<string, { email: boolean; push: boolean }>>(() =>
    Object.fromEntries(NOTIFY[ctx].map((n, i) => [n.id, { email: i === 0, push: true }])),
  );
  const [sessions, setSessions] = useState([
    { id: "s1", device: "Bu tarayıcı", detail: "Şu anda etkin", icon: Laptop, current: true },
    { id: "s2", device: "Telefon · mobil tarayıcı", detail: "2 gün önce", icon: Smartphone, current: false },
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={ctx === "coach" ? "Hesap ve güvenlik" : ctx === "org" ? "Hesabım" : "Hesap ayarları"}
        description={
          ctx === "org"
            ? "Kendi profiliniz, görünüm, bildirim ve oturum tercihleriniz. Kurum genelindeki ayarlar Ayarlar sayfasındadır."
            : formal
              ? "Profil, görünüm, bildirim ve oturum tercihleriniz."
              : "Profil, görünüm, bildirim ve oturum tercihlerin."
        }
        back={backHref ? { href: backHref, label: "Daha fazla", mobileOnly: true } : undefined}
      />
      <div className="space-y-5">
        <Banner tone="prototype" title="Prototip">
          Bu sayfadaki güvenlik ayarları gerçek değildir ve hiçbir koruma sağlamaz. Parola, oturum ve doğrulama akışları yalnızca arayüz örneğidir.
        </Banner>

        <Card>
          <CardHeader title="Profil" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Görünen ad">{(a) => <Input {...a} defaultValue={cfg.persona.name} />}</Field>
            <Field label="E-posta" hint="Değiştirmek için yeni adrese doğrulama kodu gönderilir.">
              {(a) => <Input {...a} value={maskEmail(cfg.persona.email)} readOnly className="bg-subtle" />}
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Görünüm" description={formal ? "Seçiminiz bu tarayıcıda hatırlanır." : "Seçimin bu tarayıcıda hatırlanır."} />
          <CardBody>
            <div className="max-w-md">
              <ThemeChoice />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Bildirimler"
            description={
              <>
                Uygulama bildirimleri ve kanal seçimi üretim öncesi kesinleşecek. <OpenDecision code="Bildirim" note="Web push, e-posta veya başka bir kanalın kullanımı ve ücretlendirmesi açık karardır." />
              </>
            }
          />
          <CardBody className="p-0! sm:p-0!">
            <div className="hidden grid-cols-[1fr_5rem_5rem] gap-2 border-y border-line-subtle bg-subtle px-5 py-2 text-xs font-medium text-fg-muted sm:grid" aria-hidden>
              <span>Olay</span>
              <span className="text-center">E-posta</span>
              <span className="text-center">Uygulama</span>
            </div>
            <ul className="divide-y divide-line-subtle border-t border-line-subtle sm:border-t-0">
              {NOTIFY[ctx].map((n) => (
                <li key={n.id} className="grid gap-3 px-4 py-3 sm:grid-cols-[1fr_5rem_5rem] sm:items-center sm:gap-2 sm:px-5">
                  <div>
                    <p className="text-sm font-medium text-fg">{n.label}</p>
                    <p className="text-meta text-fg-muted">{n.description}</p>
                  </div>
                  {(["email", "push"] as const).map((ch) => (
                    <div key={ch} className="flex items-center justify-between gap-2 sm:justify-center">
                      <span className="text-meta text-fg-secondary sm:hidden">{ch === "email" ? "E-posta" : "Uygulama"}</span>
                      <MiniSwitch
                        label={`${n.label}: ${ch === "email" ? "e-posta" : "uygulama bildirimi"}`}
                        checked={prefs[n.id]?.[ch] ?? false}
                        onChange={(v) => setPrefs((p) => ({ ...p, [n.id]: { email: p[n.id]?.email ?? false, push: p[n.id]?.push ?? false, [ch]: v } }))}
                      />
                    </div>
                  ))}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Güvenlik" />
          <CardBody className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-fg">Parola</p>
                <p className="text-meta text-fg-muted">Son değişiklik: 3 ay önce (örnek)</p>
              </div>
              <PasswordDialog />
            </div>
            <div className="border-t border-line-subtle pt-5">
              <SwitchField
                label="İki aşamalı doğrulama"
                description={MFA[ctx].note}
                checked={MFA[ctx].required}
                disabled={MFA[ctx].required}
                onCheckedChange={() => toast({ title: "Prototip", description: "İki aşamalı doğrulama kurulumu bu prototipte yoktur.", tone: "info" })}
                meta={MFA[ctx].required ? <Badge tone="success" size="sm">Açık (zorunlu)</Badge> : <Badge tone="neutral" size="sm">Kapalı</Badge>}
              />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Açık oturumlar" description={formal ? "Tanımadığınız bir oturumu kapatın ve parolanızı değiştirin." : "Tanımadığın bir oturumu kapat ve parolanı değiştir."} />
          <ul className="divide-y divide-line-subtle border-t border-line-subtle">
            {sessions.map((s) => {
              const Icon = s.icon;
              return (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <Icon className="size-5 shrink-0 text-fg-muted" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-fg">{s.device}</p>
                    <p className="text-meta text-fg-muted">{s.detail}</p>
                  </div>
                  {s.current ? (
                    <Badge tone="primary" size="sm">
                      Bu cihaz
                    </Badge>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSessions((x) => x.filter((y) => y.id !== s.id));
                        toast({ title: "Oturum kapatıldı (prototip)", tone: "success" });
                      }}
                    >
                      Oturumu kapat
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>

        {/* Denetim 5.3 ve 5.6: aydınlatma metni, veri indirme ve hesap silme dört rolün hepsinde aynı yerde durur. */}
        <Card id="gizlilik">
          <CardHeader
            title="Gizlilik ve veri"
            description={formal ? "Aydınlatma metni, kullanım koşulları, verilerinizi indirme ve hesabınızı silme." : "Aydınlatma metni, kullanım koşulları, verilerini indirme ve hesabını silme."}
          />
          <DataRightsList
            ctx={ctx}
            linkOnly={
              ctx === "student"
                ? { href: "/ogrenci/gizlilik#veri", title: "Veri indirme ve hesap silme", description: "Paylaşım ayarlarınla birlikte Gizlilik ve veri sayfasında.", label: "Gizlilik ve veri sayfasını aç" }
                : undefined
            }
          />
        </Card>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button asChild variant="outline">
            <Link href="/giris">
              <LogOut aria-hidden /> Çıkış yap
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function MiniSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-transparent bg-line-strong transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-checked:bg-primary"
    >
      <span className={`block size-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${checked ? "translate-x-[17px]" : "translate-x-px"}`} aria-hidden />
    </button>
  );
}

function PasswordDialog() {
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [err, setErr] = useState<{ cur?: string; next?: string }>({});
  return (
    <Dialog
      onOpenChange={(o) => {
        if (!o) {
          setCur("");
          setNext("");
          setErr({});
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <KeyRound aria-hidden /> Parolayı değiştir
        </Button>
      </DialogTrigger>
      <DialogContent
        size="sm"
        title="Parolayı değiştir"
        description="Prototip: parola hiçbir yere kaydedilmez veya gönderilmez."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              onClick={() => {
                const e: typeof err = {};
                if (!cur) e.cur = "Mevcut parolayı gir.";
                if (next.length < 10) e.next = "En az 10 karakter olmalı.";
                setErr(e);
                if (Object.keys(e).length) return;
                setCur("");
                setNext("");
                toast({ title: "Parola değiştirme simüle edildi", description: "Gerçek bir parola değişmedi.", tone: "success" });
              }}
            >
              Değiştir
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Mevcut parola" error={err.cur}>
            {(a) => <Input {...a} type="password" autoComplete="off" value={cur} onChange={(e) => setCur(e.target.value)} />}
          </Field>
          <Field label="Yeni parola" error={err.next} hint="En az 10 karakter; karmaşıklık kuralı yok. Prototipte gerçek bir parola girme.">
            {(a) => <Input {...a} type="password" autoComplete="off" value={next} onChange={(e) => setNext(e.target.value)} />}
          </Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}
