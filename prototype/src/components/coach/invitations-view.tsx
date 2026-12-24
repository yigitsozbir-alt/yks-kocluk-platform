"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, Mail, RefreshCw, Send, X } from "lucide-react";
import { useStore } from "@/state/store";
import { DEMO_COACH } from "@/state/access";
import { coachInvites } from "@/state/selectors";
import { SCOPE_META, SCOPE_ORDER } from "@/data/scopes";
import type { Invitation, Relationship, ScopeKey } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Card, CardBody } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SwitchField } from "@/components/ui/switch";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { relativeTime } from "@/lib/dates";
import { formatDayMonth, maskEmail } from "@/lib/format";

const STATUS: Record<Invitation["status"], { label: string; tone: BadgeTone }> = {
  pending: { label: "Bekliyor", tone: "warning" },
  accepted: { label: "Kabul edildi", tone: "success" },
  expired: { label: "Süresi doldu", tone: "neutral" },
  revoked: { label: "İptal edildi", tone: "neutral" },
};

const BILLING_OPTIONS: { value: Relationship["billing"]; label: string }[] = [
  { value: "org_pays", label: "Kurum öder" },
  { value: "student_pays", label: "Öğrenci/veli öder" },
  { value: "offline", label: "Platform dışında" },
];

const OPTIONAL_SCOPES = SCOPE_ORDER.filter((k) => !SCOPE_META[k].required && !SCOPE_META[k].unavailable);
const DEFAULT_SCOPES: ScopeKey[] = ["plans.manage", "progress.read", "exams.read", "messages"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode() {
  let s = "";
  for (let i = 0; i < 10; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}

export function InvitationsView() {
  const { state, dispatch, nextId } = useStore();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [billing, setBilling] = useState<Relationship["billing"]>("org_pays");
  const [scopes, setScopes] = useState<ScopeKey[]>(DEFAULT_SCOPES);
  const [err, setErr] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const invites = coachInvites(state, DEMO_COACH.id);

  const toggleScope = (k: ScopeKey, on: boolean) => setScopes((s) => (on ? [...s, k] : s.filter((x) => x !== k)));

  const send = () => {
    if (!email.trim()) return setErr("E-posta adresini gir.");
    if (!EMAIL_RE.test(email.trim())) return setErr("Geçerli bir e-posta adresi gir (ör. ad@example.com).");
    const sentAt = new Date().toISOString();
    dispatch({
      type: "invitation/add",
      invitation: {
        id: nextId("inv"),
        email: email.trim(),
        displayName: displayName.trim() || undefined,
        kind: "student",
        status: "pending",
        sentAt,
        expiresAt: new Date(Date.parse(sentAt) + 7 * 86_400_000).toISOString(),
        scopes: ["profile.basic", ...scopes],
        billing,
        invitedBy: "Burak Aydın",
      },
    });
    setEmail("");
    setDisplayName("");
    toast({ title: "Davet oluşturuldu (prototip)", description: "Gerçek e-posta gönderilmedi. Davet aşağıdaki listede.", tone: "success" });
  };

  return (
    <div>
      <PageHeader title="Davetler" description="Öğrencileri e-posta ya da tek kullanımlık bağlantı koduyla davet et. Öğrenci kendi hesabını ve parolasını kendisi oluşturur; sen parola belirlemez ve göremezsin. Kabul ederken neleri paylaşacağını da kendisi seçer." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card as="div" className="h-fit" data-accepting-students={state.acceptingStudents ? "on" : "off"}>
            <CardBody className="pt-4">
              <SwitchField
                label="Öğrenci arıyorum"
                description="Açıkken, kendisi kaydolup “Bana koç atansın” diyen öğrenciler sana atanabilir. Kapatırsan yeni atama gelmez; mevcut öğrencilerin etkilenmez."
                checked={state.acceptingStudents}
                onCheckedChange={(v) => {
                  dispatch({ type: "coach/accepting", value: v });
                  toast({
                    title: v ? "Öğrenci arıyorum açık" : "Öğrenci arıyorum kapalı",
                    description: v ? "Koç isteyen öğrenciler sana atanabilir." : "Yeni atama gelmez; mevcut öğrencilerin etkilenmez.",
                    tone: "success",
                  });
                }}
                meta={
                  <p className="text-meta text-fg-muted">
                    Sana öğrenci atanınca Öğrenciler sayfasının üstünde görürsün. Kural: öğrenci arayan koçlar arasından en az öğrencisi olan seçilir.{" "}
                    <OpenDecision code="Eşleştirme" note="Seçim kuralı (en az öğrenci, alan, şehir) ve kurum koçlarına otomatik atama yapılıp yapılmayacağı henüz kesinleşmedi." />
                  </p>
                }
              />
            </CardBody>
          </Card>
          <Card className="h-fit">
            <Tabs defaultValue="email">
              <div className="px-4 pt-3 sm:px-5">
                <TabsList aria-label="Davet yöntemi">
                  <TabsTrigger value="email">E-posta</TabsTrigger>
                  <TabsTrigger value="code">Bağlantı kodu</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="email">
                <form
                  noValidate
                  className="space-y-4 p-4 sm:p-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send();
                  }}
                >
                  <Field label="Öğrencinin e-postası" required error={err ?? undefined}>
                    {(a) => <Input {...a} type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => {
                          setEmail(e.target.value);
                          setErr(null);
                        }} placeholder="ad@example.com" />}
                  </Field>
                  <Field label="Görünen ad" optional hint="Yalnızca senin listende görünür.">
                    {(a) => <Input {...a} value={displayName} maxLength={40} onChange={(e) => setDisplayName(e.target.value)} />}
                  </Field>
                  <Field label="Ödeme">{(a) => <Select {...a} value={billing} onValueChange={(v) => setBilling(v as Relationship["billing"])} options={BILLING_OPTIONS} />}</Field>
                  <fieldset>
                    <legend className="mb-1 text-sm font-medium text-fg">Önerilen paylaşımlar</legend>
                    <p className="mb-3 text-meta text-fg-muted">Bunlar yalnızca öneridir; öğrenci kabul ekranında her birini görür ve isteğe bağlı olanları kapatabilir.</p>
                    <div className="space-y-2.5">
                      <Checkbox checked disabled onCheckedChange={() => undefined} label={`${SCOPE_META["profile.basic"].label} (zorunlu)`} />
                      {OPTIONAL_SCOPES.map((k) => (
                        <Checkbox key={k} checked={scopes.includes(k)} onCheckedChange={(v) => toggleScope(k, v)} label={SCOPE_META[k].label} description={SCOPE_META[k].coach} />
                      ))}
                    </div>
                  </fieldset>
                  <Button type="submit" className="w-full sm:w-auto">
                    <Send aria-hidden /> Davet gönder
                  </Button>
                </form>
              </TabsContent>
              <TabsContent value="code">
                <div className="space-y-4 p-4 sm:p-5">
                  <p className="text-sm text-fg-secondary">Kod 24 saat geçerlidir ve yalnızca bir kez kullanılabilir. Öğrenci “Koçlarım” sayfasından girer.</p>
                  {code ? (
                    <div className="flex items-center gap-2 rounded-lg border border-line bg-subtle px-4 py-3">
                      <code className="num flex-1 text-lg font-semibold tracking-wider text-fg" aria-label={`Bağlantı kodu: ${code.split("").join(" ")}`}>
                        {code}
                      </code>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(code);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          } catch {
                            toast({ title: "Kopyalanamadı", description: "Kodu elle seçip kopyala.", tone: "warning" });
                          }
                        }}
                      >
                        {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Kopyalandı" : "Kopyala"}
                      </Button>
                    </div>
                  ) : null}
                  <Button variant={code ? "outline" : "primary"} onClick={() => setCode(makeCode())}>
                    {code ? <RefreshCw aria-hidden /> : <KeyRound aria-hidden />} {code ? "Yeni kod oluştur" : "Kod oluştur"}
                  </Button>
                  <p className="text-meta text-fg-muted">Prototip: kod rastgele üretilir, hiçbir yere kaydedilmez ve doğrulanmaz.</p>
                </div>
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        <section aria-labelledby="davet-listesi" className="min-w-0">
          <h2 id="davet-listesi" className="mb-3 text-body font-semibold text-fg">
            Gönderilen davetler
          </h2>
          {/* Masaüstü: tablo; mobil: liste */}
          <div className="hidden overflow-hidden rounded-card border border-line-subtle bg-surface md:block">
            <Table label="Gönderilen davetler">
              <thead>
                <tr>
                  <Th>Öğrenci</Th>
                  <Th>Durum</Th>
                  <Th>Gönderildi</Th>
                  <Th>Son geçerlilik</Th>
                  <Th>
                    <span className="sr-only">İşlemler</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {invites.map((i) => (
                  <Tr key={i.id}>
                    <Td>
                      <span className="block font-medium">{i.displayName ?? "—"}</span>
                      <span className="text-xs text-fg-muted">{maskEmail(i.email)}</span>
                    </Td>
                    <Td>
                      <Badge tone={STATUS[i.status].tone} size="sm">
                        {STATUS[i.status].label}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">{relativeTime(i.sentAt)}</Td>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">{formatDayMonth(i.expiresAt)}</Td>
                    <Td align="right">
                      <InviteActions inv={i} compact />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
          <ul className="divide-y divide-line-subtle overflow-hidden rounded-card border border-line-subtle bg-surface md:hidden">
            {invites.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg">{i.displayName ?? maskEmail(i.email)}</p>
                  <p className="text-xs text-fg-muted">
                    {maskEmail(i.email)} · {relativeTime(i.sentAt)}
                  </p>
                  <Badge tone={STATUS[i.status].tone} size="sm" className="mt-1">
                    {STATUS[i.status].label}
                  </Badge>
                </div>
                <InviteActions inv={i} />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-meta text-fg-muted">
            18 yaşından küçük öğrencilerde ilişki, veli de onaylayınca etkinleşir. <OpenDecision code="Q-04" note="Reşit olmayanlarda hangi işlemlerin veli onayı gerektirdiği hukuk görüşüyle kesinleşecek." />
          </p>
        </section>
      </div>
    </div>
  );
}

function InviteActions({ inv, compact }: { inv: Invitation; compact?: boolean }) {
  const { dispatch } = useStore();
  const toast = useToast();
  if (inv.status === "accepted" || inv.status === "revoked") return null;
  const resend = () => {
    dispatch({ type: "invitation/resend", id: inv.id });
    toast({ title: "Davet yenilendi (prototip)", description: "7 gün daha geçerli. E-posta gönderilmedi.", tone: "success" });
  };
  const revoke = () => {
    dispatch({ type: "invitation/revoke", id: inv.id });
    toast({ title: "Davet iptal edildi", tone: "success" });
  };
  const who = inv.displayName ?? maskEmail(inv.email);
  if (compact) {
    return (
      <div className="flex justify-end gap-1">
        <IconButton size="sm" icon={<Mail />} label={`${who}: daveti yeniden gönder`} onClick={resend} />
        {inv.status === "pending" ? <IconButton size="sm" icon={<X />} label={`${who}: daveti iptal et`} onClick={revoke} className="text-danger hover:text-danger" /> : null}
      </div>
    );
  }
  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <Button size="sm" variant="ghost" onClick={resend}>
        <Mail aria-hidden /> Yeniden gönder
      </Button>
      {inv.status === "pending" ? (
        <Button size="sm" variant="ghost" className="text-danger hover:text-danger" onClick={revoke}>
          <X aria-hidden /> İptal
        </Button>
      ) : null}
    </div>
  );
}
