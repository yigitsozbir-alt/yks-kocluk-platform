"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Armchair, Mail, RotateCw, Send, UserPlus, Users, X } from "lucide-react";
import { useStore } from "@/state/store";
import { ROLE_LABEL } from "@/data/org";
import { SCOPE_META } from "@/data/scopes";
import type { Invitation, Relationship } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { RadioCards } from "@/components/ui/radio-cards";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { relativeTime } from "@/lib/dates";
import { formatDayMonth, maskEmail } from "@/lib/format";
import { InviteMemberDialog } from "./members-view";
import { BILLING_LABEL, coachCapacity, coachLoad, coachOptions, memberName, seatUsage } from "./shared";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INV_STATUS: Record<Invitation["status"], { label: string; tone: BadgeTone }> = {
  pending: { label: "Bekliyor", tone: "warning" },
  accepted: { label: "Kabul edildi", tone: "success" },
  expired: { label: "Süresi doldu", tone: "neutral" },
  revoked: { label: "Geri alındı", tone: "neutral" },
};
const FIELD_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit ağırlık", SÖZ: "Sözel", DİL: "Dil" };

/**
 * Kurum davetleri: öğrenci davetleri (kurumun gönderdikleri + koçların gönderdikleri) ve ekip davetleri.
 * Prototip: e-posta gönderilmez; davet kabulü yoktur, durumlar örnektir.
 */
export function InvitationsView() {
  const { state } = useStore();
  const [studentOpen, setStudentOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const seats = seatUsage(state);
  const studentInv = [...state.orgInvitations, ...state.coachInvitations.map((i) => ({ ...i, coachId: i.coachId ?? "burak" }))].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const memberInv = [...state.memberInvitations].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const pendingStudents = studentInv.filter((i) => i.status === "pending").length;
  const pendingMembers = memberInv.filter((i) => i.status === "pending").length;

  return (
    <div>
      <PageHeader
        title="Davetler"
        description="Kuruma öğrenci ve ekip üyesi davetleri. Davet edilen kişi hesabını ve parolasını kendisi oluşturur; kurum parola belirlemez ve göremez. Prototipte e-posta gönderilmez."
        actions={
          <>
            <Button variant="secondary" onClick={() => setMemberOpen(true)}>
              <Users aria-hidden /> Koç davet et
            </Button>
            <Button onClick={() => setStudentOpen(true)}>
              <UserPlus aria-hidden /> Öğrenci davet et
            </Button>
          </>
        }
      />

      {/* Koltuk ve bekleyenler */}
      <section aria-labelledby="koltuk-ozet" className="mb-6 rounded-card border border-line-subtle bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="koltuk-ozet" className="flex items-center gap-2 text-body font-semibold text-fg">
              <Armchair className="size-4 text-fg-muted" aria-hidden /> Koltuk kullanımı
            </h2>
            <p className="mt-0.5 text-meta text-fg-muted">Kurumun ödediği etkin ilişkiler koltuk kullanır. Veli onayı bekleyenler koltuk tüketmez.</p>
          </div>
          <Button asChild size="sm" variant="ghost">
            <Link href="/kurum/faturalama#koltuklar">Koltukları yönet</Link>
          </Button>
        </div>
        <ProgressBar className="mt-4" value={seats.used} max={seats.total} label="Koltuk kullanımı" valueText={`${seats.used} / ${seats.total}`} showLabel tone={seats.free === 0 ? "warning" : "primary"} />
        <dl className="mt-4 grid grid-cols-2 gap-3 text-meta sm:grid-cols-4">
          <Mini label="Boş koltuk" value={seats.free} />
          <Mini label="Koltuk bekleyen" value={seats.pendingSeat} />
          <Mini label="Bekleyen öğrenci daveti" value={pendingStudents} />
          <Mini label="Bekleyen ekip daveti" value={pendingMembers} />
        </dl>
        {seats.free === 0 ? (
          <p className="mt-3 text-meta text-fg-secondary">Koltuklar dolu. Kurumun ödediği yeni davetler kabul edilirse ilişki “koltuk bekliyor” durumunda kalır ve koltuk açılınca sırayla etkinleşir.</p>
        ) : null}
      </section>

      <Tabs defaultValue="ogrenci">
        <TabsList aria-label="Davet türü">
          <TabsTrigger value="ogrenci">
            Öğrenci davetleri <span className="num text-xs text-fg-muted">{studentInv.length}</span>
          </TabsTrigger>
          <TabsTrigger value="ekip">
            Ekip davetleri <span className="num text-xs text-fg-muted">{memberInv.length}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="ogrenci" className="pt-4">
          <InviteList items={studentInv} empty="Henüz öğrenci daveti yok." />
          <p className="mt-3 text-meta text-fg-muted">
            Koçların kendi panelinden gönderdiği davetler de burada görünür. Davet bağlantısının süresi 7 gündür (örnek). <OpenDecision code="Davet süresi" note="Davet geçerlilik süresi ve hatırlatma sıklığı belirlenmedi; 7 gün örnek değerdir." />
          </p>
        </TabsContent>
        <TabsContent value="ekip" className="pt-4">
          <InviteList items={memberInv} empty="Henüz ekip daveti yok." />
        </TabsContent>
      </Tabs>

      <StudentInviteDialog open={studentOpen} onOpenChange={setStudentOpen} />
      <InviteMemberDialog open={memberOpen} onOpenChange={setMemberOpen} />
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-fg-muted">{label}</dt>
      <dd className="num mt-0.5 text-lg font-semibold text-fg">{value}</dd>
    </div>
  );
}

function InviteList({ items, empty }: { items: Invitation[]; empty: string }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  if (!items.length) return <p className="rounded-card border border-dashed border-line px-4 py-6 text-center text-sm text-fg-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line-subtle overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
      {items.map((i) => {
        const st = INV_STATUS[i.status];
        const who = i.displayName ?? "Adsız davet";
        return (
          <li key={i.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-subtle text-fg-muted">
                <Mail className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium text-fg">{who}</span>
                  <Badge tone={st.tone} size="sm">
                    {st.label}
                  </Badge>
                </p>
                <p className="truncate text-meta text-fg-muted">{maskEmail(i.email)}</p>
                <p className="mt-0.5 text-meta text-fg-secondary">
                  {i.kind === "member" ? (
                    <>Rol: {ROLE_LABEL[i.role ?? "coach"]}</>
                  ) : (
                    <>
                      Koç: {i.coachId === undefined ? "—" : memberName(state, i.coachId ?? null)}
                      {i.grade ? ` · ${i.grade === "Mezun" ? "Mezun" : `${i.grade}. sınıf`}` : ""}
                      {i.field ? ` · ${FIELD_LABEL[i.field] ?? i.field}` : ""}
                      {i.billing ? ` · ${BILLING_LABEL[i.billing]}` : ""}
                    </>
                  )}
                </p>
                <p className="text-xs text-fg-muted">
                  {[i.invitedBy, relativeTime(i.sentAt), i.status === "pending" ? `son gün ${formatDayMonth(i.expiresAt)}` : i.status === "expired" ? `${formatDayMonth(i.expiresAt)} tarihinde doldu` : null].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
            {i.status === "pending" || i.status === "expired" ? (
              <div className="flex shrink-0 gap-2 pl-11 sm:pl-0">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    dispatch({ type: "invitation/resend", id: i.id });
                    toast({ title: "Davet yenilendi (prototip)", description: `${who} için süre 7 gün uzatıldı. Gerçek e-posta gönderilmedi.`, tone: "success" });
                  }}
                >
                  <RotateCw aria-hidden /> Yeniden gönder<span className="sr-only">: {who}</span>
                </Button>
                {i.status === "pending" ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger!"
                    onClick={() => {
                      dispatch({ type: "invitation/revoke", id: i.id });
                      toast({ title: "Davet geri alındı", description: `${who} artık bu bağlantıyla katılamaz.` });
                    }}
                  >
                    <X aria-hidden /> Geri al<span className="sr-only">: {who}</span>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

type Errors = Partial<Record<"name" | "email", string>>;

/** Kurumdan öğrenci daveti: koç şimdi ya da sonra atanır; ödeme kurum ya da öğrenci/veli. Fiyat gösterilmez. */
export function StudentInviteDialog({ open, onOpenChange, presetCoach }: { open: boolean; onOpenChange: (v: boolean) => void; presetCoach?: string }) {
  const { state, dispatch, nextId } = useStore();
  const toast = useToast();
  const seats = seatUsage(state);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [grade, setGrade] = useState("12");
  const [field, setField] = useState("SAY");
  const [coach, setCoach] = useState<string>(presetCoach ?? "none");
  const [billing, setBilling] = useState<Relationship["billing"]>("org_pays");
  const [errors, setErrors] = useState<Errors>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const coachOpts = [
    { value: "none", label: "Sonra ata" },
    ...coachOptions(state).map((o) => {
      const cap = coachCapacity(state, o.value);
      const load = coachLoad(state, o.value);
      return { ...o, label: cap === null ? `${o.label} · ${load} öğrenci` : `${o.label} · ${load}/${cap}` };
    }),
  ];
  const cap = coach !== "none" ? coachCapacity(state, coach) : null;
  const overCap = cap !== null && coachLoad(state, coach) + 1 > cap;

  const reset = () => {
    setName("");
    setEmail("");
    setGrade("12");
    setField("SAY");
    setCoach(presetCoach ?? "none");
    setBilling("org_pays");
    setErrors({});
  };

  const submit = () => {
    const e: Errors = {};
    if (!name.trim()) e.name = "Öğrencinin adını yazın.";
    if (!EMAIL_RE.test(email.trim())) e.email = "Geçerli bir e-posta adresi girin.";
    setErrors(e);
    if (e.name) return nameRef.current?.focus();
    if (e.email) return emailRef.current?.focus();
    const sentAt = new Date().toISOString();
    dispatch({
      type: "orgInvitation/add",
      invitation: {
        id: nextId("oinv"),
        email: email.trim(),
        displayName: name.trim(),
        kind: "student",
        status: "pending",
        sentAt,
        expiresAt: new Date(Date.parse(sentAt) + 7 * 86_400_000).toISOString(),
        scopes: state.orgSettings.defaultScopes,
        billing,
        invitedBy: "Derya Şen",
        coachId: coach === "none" ? null : coach,
        grade,
        field,
      },
    });
    toast({
      title: "Öğrenci daveti oluşturuldu (prototip)",
      description: `${name.trim()} · ${coach === "none" ? "koç sonra atanacak" : `koç: ${memberName(state, coach)}`}. Gerçek e-posta gönderilmedi.`,
      tone: "success",
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) setErrors({});
      }}
    >
      <DialogContent
        title="Öğrenci davet et"
        description="Öğrenci kendi hesabıyla katılır ve paylaşım izinlerini kendisi onaylar. Kurum öğrencinin hesabını yönetmez."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button onClick={submit}>
              <Send aria-hidden /> Davet gönder
            </Button>
          </>
        }
      >
        <form
          noValidate
          className="space-y-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            submit();
          }}
        >
          {Object.keys(errors).length ? (
            <Banner tone="danger" role="alert" title={`${Object.keys(errors).length} alanı düzeltin`}>
              İşaretli alanlara bakın.
            </Banner>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Öğrencinin adı" required error={errors.name}>
              {(a) => (
                <Input
                  {...a}
                  ref={nameRef}
                  value={name}
                  maxLength={60}
                  autoComplete="off"
                  onChange={(ev) => {
                    setName(ev.target.value);
                    setErrors((x) => ({ ...x, name: undefined }));
                  }}
                />
              )}
            </Field>
            <Field label="E-posta" required error={errors.email} hint="Öğrencinin ya da velinin adresi.">
              {(a) => (
                <Input
                  {...a}
                  ref={emailRef}
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(ev) => {
                    setEmail(ev.target.value);
                    setErrors((x) => ({ ...x, email: undefined }));
                  }}
                  placeholder="ad@example.com"
                />
              )}
            </Field>
            <Field label="Sınıf">
              {(a) => (
                <Select
                  {...a}
                  value={grade}
                  onValueChange={setGrade}
                  options={[
                    { value: "11", label: "11. sınıf" },
                    { value: "12", label: "12. sınıf" },
                    { value: "Mezun", label: "Mezun" },
                  ]}
                />
              )}
            </Field>
            <Field label="Alan">
              {(a) => <Select {...a} value={field} onValueChange={setField} options={Object.entries(FIELD_LABEL).map(([value, label]) => ({ value, label }))} />}
            </Field>
          </div>
          <Field label="Koç" hint={coach === "none" ? "Öğrenci katılınca “Koçlar” ekranından atarsınız." : cap === null ? "Bu koç için öğrenci sınırı belirlenmedi." : `Bu koçun sınırı ${cap}.`}>
            {(a) => <Select {...a} value={coach} onValueChange={setCoach} options={coachOpts} />}
          </Field>
          {overCap ? (
            <Banner tone="warning" title="Koçun öğrenci sınırı aşılacak">
              Prototip daveti engellemez. Sınırın uyarı mı engel mi olacağı açık karar.
            </Banner>
          ) : null}
          <div className="space-y-2">
            <p id="odeme-label" className="text-sm font-medium text-fg">
              Ödeme
            </p>
            <RadioCards
              label="Ödeme"
              describedBy="odeme-label"
              value={billing}
              onValueChange={setBilling}
              compact
              options={[
                { value: "org_pays", label: "Kurum öder", description: seats.free > 0 ? `Koltuk kullanır · ${seats.free} boş koltuk` : "Koltuk dolu: koltuk açılana kadar bekler" },
                { value: "student_pays", label: "Öğrenci/veli öder", description: "Koltuk kullanmaz; ödeme öğrencinin aboneliğinden" },
              ]}
            />
            <p className="text-meta text-fg-muted">
              Tutar gösterilmez: fiyatlandırma henüz belirlenmedi. <OpenDecision code="Fiyat" note="Kurum koltuğu ve bireysel abonelik fiyatları sahip kararıdır; prototipte hiçbir fiyat gösterilmez." />
            </p>
          </div>
          <div className="rounded-lg bg-subtle px-3 py-2.5 text-meta text-fg-secondary">
            <p className="font-medium text-fg">Önerilen paylaşımlar</p>
            <p className="mt-0.5">{state.orgSettings.defaultScopes.map((k) => SCOPE_META[k].label).join(", ")}. Öğrenci kabul ederken bunları daraltabilir.</p>
            <p className="mt-1.5">18 yaşından küçük öğrencilerde ilişki, veli onaylayınca etkinleşir.</p>
          </div>
          <button type="submit" hidden />
        </form>
      </DialogContent>
    </Dialog>
  );
}
