"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowLeftRight, CalendarClock, Check, Clock, Info, KeyRound, MessageCircle, ShieldCheck, Unlink, UserRoundCheck, UserRoundPlus, X } from "lucide-react";
import { scopeState, viaOrg } from "@/state/access";
import { endedByText } from "@/state/relationship-end";
import { useStore } from "@/state/store";
import { COACHES, COACH_BURAK, COACH_SELIN, ELIF } from "@/data/elif";
import { pickNextCoach, type AcceptingCoach } from "@/data/matching";
import { SCOPE_META, SCOPE_ORDER } from "@/data/scopes";
import type { CoachChange, CoachChangeReason, Relationship } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardFooter, Section } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { RadioCards } from "@/components/ui/radio-cards";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { cn } from "@/lib/cn";
import { formatDateLong } from "@/lib/format";
import { setPendingInviteCode } from "@/lib/pending-entry";
import { BTN_PHONE, EndReasonText } from "./ended-coaching";

const BILLING_TEXT: Record<Relationship["billing"], string> = {
  org_pays: "Ücreti kurum ödüyor",
  student_pays: "Bireysel abonelik",
  offline: "Ödeme platform dışında",
};

/** "Koçumu değiştir" nedenleri: zorunlu, tek seçim. "Başka bir neden" seçilince kısa açıklama da zorunlu. */
const REASONS: { value: CoachChangeReason; label: string }[] = [
  { value: "plan", label: "Planlar bana uymuyor" },
  { value: "iletisim", label: "İletişimimiz iyi gitmiyor" },
  { value: "gec_yanit", label: "Mesajlarıma geç dönüyor" },
  { value: "ders", label: "Zorlandığım derslerde destek alamıyorum" },
  { value: "diger", label: "Başka bir neden" },
];
const REASON_LABEL = Object.fromEntries(REASONS.map((r) => [r.value, r.label])) as Record<CoachChangeReason, string>;
const NOTE_MAX = 300;

/** Geçmiş koçluğun tarihleri. Eski kayıtta bitiş tarihi olmayabilir. */
function pastDates(rel: Relationship): string {
  if (rel.neverStarted) return `${formatDateLong(rel.since)} tarihinde istendi`;
  return rel.endedAt ? `${formatDateLong(rel.since)} – ${formatDateLong(rel.endedAt)}` : `${formatDateLong(rel.since)} tarihinde başladı; bitiş tarihi kayıtlı değil`;
}

/** Örnek bağlantı kodu biçimi: 10 harf/rakam, 4-4-2 gruplu (güvenlik tasarımı: ≥ 10 karakter, 24 saat, tek kullanım). Prototipte kod doğrulanmaz. */
const CODE_RE = /^[A-Z0-9]{4}-?[A-Z0-9]{4}-?[A-Z0-9]{2}$/;

export function CoachesView() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [ending, setEnding] = useState<Relationship | null>(null);
  const [changing, setChanging] = useState<Relationship | null>(null);
  const [inviteDeclined, setInviteDeclined] = useState(false);
  const rels = state.relationships.filter((r) => r.studentId === ELIF.id);
  const active = rels.filter((r) => r.status !== "ended");
  const past = rels.filter((r) => r.status === "ended");
  // Daha önce ya da şu an çalıştığı koçlar yeniden atanmaz (data/matching.ts).
  const nextCoach = pickNextCoach(rels.map((r) => r.coachId));
  const firstName = ELIF.name.split(" ")[0]!;
  // Davet eden koç sistemce atandıysa davet anlamını yitirir.
  const inviteMoot = active.some((r) => r.coachId === COACH_SELIN.id);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Koçlarım" description="Kiminle çalıştığını ve her koçun neleri görebildiğini buradan yönetirsin. Hesabın ve verilerin her zaman sende kalır." back={{ href: "/ogrenci/daha-fazla", label: "Daha fazla", mobileOnly: true }} />

      <div className="space-y-8">
        <Section title="Etkin koçluk" id="etkin">
          {active.length === 0 ? (
            <Card>
              <CardBody className="space-y-4 pt-5 text-sm text-fg-secondary">
                <p>Şu an etkin bir koçluk ilişkin yok. Koçun yoksa, öğrenci arayan koçlardan biri sana atanabilir. Bir koçtan kod aldıysan aşağıya da girebilirsin.</p>
                {nextCoach ? (
                  <Button
                    size="lg"
                    onClick={() => {
                      const coach = nextCoach;
                      dispatch({ type: "relationship/autoAssign", studentId: ELIF.id, studentFirstName: firstName, coachId: coach.id, coachName: coach.name, minor: ELIF.minor });
                      toast({
                        title: "Koçun atandı",
                        description: ELIF.minor ? `${coach.name}. 18 yaşından küçük olduğun için koçluk, velin onay verince başlar (prototip: bildirim gitmez).` : `${coach.name} ile çalışmaya başladın (prototip: bildirim gitmez).`,
                        tone: "success",
                      });
                    }}
                  >
                    <UserRoundCheck aria-hidden /> Bana koç atansın
                  </Button>
                ) : (
                  <p className="text-fg">Şu an sana atanabilecek, öğrenci arayan bir koç yok. Daha önce çalıştığın koçlar yeniden atanmaz.</p>
                )}
              </CardBody>
            </Card>
          ) : (
            active.map((rel) => {
              const pendingChange = state.coachChanges.find((c) => c.relationshipId === rel.id && c.status === "pending");
              return (
                <ActiveCoachCard
                  key={rel.id}
                  rel={rel}
                  pendingChange={pendingChange}
                  onChange={() => setChanging(rel)}
                  onEnd={() => setEnding(rel)}
                  onWithdraw={() => {
                    if (!pendingChange) return;
                    dispatch({ type: "coachChange/withdraw", id: pendingChange.id });
                    toast({ title: "İstek geri çekildi", description: `${COACHES[rel.coachId]?.name ?? "Koçun"} ile çalışmaya devam ediyorsun.` });
                  }}
                />
              );
            })
          )}
        </Section>

        <Section
          title="Bekleyen davetler"
          id="davetler"
          description="Bir koç seni davet ettiğinde burada görünür. Kabul etmeden önce neleri paylaşacağını seçersin."
        >
          {inviteDeclined || inviteMoot ? (
            <p className="rounded-lg border border-dashed border-line px-4 py-5 text-center text-sm text-fg-muted">Bekleyen davet yok.</p>
          ) : (
            <Card as="article">
              <CardBody className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={COACH_SELIN.name} size="md" tone="coach" />
                  <div className="min-w-0">
                    <p className="font-medium text-fg">{COACH_SELIN.name}</p>
                    <p className="text-meta text-fg-muted">{COACH_SELIN.title} · davet 6 Aralık</p>
                    <p className="mt-1 flex items-center gap-1.5 text-meta text-fg-muted">
                      <Clock className="size-3.5" aria-hidden /> 13 Aralık’a kadar geçerli
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 sm:shrink-0">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setInviteDeclined(true);
                      toast({ title: "Davet reddedildi", description: "Koça yalnızca davetin kabul edilmediği bilgisi gider (prototip: hiçbir şey gönderilmedi).", action: { label: "Geri al", onClick: () => setInviteDeclined(false) } });
                    }}
                  >
                    <X aria-hidden /> Reddet
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/davet?kod=K7QM-4XPT-29">İncele</Link>
                  </Button>
                </div>
              </CardBody>
              <CardFooter className="text-meta text-fg-muted">
                <span>
                  Aynı anda iki koçla çalışmanın kuralları henüz netleşmedi. <OpenDecision code="Q-07" note="Bir öğrencinin aynı anda birden fazla koçla/kurumla etkin ilişkisi olup olamayacağı açık karardır." />
                </span>
              </CardFooter>
            </Card>
          )}
        </Section>

        <ConnectionCode />

        <Section title="Geçmiş ilişkiler" id="gecmis" description="Biten ilişkilerde koçun erişimi kapanır. Planların ve denemelerin sende kalır.">
          {past.length === 0 ? (
            <p className="text-sm text-fg-muted">Geçmiş ilişki yok.</p>
          ) : (
            <ul className="divide-y divide-line-subtle overflow-hidden rounded-card border border-line-subtle bg-surface">
              {past.map((rel) => {
                const c = COACHES[rel.coachId];
                const thread = state.threads.find((t) => t.studentId === rel.studentId && t.coachId === rel.coachId);
                const change = state.coachChanges.find((x) => x.relationshipId === rel.id && x.route === "auto");
                const endedBy = endedByText(rel, c?.name ?? "Koçun");
                return (
                  <li key={rel.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar name={c?.name ?? "Koç"} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-fg">{c?.name}</p>
                        <p className="text-meta text-fg-muted">{c?.orgName}</p>
                        <p className="text-meta text-fg-muted">{pastDates(rel)}</p>
                        <div className="mt-1 space-y-0.5 text-meta text-fg-secondary empty:hidden">
                          {change ? <p>Koçunu değiştirdin. Nedenin: {REASON_LABEL[change.reason]}</p> : endedBy ? <p>{endedBy}.</p> : null}
                          <EndReasonText rel={rel} />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral" size="sm">
                        {rel.neverStarted ? "Başlamadı" : "Sona erdi"}
                      </Badge>
                      {thread ? (
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/ogrenci/mesajlar/${thread.id}`}>Sohbet (salt okunur)</Link>
                        </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>

      <ChangeCoachDialog
        rel={changing}
        nextCoach={nextCoach}
        onOpenChange={(o) => !o && setChanging(null)}
        onConfirm={(rel, reason, note) => {
          setChanging(null);
          const from = COACHES[rel.coachId];
          if (viaOrg(rel)) {
            dispatch({ type: "coachChange/request", relationshipId: rel.id, reason, note });
            toast({ title: "İsteğin gönderildi", description: `${from?.orgName ?? "Kurumun"} yeni koçunu atayınca burada görürsün (prototip: kuruma bildirim gitmez).`, tone: "success" });
            return;
          }
          if (!nextCoach) return;
          dispatch({ type: "coachChange/auto", relationshipId: rel.id, reason, note, studentFirstName: firstName, toCoachId: nextCoach.id, toCoachName: nextCoach.name, minor: ELIF.minor });
          toast({
            title: "Koçun değişti",
            description: ELIF.minor ? `Yeni koçun: ${nextCoach.name}. 18 yaşından küçük olduğun için koçluk, velin onay verince başlar (prototip: bildirim gitmez).` : `Yeni koçun: ${nextCoach.name} (prototip: bildirim gitmez).`,
            tone: "success",
          });
        }}
      />

      <EndRelationshipDialog
        rel={ending}
        onOpenChange={(o) => !o && setEnding(null)}
        onConfirm={(rel) => {
          dispatch({ type: "relationship/end", relationshipId: rel.id });
          setEnding(null);
          if (rel.status === "active") toast({ title: "Koçluk bitti", description: "Koçun erişimi kapandı. Verilerin sende kaldı (prototip: yenilediğinde geri gelir).", tone: "success" });
          else toast({ title: "Koçluktan vazgeçtin", description: "İstek kapandı; koçluk başlamadı (prototip: yenilediğinde geri gelir).", tone: "success" });
        }}
      />
    </div>
  );
}

function ActiveCoachCard({ rel, pendingChange, onChange, onEnd, onWithdraw }: { rel: Relationship; pendingChange?: CoachChange; onChange: () => void; onEnd: () => void; onWithdraw: () => void }) {
  const { state } = useStore();
  const c = COACHES[rel.coachId] ?? { name: COACH_BURAK.name, orgName: "", title: "" };
  // Bağımsız koçta kurum adı koçun kendi adıdır; tekrar yazılmaz.
  const sub = [c.title, c.orgName.startsWith(c.name) ? "" : c.orgName].filter(Boolean).join(" · ");
  const on = SCOPE_ORDER.filter((k) => scopeState(rel, k) === "on");
  const pending = SCOPE_ORDER.filter((k) => scopeState(rel, k) === "pending_guardian");
  const thread = state.threads.find((t) => t.studentId === rel.studentId && t.coachId === rel.coachId);
  return (
    <Card as="article">
      <CardBody className="space-y-4 pt-5">
        <div className="flex items-start gap-3">
          <Avatar name={c.name} size="lg" tone="coach" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-fg">{c.name}</h3>
              {rel.status === "pending_guardian" ? (
                <Badge tone="warning" size="sm" icon={<Clock />}>
                  Veli onayı bekliyor
                </Badge>
              ) : (
                <Badge tone="success" size="sm" icon={<Check />}>
                  Etkin
                </Badge>
              )}
            </div>
            <p className="text-meta text-fg-muted">{sub}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-fg-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="size-3.5" aria-hidden /> {formatDateLong(rel.since)} {rel.status === "active" ? "tarihinden beri" : "tarihinde istendi"}
              </span>
              <span>{BILLING_TEXT[rel.billing]}</span>
              {rel.origin === "auto" ? <span>Koç isteğinle sistem atadı</span> : null}
            </p>
          </div>
        </div>

        {pendingChange ? (
          <Banner
            tone="info"
            title="Koç değişikliği istedin"
            action={
              <Button size="sm" variant="secondary" onClick={onWithdraw}>
                İsteği geri çek
              </Button>
            }
          >
            Nedenin: {REASON_LABEL[pendingChange.reason]}. {c.orgName || "Kurumun"} yeni koçunu atayınca burada görürsün; o zamana kadar {c.name} ile çalışmaya devam edersin.
          </Banner>
        ) : null}

        <div>
          <p className="mb-2 text-meta font-medium text-fg-secondary">{rel.status === "active" ? "Koçun görebildikleri" : "Koçluk başlayınca görebilecekleri"}</p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Açık paylaşımlar">
            {on.map((k) => (
              <li key={k}>
                <Badge tone="neutral">{SCOPE_META[k].label}</Badge>
              </li>
            ))}
            {pending.map((k) => (
              <li key={k}>
                <Badge tone="warning" icon={<Clock />}>
                  {SCOPE_META[k].label} · veli onayı bekliyor
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      </CardBody>
      <CardFooter className="flex-wrap">
        {thread ? (
          <Button asChild variant="secondary" size="sm">
            <Link href={`/ogrenci/mesajlar/${thread.id}`}>
              <MessageCircle aria-hidden /> Mesaj
            </Link>
          </Button>
        ) : null}
        <Button asChild variant="ghost" size="sm">
          <Link href="/ogrenci/gizlilik#paylasim">
            <ShieldCheck aria-hidden /> Paylaşımı düzenle
          </Link>
        </Button>
        {pendingChange ? null : (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={onChange}>
            <ArrowLeftRight aria-hidden /> Koçumu değiştir
          </Button>
        )}
        <Button variant="ghost" size="sm" className={cn("text-danger hover:text-danger", pendingChange && "ml-auto")} onClick={onEnd}>
          <Unlink aria-hidden /> Koçluğu bitir
        </Button>
      </CardFooter>
    </Card>
  );
}

/**
 * "Koçumu değiştir" (ürün sahibi kararı, 12 Aralık 2026). Neden zorunlu; "Başka bir neden"de kısa açıklama da zorunlu.
 * - Bağımsız ya da sistemin atadığı koç: eski ilişki hemen biter, öğrenci arayan koçlardan yenisi atanır
 *   (daha önce çalışılan koçlar seçilmez). 18 yaşından küçükse yeni koçluk veli onayıyla başlar.
 * - Kurum aracılığıyla kurulan ilişki: istek kuruma gider, yeni koçu kurum atar; o zamana kadar ilişki sürer.
 * Neden ve not koça gösterilmez. Değiştirme sıklığına sınır olup olmayacağı açık karardır (TASARIM_KARARLARI.md §19).
 */
function ChangeCoachDialog({ rel, nextCoach, onOpenChange, onConfirm }: { rel: Relationship | null; nextCoach: AcceptingCoach | undefined; onOpenChange: (o: boolean) => void; onConfirm: (rel: Relationship, reason: CoachChangeReason, note?: string) => void }) {
  const [reason, setReason] = useState<CoachChangeReason | "">("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<{ reason?: string; note?: string }>({});
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const c = rel ? (COACHES[rel.coachId] ?? { name: COACH_BURAK.name, orgName: "" }) : undefined;
  const org = rel ? viaOrg(rel) : false;
  const blocked = !!rel && !org && !nextCoach;
  const noteRequired = reason === "diger";
  const reset = () => {
    setReason("");
    setNote("");
    setErr({});
  };
  const submit = () => {
    if (!rel) return;
    if (!reason) return setErr({ reason: "Bir neden seç." });
    if (noteRequired && !note.trim()) {
      setErr({ note: "“Başka bir neden” seçtiğin için kısa bir açıklama yaz." });
      noteRef.current?.focus();
      return;
    }
    onConfirm(rel, reason, note.trim() || undefined);
    reset();
  };
  const keep = (text: string) => (
    <li className="flex gap-2">
      <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {text}
    </li>
  );
  return (
    <Dialog
      open={!!rel}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent
        modalStrict
        title="Koçunu değiştir"
        description={c ? (org ? `${c.name} ile ${c.orgName} aracılığıyla çalışıyorsun. Yeni koçunu kurum atar.` : `Şu anki koçun: ${c.name}. Öğrenci arayan koçlardan biri sana atanır.`) : undefined}
        footer={
          blocked ? (
            <DialogClose asChild>
              <Button variant="secondary">Kapat</Button>
            </DialogClose>
          ) : (
            <>
              <DialogClose asChild>
                <Button variant="secondary">Vazgeç</Button>
              </DialogClose>
              <Button onClick={submit}>
                <ArrowLeftRight aria-hidden /> {org ? "İsteği gönder" : "Koçumu değiştir"}
              </Button>
            </>
          )
        }
      >
        {blocked ? (
          <Banner tone="warning" title="Şu an atanabilecek başka koç yok">
            Öğrenci arayan koçların hepsiyle daha önce çalıştın. İstersen koçluğu bitirebilir ya da bir koçtan aldığın kodla bağlanabilirsin.
          </Banner>
        ) : (
          <div className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-fg">
                Neden değiştirmek istiyorsun?<span className="ml-0.5 text-danger" aria-hidden>*</span>
              </legend>
              <RadioCards
                required
                label="Neden değiştirmek istiyorsun?"
                columns="grid-cols-1"
                value={reason}
                onValueChange={(v) => {
                  setReason(v);
                  setErr({});
                }}
                options={REASONS}
              />
              {err.reason ? (
                <p className="mt-1.5 text-sm text-danger" role="alert">
                  {err.reason}
                </p>
              ) : null}
            </fieldset>
            <Field
              label={noteRequired ? "Kısaca açıkla" : "Eklemek istediğin bir not"}
              required={noteRequired}
              optional={!noteRequired}
              error={err.note}
              hint={`${org ? "Nedenini ve notunu kurum yöneticileri görür; koçun görmez." : "Nedenini ve notunu koçun görmez."} En çok ${NOTE_MAX} karakter.`}
            >
              {(a) => (
                <Textarea
                  {...a}
                  ref={noteRef}
                  value={note}
                  maxLength={NOTE_MAX}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setErr((x) => ({ ...x, note: undefined }));
                  }}
                />
              )}
            </Field>
            <div>
              <p className="mb-2 text-sm font-medium text-fg">Ne olacak?</p>
              {org ? (
                <ul className="space-y-2.5 text-sm text-fg-secondary">
                  {keep(`İsteğin ve nedenin ${c?.orgName ?? "kurumun"} yöneticilerine iletilir; yeni koçunu kurum seçer.`)}
                  {keep(`Yeni koç atanana kadar ${c?.name ?? "koçun"} ile çalışmaya devam edersin.`)}
                  {keep("Planların, görevlerin ve denemelerin sende kalır.")}
                </ul>
              ) : (
                <ul className="space-y-2.5 text-sm text-fg-secondary">
                  {keep("Öğrenci arayan koçlardan biri hemen atanır. Daha önce çalıştığın koçlar seçilmez.")}
                  {keep("Planların, görevlerin ve denemelerin sende kalır.")}
                  <li className="flex gap-2">
                    <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> {rel?.status === "active" ? "Şu anki koçunun erişimi hemen kapanır; sohbetiniz salt okunur olur." : `Bekleyen istek kapanır; ${c?.name ?? "bu koç"} ile koçluk başlamaz.`}
                  </li>
                  {rel?.status === "active" ? <LockedTasksItem /> : null}
                  {ELIF.minor ? (
                    <li className="flex gap-2">
                      <Clock className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> 18 yaşından küçük olduğun için yeni koçluk, velin onay verince başlar.
                    </li>
                  ) : null}
                </ul>
              )}
              {org ? <p className="mt-3 text-meta text-fg-muted">Kurumdan ayrılıp bağımsız bir koçla çalışmak istersen önce koçluğu bitirmen gerekir.</p> : null}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Koçluk bitince ne olacağını anlatan listelerin ortak satırı. Başlamamış koçluğun görevi yoktur; orada yazmaz. */
function LockedTasksItem() {
  return (
    <li className="flex gap-2">
      <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Koçunun atadığı görevler kilitlenir: okuyabilirsin ama bu haftanın ve sonrasının görevlerini de işaretleyemezsin.
    </li>
  );
}

/** Süren koçluk biter ya da onay bekleyen koçluktan vazgeçilir. Başlamamış koçlukta koçun erişimi, görevi ve sohbeti yoktur. */
function EndRelationshipDialog({ rel, onOpenChange, onConfirm }: { rel: Relationship | null; onOpenChange: (o: boolean) => void; onConfirm: (rel: Relationship) => void }) {
  const [ack, setAck] = useState(false);
  const [err, setErr] = useState(false);
  const waiting = !!rel && rel.status !== "active";
  const c = rel ? COACHES[rel.coachId] : undefined;
  return (
    <Dialog
      open={!!rel}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setAck(false);
          setErr(false);
        }
      }}
    >
      <DialogContent
        modalStrict
        title={`${c?.name ?? "Koç"} ile koçluğu bitir`}
        description={waiting ? "Koçluk henüz başlamadı. Bitirirsen istek kapanır ve bu işlem geri alınamaz." : "Koçun erişimi hemen kapanır ve bu işlem geri alınamaz. Yeniden çalışmak için yeni bir davet gerekir."}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary" className={BTN_PHONE}>
                Vazgeç
              </Button>
            </DialogClose>
            <Button
              variant="danger"
              className={BTN_PHONE}
              onClick={() => {
                if (!ack) return setErr(true);
                if (rel) onConfirm(rel);
                setAck(false);
              }}
            >
              Koçluğu bitir
            </Button>
          </>
        }
      >
        <ul className="space-y-2.5 text-sm text-fg-secondary">
          <li className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> Planların, görevlerin ve denemelerin sende kalır{waiting ? "." : "; paylaşılan koç notlarını görmeye devam edersin."}
          </li>
          {rel?.status === "active" ? (
            <>
              <LockedTasksItem />
              <li className="flex gap-2">
                <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Koç artık ilerlemeni, denemelerini ve planını göremez.
              </li>
              <li className="flex gap-2">
                <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Sohbet salt okunur olur; yeni mesaj gönderilemez.
              </li>
            </>
          ) : null}
          {rel && viaOrg(rel) ? (
            <li className="flex gap-2">
              <Info className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden /> {c?.orgName ?? "Kurum"}, koçluğu senin bitirdiğini görür.
            </li>
          ) : null}
        </ul>
        <div className="mt-4">
          <Checkbox
            required
            checked={ack}
            invalid={err}
            onCheckedChange={(v) => {
              setAck(v);
              setErr(false);
            }}
            label={waiting ? "Koçluğun başlamayacağını anlıyorum." : "Koçun erişiminin hemen kapanacağını anlıyorum."}
          />
          {err ? (
            <p className="mt-1.5 pl-7 text-sm text-danger" role="alert">
              Devam etmek için bu kutuyu işaretle.
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ConnectionCode() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Section title="Koç kodu ile bağlan" id="kod" description="Koçun sana bir bağlantı kodu verdiyse buraya gir.">
      <form
        noValidate
        className="flex flex-col gap-3 rounded-card border border-line-subtle bg-surface p-4 shadow-card sm:flex-row sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          const v = code.trim().toLocaleUpperCase("tr-TR");
          if (!v) return setError("Kodu gir.");
          if (!CODE_RE.test(v)) return setError("Kod 10 harf ve rakamdan oluşur (ör. K7QM-4XPT-29).");
          setPendingInviteCode(v);
          router.push("/davet");
        }}
      >
        <div className="flex-1">
          <Field label="Bağlantı kodu" error={error ?? undefined} hint="Kodlar 24 saat geçerli ve tek kullanımlıktır. Prototip: geçerli biçimdeki her kod örnek davete götürür.">
            {(a) => (
              <Input
                {...a}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError(null);
                }}
                placeholder="K7QM-4XPT-29"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                className="num uppercase tracking-wider"
              />
            )}
          </Field>
        </div>
        <Button type="submit" variant="secondary" className="sm:mt-6">
          <KeyRound aria-hidden /> Devam
        </Button>
      </form>
      <p className="flex items-center gap-1.5 text-meta text-fg-muted">
        <UserRoundPlus className="size-3.5" aria-hidden /> Bağımsız çalışmak da mümkün: koçsuz da plan ve deneme takibi yapabilirsin.
      </p>
    </Section>
  );
}
