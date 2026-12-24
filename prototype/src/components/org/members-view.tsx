"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Ellipsis, Mail, Minus, Pause, Play, Search, ShieldCheck, ShieldOff, UserCog, UserMinus, UserPlus, X } from "lucide-react";
import { useStore } from "@/state/store";
import { ROLE_LABEL } from "@/data/org";
import type { Member, MemberRole } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Field, Input } from "@/components/ui/input";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { relativeTime } from "@/lib/dates";
import { formatDayMonth, maskEmail, matchesSearch, trCollator } from "@/lib/format";
import { ReauthNote, coachLoad, transferOptions } from "./shared";

type Filter = "all" | "coach" | "admin" | "staff" | "suspended";
const ROLE_TONE: Record<MemberRole, BadgeTone> = { owner: "org", admin: "primary", coach: "coach", staff: "neutral" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLE_OPTIONS = [
  { value: "coach", label: "Koç" },
  { value: "admin", label: "Yönetici" },
  { value: "staff", label: "Personel" },
];

function mfaRequired(role: MemberRole) {
  return role !== "staff";
}

export function MembersView() {
  const { state } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [dialog, setDialog] = useState<{ kind: "role" | "suspend" | "remove"; member: Member } | null>(null);

  // Öğrenci sayısı kurumun ilişki listesinden hesaplanır (devirden sonra güncel kalır)
  const members = useMemo(
    () => state.members.map((m) => ({ ...m, studentCount: state.orgStudents.filter((s) => s.coachId === m.id && s.status !== "ended").length })),
    [state.members, state.orgStudents],
  );
  const list = useMemo(() => {
    return members
      .filter((m) => (filter === "all" ? true : filter === "suspended" ? m.status === "suspended" : filter === "admin" ? m.role === "admin" || m.role === "owner" : m.role === filter))
      .filter((m) => !q || matchesSearch(`${m.name} ${m.email}`, q))
      .sort((a, b) => trCollator.compare(a.name, b.name));
  }, [members, filter, q]);

  const counts = {
    all: members.length,
    coach: members.filter((m) => m.role === "coach").length,
    admin: members.filter((m) => m.role === "admin" || m.role === "owner").length,
    staff: members.filter((m) => m.role === "staff").length,
    suspended: members.filter((m) => m.status === "suspended").length,
  };
  const pendingInv = state.memberInvitations.filter((i) => i.status === "pending");

  return (
    <div>
      <PageHeader
        title="Üyeler"
        description="Koçlar, yöneticiler ve personel. Roller kurumdaki yetkileri belirler; öğrenci verisine erişim yine öğrencinin paylaşım izinleriyle sınırlıdır."
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus aria-hidden /> Üye davet et
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 scroll-px-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <Segmented
            label="Üye filtresi"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: "all", label: `Tümü (${counts.all})` },
              { value: "coach", label: `Koçlar (${counts.coach})` },
              { value: "admin", label: `Yöneticiler (${counts.admin})` },
              { value: "staff", label: `Personel (${counts.staff})` },
              { value: "suspended", label: `Askıda (${counts.suspended})` },
            ]}
          />
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Üye ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad veya e-posta ara" className="pl-9" />
        </label>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title="Eşleşen üye yok"
          description="Arama veya filtreyi değiştir."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQ("");
                setFilter("all");
              }}
            >
              Filtreleri temizle
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-card border border-line-subtle bg-surface md:block">
            <Table label="Kurum üyeleri">
              <thead>
                <tr>
                  <Th>Üye</Th>
                  <Th>Rol</Th>
                  <Th>Durum</Th>
                  <Th>İki aşamalı doğrulama</Th>
                  <Th align="right">Öğrenci</Th>
                  <Th>Katılım</Th>
                  <Th>
                    <span className="sr-only">İşlemler</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {list.map((m) => (
                  <Tr key={m.id}>
                    <Td>
                      <span className="flex items-center gap-3">
                        <Avatar name={m.name} />
                        <span className="min-w-0">
                          <span className="block font-medium">{m.name}</span>
                          <span className="block text-xs text-fg-muted">{maskEmail(m.email)}</span>
                        </span>
                      </span>
                    </Td>
                    <Td>
                      <Badge tone={ROLE_TONE[m.role]} size="sm">
                        {ROLE_LABEL[m.role]}
                      </Badge>
                    </Td>
                    <Td>
                      <StatusBadge m={m} />
                    </Td>
                    <Td>
                      <MfaState m={m} />
                    </Td>
                    <Td align="right" className="num">
                      {m.role === "coach" ? m.studentCount : "—"}
                    </Td>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">{formatDayMonth(m.joinedAt)}</Td>
                    <Td align="right">
                      <RowMenu m={m} onPick={(kind) => setDialog({ kind, member: m })} />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
          <ul className="space-y-2 md:hidden">
            {list.map((m) => (
              <li key={m.id} className="flex items-start gap-3 rounded-card border border-line-subtle bg-surface p-3.5">
                <Avatar name={m.name} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-fg">{m.name}</p>
                  <p className="text-xs text-fg-muted">{maskEmail(m.email)}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge tone={ROLE_TONE[m.role]} size="sm">
                      {ROLE_LABEL[m.role]}
                    </Badge>
                    <StatusBadge m={m} />
                    {m.role === "coach" ? <span className="text-xs text-fg-muted">{m.studentCount} öğrenci</span> : null}
                  </div>
                  <div className="mt-2">
                    <MfaState m={m} />
                  </div>
                </div>
                <RowMenu m={m} onPick={(kind) => setDialog({ kind, member: m })} />
              </li>
            ))}
          </ul>
        </>
      )}

      <RoleMatrix />

      <section aria-labelledby="bekleyen-davetler" className="mt-8">
        <h2 id="bekleyen-davetler" className="mb-3 text-body font-semibold text-fg">
          Bekleyen davetler
        </h2>
        {pendingInv.length ? (
          <ul className="divide-y divide-line-subtle overflow-hidden rounded-card border border-line-subtle bg-surface">
            {pendingInv.map((i) => (
              <PendingInvite key={i.id} id={i.id} />
            ))}
          </ul>
        ) : (
          <p className="rounded-card border border-dashed border-line px-4 py-6 text-center text-sm text-fg-muted">Bekleyen üye daveti yok.</p>
        )}
        <p className="mt-2 text-meta text-fg-muted">
          Öğrenci davetleri ve koltuk durumu{" "}
          <Link href="/kurum/davetler" className="font-medium text-link underline-offset-2 hover:underline">
            Davetler
          </Link>{" "}
          ekranında.
        </p>
      </section>

      <InviteMemberDialog open={inviteOpen} onOpenChange={setInviteOpen} />
      {dialog?.kind === "role" ? <RoleDialog member={dialog.member} onClose={() => setDialog(null)} /> : null}
      {dialog?.kind === "suspend" ? <SuspendDialog member={dialog.member} onClose={() => setDialog(null)} /> : null}
      {dialog?.kind === "remove" ? <RemoveDialog member={dialog.member} onClose={() => setDialog(null)} /> : null}
    </div>
  );
}

function StatusBadge({ m }: { m: Member }) {
  return m.status === "active" ? (
    <Badge tone="success" size="sm">
      Etkin
    </Badge>
  ) : (
    <Badge tone="danger" size="sm">
      Askıda
    </Badge>
  );
}

function MfaState({ m }: { m: Member }) {
  if (m.mfa)
    return (
      <span className="inline-flex items-center gap-1.5 text-meta text-fg-secondary">
        <ShieldCheck className="size-4 text-success" aria-hidden /> Açık
      </span>
    );
  if (mfaRequired(m.role))
    return (
      <span className="inline-flex items-center gap-1.5 text-meta font-medium text-warning">
        <ShieldOff className="size-4" aria-hidden /> Kurulmadı · rol kullanılamaz
      </span>
    );
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-meta text-fg-secondary">
      <ShieldOff className="size-4 text-fg-muted" aria-hidden /> Kurulmadı
      <OpenDecision code="S-Q14" note="Personel rolü için iki aşamalı doğrulamanın zorunlu olup olmayacağı açık." />
    </span>
  );
}

function RowMenu({ m, onPick }: { m: Member; onPick: (kind: "role" | "suspend" | "remove") => void }) {
  const { dispatch } = useStore();
  const toast = useToast();
  if (m.role === "owner") return <span className="inline-block w-8 text-center text-xs text-fg-muted" title="Sahip rolü bu ekrandan değiştirilemez">—</span>;
  return (
    <Menu>
      <MenuTrigger asChild>
        <IconButton label={`${m.name} için işlemler`} icon={<Ellipsis />} size="sm" />
      </MenuTrigger>
      <MenuContent>
        <MenuItem onSelect={() => onPick("role")}>
          <UserCog /> Rolü değiştir
        </MenuItem>
        {m.status === "active" ? (
          <MenuItem onSelect={() => onPick("suspend")}>
            <Pause /> Askıya al
          </MenuItem>
        ) : (
          <MenuItem
            onSelect={() => {
              dispatch({ type: "member/suspend", id: m.id, suspended: false });
              toast({ title: `${m.name} yeniden etkin`, tone: "success" });
            }}
          >
            <Play /> Askıyı kaldır
          </MenuItem>
        )}
        <MenuSeparator />
        <MenuItem destructive onSelect={() => onPick("remove")}>
          <UserMinus /> Kurumdan çıkar
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function PendingInvite({ id }: { id: string }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const i = state.memberInvitations.find((x) => x.id === id);
  if (!i) return null;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Avatar name={i.displayName ?? i.email} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-fg">
          {i.displayName ?? maskEmail(i.email)} <span className="font-normal text-fg-muted">· {i.role ? ROLE_LABEL[i.role] : "Üye"}</span>
        </p>
        <p className="text-xs text-fg-muted">
          {maskEmail(i.email)} · {i.invitedBy} davet etti, {relativeTime(i.sentAt)}
        </p>
      </div>
      <div className="flex gap-1">
        <IconButton
          size="sm"
          icon={<Mail />}
          label={`${i.displayName ?? "Davet"}: yeniden gönder`}
          onClick={() => {
            dispatch({ type: "invitation/resend", id: i.id });
            toast({ title: "Davet yenilendi (prototip)", description: "E-posta gönderilmedi.", tone: "success" });
          }}
        />
        <IconButton
          size="sm"
          icon={<X />}
          label={`${i.displayName ?? "Davet"}: iptal et`}
          className="text-danger hover:text-danger"
          onClick={() => {
            dispatch({ type: "invitation/revoke", id: i.id });
            toast({ title: "Davet iptal edildi", tone: "success" });
          }}
        />
      </div>
    </li>
  );
}

export function InviteMemberDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { dispatch, nextId } = useStore();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<MemberRole>("coach");
  const [err, setErr] = useState<string | null>(null);
  const submit = () => {
    if (!EMAIL_RE.test(email.trim())) return setErr("Geçerli bir e-posta adresi girin.");
    const sentAt = new Date().toISOString();
    dispatch({
      type: "invitation/add",
      invitation: { id: nextId("minv"), email: email.trim(), displayName: name.trim() || undefined, kind: "member", role, status: "pending", sentAt, expiresAt: new Date(Date.parse(sentAt) + 7 * 86_400_000).toISOString(), invitedBy: "Derya Şen" },
    });
    toast({ title: "Üye daveti oluşturuldu (prototip)", description: "Gerçek e-posta gönderilmedi.", tone: "success" });
    setEmail("");
    setName("");
    setErr(null);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Üye davet et"
        description="Davet edilen kişi kendi hesabıyla katılır. Kurum, üyenin parolasını veya hesabını yönetmez."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button onClick={submit}>
              <UserPlus aria-hidden /> Davet gönder
            </Button>
          </>
        }
      >
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="E-posta" required error={err ?? undefined}>
            {(a) => (
              <Input
                {...a}
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErr(null);
                }}
                placeholder="ad@example.com"
              />
            )}
          </Field>
          <Field label="Ad soyad" optional>
            {(a) => <Input {...a} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <Field label="Rol" hint={mfaRequired(role) ? "Bu rol için iki aşamalı doğrulama zorunlu; kurulmadan kurum bağlamına girilemez." : "Personelin öğrenci verisine erişimi yetki matrisiyle sınırlıdır."}>
            {(a) => <Select {...a} value={role} onValueChange={(v) => setRole(v as MemberRole)} options={ROLE_OPTIONS} />}
          </Field>
          {role === "staff" ? (
            <p className="text-meta text-fg-muted">
              Personel rolünün kapsamı henüz kesin değil. <OpenDecision code="S-Q14" note="Kurum personeli rolünün yetkileri ve MFA zorunluluğu açık karar." />
            </p>
          ) : null}
          <button type="submit" hidden />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Koçluktan ayrılan üyenin öğrencileri için devir adımı. Rol değişikliği ve kurumdan çıkarma aynı adımı kullanır;
 * yeni koç seçilmeden ikisi de tamamlanamaz. Aynı kural reducer'da da vardır.
 */
function TransferStep({ member, count, target, onTarget }: { member: Member; count: number; target: string; onTarget: (v: string) => void }) {
  const { state } = useStore();
  const options = transferOptions(state, count, [member.id]);
  if (!options.length)
    return (
      <Banner tone="warning" title="Öğrencileri devralacak koç yok">
        {count} öğrencinin ilişkisi bu koçta. Önce kuruma bir koç davet edin ya da askıdaki bir koçu etkinleştirin.
      </Banner>
    );
  return (
    <>
      <p className="text-sm text-fg-secondary">{count} öğrencinin ilişkisi bu koçta. Devam etmek için yeni koçu seçin.</p>
      <Field label="Öğrencileri devralacak koç" required>
        {(a) => <Select {...a} value={target} onValueChange={onTarget} options={options} placeholder="Koç seç" />}
      </Field>
      <p className="text-meta text-fg-muted">İlişkiler ve öğrencilerin paylaşım izinleri aynı kalır; yalnızca koç ataması değişir. Yeni koç, eski koçla yapılan mesajları göremez. Öğrencilere bildirim gider.</p>
    </>
  );
}

function RoleDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [role, setRole] = useState<MemberRole>(member.role);
  const [target, setTarget] = useState("");
  const count = coachLoad(state, member.id);
  const needsTransfer = role !== "coach" && count > 0;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={`${member.name}: rolü değiştir`}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              disabled={role === member.role || (needsTransfer && !target)}
              onClick={() => {
                dispatch({ type: "member/role", id: member.id, role, transferTo: needsTransfer ? target : undefined });
                toast({ title: "Rol değiştirildi", description: `${member.name}: ${ROLE_LABEL[role]}.${needsTransfer ? ` ${count} öğrenci devredildi.` : ""}`, tone: "success" });
                onClose();
              }}
            >
              {needsTransfer ? "Devret ve rolü kaydet" : "Rolü kaydet"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Yeni rol">{(a) => <Select {...a} value={role} onValueChange={(v) => setRole(v as MemberRole)} options={ROLE_OPTIONS} />}</Field>
          {needsTransfer ? <TransferStep member={member} count={count} target={target} onTarget={setTarget} /> : null}
          {mfaRequired(role) && !member.mfa ? <p className="text-meta text-fg-secondary">Bu rol iki aşamalı doğrulama ister; üye kurana dek rolü kullanamaz.</p> : null}
          <ReauthNote />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SuspendDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const { dispatch } = useStore();
  const toast = useToast();
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={`${member.name} askıya alınsın mı?`}
        description="Askıdaki üye kurum bağlamına giriş yapamaz. Hesabı ve kişisel verileri silinmez."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                dispatch({ type: "member/suspend", id: member.id, suspended: true });
                toast({ title: `${member.name} askıya alındı`, tone: "success" });
                onClose();
              }}
            >
              <Pause aria-hidden /> Askıya al
            </Button>
          </>
        }
      >
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-fg-secondary">
          {member.role === "coach" ? <li>{member.studentCount} öğrencisi koçsuz kalır; kendi verilerine erişmeye devam eder. İlişkileri “İlişkiler” sayfasından devredebilirsiniz.</li> : null}
          <li>Üyenin açık oturumları kapanır.</li>
          <li>Askı istediğin zaman kaldırılabilir.</li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function RemoveDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [target, setTarget] = useState("");
  const count = coachLoad(state, member.id);
  const needsTransfer = count > 0;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={`${member.name} kurumdan çıkarılsın mı?`}
        description="Üyelik sona erer; kişinin platform hesabı kendisinde kalır."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              variant="danger"
              disabled={needsTransfer && !target}
              onClick={() => {
                dispatch({ type: "member/remove", id: member.id, transferTo: needsTransfer ? target : undefined });
                toast({ title: `${member.name} kurumdan çıkarıldı`, description: needsTransfer ? `${count} öğrenci devredildi.` : undefined, tone: "success" });
                onClose();
              }}
            >
              <UserMinus aria-hidden /> {needsTransfer ? "Devret ve çıkar" : "Kurumdan çıkar"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {needsTransfer ? <TransferStep member={member} count={count} target={target} onTarget={setTarget} /> : null}
          <ReauthNote />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Roller ve yetkiler ---------------- */

type Cell = "yes" | "no" | "own" | "open";
const MATRIX: { label: string; code: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { label: "Kurum ayarları", code: "org.settings.manage", cells: ["yes", "yes", "no", "no"] },
  { label: "Faturalama", code: "org.billing.manage", cells: ["yes", "no", "no", "open"] },
  { label: "Sahipliği devretme, kurumu kapatma", code: "org.ownership.transfer", cells: ["yes", "no", "no", "no"] },
  { label: "Üye davet etme", code: "org.members.invite", cells: ["yes", "yes", "no", "no"] },
  { label: "Üye yönetimi (rol, askı, çıkarma)", code: "org.members.manage", cells: ["yes", "yes", "no", "no"] },
  { label: "Öğrenci davet etme", code: "org.students.invite", cells: ["yes", "yes", "yes", "open"] },
  { label: "Bütün öğrencileri görme (ayar açıksa)", code: "org.students.view_all", cells: ["yes", "yes", "no", "no"] },
  { label: "Koç atama ve devir", code: "org.relationships.reassign", cells: ["yes", "yes", "no", "no"] },
  { label: "İlişki bitirme", code: "org.relationships.end", cells: ["yes", "yes", "own", "no"] },
  { label: "Şablon yönetimi", code: "org.templates.manage", cells: ["yes", "yes", "own", "no"] },
  { label: "Toplu, isimsiz raporlar", code: "org.reports.view", cells: ["yes", "yes", "no", "open"] },
  { label: "Denetim kaydı", code: "org.audit.view", cells: ["yes", "yes", "no", "no"] },
  { label: "Koç asistanı (öğrenci kapsamı da gerekir)", code: "org.ai.use", cells: ["yes", "yes", "yes", "no"] },
];
const ROLES = ["Sahip", "Yönetici", "Koç", "Personel"] as const;

function MatrixCell({ v, role, perm }: { v: Cell; role: string; perm: string }) {
  if (v === "yes")
    return (
      <span className="inline-flex items-center justify-center text-success">
        <Check className="size-4" aria-hidden />
        <span className="sr-only">{`${role}: ${perm} — var`}</span>
      </span>
    );
  if (v === "own") return <span className="text-meta text-fg-secondary">Yalnızca kendi</span>;
  if (v === "open") return <OpenDecision code="S-Q14" note={`Personel rolünün “${perm}” yetkisi açık karar (SECURITY §4.2).`} />;
  return (
    <span className="inline-flex items-center justify-center text-fg-muted">
      <Minus className="size-4" aria-hidden />
      <span className="sr-only">{`${role}: ${perm} — yok`}</span>
    </span>
  );
}

/** Kurum rolleri → izinler (güvenlik tasarımı). Öğrenci verisi izni kurum rolünden değil, ilişki kapsamından gelir. */
function RoleMatrix() {
  return (
    <section aria-labelledby="roller-yetkiler" className="mt-8">
      <h2 id="roller-yetkiler" className="text-body font-semibold text-fg">
        Roller ve yetkiler
      </h2>
      <p className="mb-3 mt-0.5 text-meta text-fg-muted">Kurum rolü öğrenci verisine erişim vermez: plan, ilerleme, deneme ve mesajlar öğrencinin paylaşım izinlerinden gelir.</p>
      <div className="overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
        <Table label="Roller ve yetkiler tablosu" caption="Kurum rollerinin yetkileri. Onay işareti yetki var, çizgi yetki yok demektir.">
          <thead>
            <tr>
              <Th>Yetki</Th>
              {ROLES.map((r) => (
                <Th key={r} align="center" className="w-28">
                  {r}
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MATRIX.map((row) => (
              <Tr key={row.code}>
                <th scope="row" className="py-2 pl-4 pr-3 text-left font-normal">
                  <span className="block text-sm text-fg">{row.label}</span>
                  <code className="text-xs text-fg-muted">{row.code}</code>
                </th>
                {row.cells.map((c, i) => (
                  <Td key={i} align="center">
                    <MatrixCell v={c} role={ROLES[i]!} perm={row.label} />
                  </Td>
                ))}
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </section>
  );
}
