"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Lock, Mail } from "lucide-react";
import { useStore } from "@/state/store";
import { activeCoaching } from "@/state/access";
import { COACHES, COACH_SELIN, ELIF } from "@/data/elif";
import { SCOPE_META, SCOPE_ORDER } from "@/data/scopes";
import type { ScopeKey } from "@/data/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { SwitchField } from "@/components/ui/switch";
import { OpenDecision } from "@/components/domain/open-decision";
import { clearPendingInviteCode, getPendingInviteCode } from "@/lib/pending-entry";
import { AuthFrame, AuthLink } from "./auth-shared";

/** Prototipte geçerli tek örnek kod. Gerçekte kod sunucuda doğrulanır; burada yalnızca görünüm değişir. */
const DEMO_CODE = "K7QM4XPT29";
const CODE_RE = /^[A-Z0-9]{4}-?[A-Z0-9]{4}-?[A-Z0-9]{2}$/;
const norm = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** J2 adım 4: varsayılan açık olanlar ve kapalı olanlar; geçmiş denemeler varsayılan kapalı [AÇIK KARAR]. */
const DEFAULTS: Record<ScopeKey, boolean> = {
  "profile.basic": true,
  "plans.manage": true,
  "progress.read": true,
  "exams.read": true,
  messages: true,
  "exams.write": false,
  "history.past_exams": false,
  "reflections.read": false,
  "ai_insights.use": false,
};

export function InvitationAccept() {
  const params = useSearchParams();
  /** Uygulama içinde yazılan kod bellekte gelir; "?kod=" yalnızca koçun paylaştığı davet bağlantısı içindir. */
  const [initial] = useState(() => getPendingInviteCode() || (params.get("kod") ?? ""));
  useEffect(() => clearPendingInviteCode(), []);
  const [code, setCode] = useState(initial);
  const [submitted, setSubmitted] = useState(initial ? norm(initial) : "");
  const [error, setError] = useState<string | undefined>(initial && norm(initial) !== DEMO_CODE ? "invalid" : undefined);

  if (submitted === DEMO_CODE && !error) return <Review onReset={() => { setSubmitted(""); setCode(""); }} />;

  return (
    <AuthFrame
      signedIn
      title="Koç davetini aç"
      description="Koçunun verdiği bağlantı kodunu yaz. Kod 24 saat geçerlidir ve bir kez kullanılır."
      footer={
        <>
          Kodun yok mu? Koçundan yeni bir kod iste ya da <AuthLink href="/ogrenci">kendi başına devam et</AuthLink>.
        </>
      }
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const n = norm(code);
          if (!CODE_RE.test(code.trim().toUpperCase())) return setError("format");
          setSubmitted(n);
          setError(n === DEMO_CODE ? undefined : "invalid");
        }}
      >
        {error === "invalid" ? (
          <Banner tone="danger" role="alert" title="Bu kod kullanılamıyor">
            Kod geçersiz, süresi dolmuş ya da daha önce kullanılmış olabilir. Koçundan yeni bir kod iste.
          </Banner>
        ) : null}
        <Field label="Bağlantı kodu" required error={error === "format" ? "Kod 10 harf ve rakamdan oluşur, örneğin K7QM-4XPT-29." : undefined} hint="Prototip: K7QM-4XPT-29">
          {(a) => (
            <Input
              {...a}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(undefined);
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="XXXX-XXXX-XX"
              className="font-mono tracking-wider uppercase"
            />
          )}
        </Field>
        <Button type="submit" className="w-full">
          Daveti görüntüle
        </Button>
      </form>
    </AuthFrame>
  );
}

function Review({ onReset }: { onReset: () => void }) {
  const router = useRouter();
  const [scopes, setScopes] = useState(DEFAULTS);
  const [state, setState] = useState<"review" | "accepted" | "declined">("review");
  const [declineOpen, setDeclineOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { state: store } = useStore();
  const current = COACHES[activeCoaching(store, ELIF.id)?.coachId ?? ""];

  if (state === "accepted")
    return (
      <AuthFrame signedIn title="Daveti kabul ettin">
        <Card>
          <CardBody className="space-y-4 pt-5">
            <p className="flex items-start gap-3 text-body text-fg">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
              <span>
                {COACH_SELIN.name} ile ilişkin oluşturuldu. 18 yaşından küçük olduğun için <strong className="font-semibold">velinin onayını bekliyor</strong>.
              </span>
            </p>
            <ul className="space-y-2 text-sm text-fg-secondary">
              <li>• Velin Ayşe Aksoy’a onay isteği gönderildi. Onaylayınca koçluk başlar ve sohbet açılır.</li>
              <li>• Onay gelene kadar {COACH_SELIN.name} yalnızca adını ve onay beklediğini görür.</li>
              <li>• Paylaşımları istediğin zaman Gizlilik ekranından daraltabilirsin.</li>
            </ul>
            <p className="text-meta text-fg-muted empty:hidden">
              <OpenDecision code="Q-04" note="Koçluk ilişkisi için veli onayının zorunlu olup olmadığı hukuk incelemesiyle kesinleşecek (öneri: evet)." />
            </p>
          </CardBody>
        </Card>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button className="sm:flex-1" onClick={() => router.push("/ogrenci/koclarim")}>
            Koçlarımı gör
          </Button>
          <Button variant="secondary" className="sm:flex-1" onClick={() => router.push("/ogrenci")}>
            Bugün ekranına dön
          </Button>
        </div>
      </AuthFrame>
    );

  if (state === "declined")
    return (
      <AuthFrame signedIn title="Daveti reddettin">
        <p className="text-body text-fg-secondary">{COACH_SELIN.name}’e davetin reddedildiği bildirilir. Hiçbir kişisel verin paylaşılmadı.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button className="sm:flex-1" onClick={() => router.push("/ogrenci")}>
            Bugün ekranına dön
          </Button>
          <Button variant="secondary" className="sm:flex-1" onClick={onReset}>
            Başka bir kod gir
          </Button>
        </div>
      </AuthFrame>
    );

  const visible = SCOPE_ORDER.filter((k) => scopes[k]);
  return (
    <AuthFrame signedIn wide title={`${COACH_SELIN.name} seninle çalışmak istiyor`} description="Kabul edersen koçunun neleri görebileceğini ve yapabileceğini aşağıda sen seçersin. Hesabın ve verilerin sende kalır.">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
          <Card as="article">
            <CardBody className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center">
              <Avatar name={COACH_SELIN.name} size="lg" tone="coach" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-fg">{COACH_SELIN.name}</p>
                <p className="text-sm text-fg-muted">{COACH_SELIN.title}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-fg-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5" aria-hidden /> Kod 9 Aralık 14:30’a kadar geçerli
                  </span>
                  <Badge tone="outline" size="sm">
                    Ödeme: platform dışı
                  </Badge>
                </p>
              </div>
            </CardBody>
          </Card>

          <div className="rounded-lg border border-line-subtle bg-subtle px-4 py-3 text-sm text-fg-secondary">
            <p className="flex items-center gap-2 font-medium text-fg">
              <Mail className="size-4 text-fg-muted" aria-hidden /> {ELIF.name} olarak devam ediyorsun
            </p>
            <p className="mt-1 text-meta">
              {ELIF.email} · E-postayla gelen davetlerde hesabının doğrulanmış adresi davetteki adresle aynı olmalı; değilse kabul engellenir ve koçundan doğru adrese yeni davet istemen gerekir.
            </p>
          </div>

          <section aria-labelledby="kapsam-baslik">
            <h2 id="kapsam-baslik" className="text-lg font-semibold text-fg">
              Paylaşımlar
            </h2>
            <p className="mt-1 text-sm text-fg-secondary">Varsayılanlar koçluk için yeterli olanlardır. Kapalı olanları istersen açabilirsin.</p>
            <Card className="mt-4">
              <CardBody className="divide-y divide-line-subtle py-0">
                {SCOPE_ORDER.map((k) => {
                  const m = SCOPE_META[k];
                  const isDefaultOff = !DEFAULTS[k];
                  return (
                    <SwitchField
                      key={k}
                      className="py-4"
                      label={m.label}
                      description={m.unavailable ?? m.student}
                      checked={scopes[k]}
                      disabled={!!m.required || !!m.unavailable}
                      onCheckedChange={(v) => setScopes((s) => ({ ...s, [k]: v }))}
                      meta={
                        m.required ? (
                          <Badge tone="neutral" size="sm" icon={<Lock aria-hidden />}>
                            Zorunlu
                          </Badge>
                        ) : m.unavailable ? (
                          <Badge tone="neutral" size="sm">
                            Kullanılamaz
                          </Badge>
                        ) : k === "history.past_exams" ? (
                          <span className="text-xs text-fg-muted">
                            Varsayılan kapalı <OpenDecision code="J2" note="İlişki öncesi denemelerin varsayılan olarak paylaşılmaması bir öneridir (PRD J2 adım 4, FR-REL-03)." />
                          </span>
                        ) : isDefaultOff ? (
                          <span className="text-xs text-fg-muted">Varsayılan kapalı</span>
                        ) : null
                      }
                    />
                  );
                })}
              </CardBody>
            </Card>
          </section>

          {current ? (
            <Banner tone="info" title="Zaten bir koçun var">
              {current.name} ({current.orgName}) ile etkin ilişkin sürüyor. İki ilişki ayrı kapsamlarla yürür; biri diğerinin paylaşımlarını görmez.{" "}
              <OpenDecision code="Q-07" note="Öğrenci başına aynı anda kaç etkin koçluk ilişkisi olabileceği açık karar (öneri: en fazla 2)." />
            </Banner>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardBody className="space-y-4 pt-5">
              <h2 className="text-sm font-semibold text-fg">Özet</h2>
              <p className="text-sm text-fg-secondary">
                {COACH_SELIN.name} şunları görebilecek: <span className="text-fg">{visible.map((k) => SCOPE_META[k].label.toLocaleLowerCase("tr")).join(", ")}</span>.
              </p>
              <p className="text-meta text-fg-muted">Veli onayı gerekiyor: 18 yaşından küçüksün. Onaya kadar koçun yalnızca adını ve onay beklediğini görür.</p>
              <div className="flex flex-col gap-2">
                <Button
                  loading={loading}
                  onClick={() => {
                    setLoading(true);
                    setTimeout(() => {
                      setLoading(false);
                      setState("accepted");
                    }, 600);
                  }}
                >
                  Kabul et ve veli onayına gönder
                </Button>
                <Button variant="ghost" onClick={() => setDeclineOpen(true)}>
                  Reddet
                </Button>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>

      <Dialog open={declineOpen} onOpenChange={setDeclineOpen}>
        <DialogContent
          title="Daveti reddetmek istiyor musun?"
          description={`${COACH_SELIN.name}’e yalnızca davetin reddedildiği bildirilir; hiçbir verin paylaşılmaz.`}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary">Vazgeç</Button>
              </DialogClose>
              <Button
                variant="danger"
                onClick={() => {
                  setDeclineOpen(false);
                  setState("declined");
                }}
              >
                Reddet
              </Button>
            </>
          }
        >
          <p className="text-sm text-fg-secondary">Sonra fikrin değişirse koçundan yeni bir kod istemen gerekir.</p>
        </DialogContent>
      </Dialog>
    </AuthFrame>
  );
}
