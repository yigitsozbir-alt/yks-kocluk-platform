"use client";

import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { Download, FileText, ScrollText, ShieldCheck, Trash2 } from "lucide-react";
import { useStore, type AccountCtx } from "@/state/store";
import { lastConsent } from "@/state/selectors";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { RadioCards } from "@/components/ui/radio-cards";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { NoticeButton } from "@/components/public/notice";
import { TermsButton } from "@/components/public/terms";
import { formatDateLong, formatTime } from "@/lib/format";

/*
 * Denetim 5.6 — veri indirme ve hesap silme, dört rolün hepsinde (PRD J14, FR-AUTH-07; pilot kapsamında).
 * Faz 1.0'da bu iki işlem yalnızca öğrencide vardı.
 *
 * Buradaki listeler tasarım belgelerindeki kuralların (sahiplik ve yaşam döngüsü matrisi, imha kuralı) arayüz
 * karşılığıdır; hukuki metin değildir ve pencerede "taslak" olarak sunulur.
 * Yapay zekâ sohbetleri listede yok: asistan yalnızca önizlemedir (K5); özellik açılırsa "silinecekler"e eklenmeli. Hiçbir süre söz olarak yazılmaz: bekleme ve saklama süreleri açık karardır (SECURITY §12.1 tablosu
 * "öneri" başlıklıdır). Prototip hiçbir veriyi silmez, dosya üretmez ve hiçbir yere bir şey göndermez.
 *
 * "use client" modülü: yalnızca bileşen dışa aktarılır (Faz 1.2.1, #418 dersi).
 */

interface RightsCopy {
  /** Dosyada neler var */
  exportIncludes: string;
  /** Dosyada neler yok (başkasına ait veri) */
  exportExcludes: string | null;
  csvNote: string;
  /** Satırdaki kısa açıklama */
  deleteSummary: string;
  deleted: string[];
  retained: string[];
  /** Bu işlemden etkilenmeyen, sık sorulan şey */
  unaffected: string | null;
}

const COPY: Record<AccountCtx, RightsCopy> = {
  student: {
    exportIncludes: "Profilin, planların, görevlerin, denemelerin, gün sonu notların ve mesajların.",
    exportExcludes: null,
    csvNote: "Tablo programları için; mesajlar hariç",
    deleteSummary: "Hesabın ve sana ait veriler silinir; koçlarının ve velinin erişimi kapanır.",
    deleted: [
      "Profilin: adın, e-posta adresin, doğum ayı ve yılın, akademik profilin.",
      "Planların, görevlerin ve gün sonu notların.",
      "Deneme sonuçların.",
      "Koçlarınla ilişkilerin ve paylaşım ayarların; koçlarının erişimi kapanır.",
      "Veli bağın; velinin özet erişimi kapanır.",
      "Aboneliğin varsa iptal edilir.",
    ],
    retained: [
      "Mesajların: karşı tarafın sohbetinde “silinmiş kullanıcı” adıyla durur; içerikleri saklama süresi dolunca temizlenir.",
      "Koçunun kurumu adına tuttuğu notlar: kurumun saklama süresi boyunca durur; adın bu notlardan çıkarılır.",
      "Onay kayıtların (ör. aydınlatma metnini okuduğunun bilgisi): gerektiğinde kanıt olarak gösterilebilmesi için saklanır.",
      "Faturalar (ödeme yapıldıysa): yasal süre boyunca, en az kişisel bilgiyle saklanır.",
      "İşlem kayıtları: adın yerine takma bir kimlik yazılır.",
      "Yedek kopyalar: yedekleme döngüsü dolunca kendiliğinden silinir.",
    ],
    unaffected: null,
  },
  coach: {
    exportIncludes: "Profilin, hesap ayarların, kendi şablonların ve yazdığın mesajlar.",
    exportExcludes: "Başkasına ait veriler (ör. öğrencilerinin planları ve denemeleri) bu dosyada yer almaz; o veriler öğrencinin kendi hesabındadır.",
    csvNote: "Tablo programları için; mesajlar hariç",
    deleteSummary: "Hesabın silinir; öğrencilerinle ilişkilerin ve kurum üyeliğin sona erer.",
    deleted: [
      "Profilin: adın, e-posta adresin ve hesap ayarların.",
      "Öğrencilerinle koçluk ilişkilerin; onların verilerine erişimin kapanır.",
      "Kendi şablonların. Kurumun ortak şablonları kurumda kalır.",
      "Kurum üyeliğin.",
      "Aboneliğin varsa iptal edilir.",
    ],
    retained: [
      "Öğrencilerine verdiğin planlar ve görevler: öğrencinin hesabında kalır, silinmez.",
      "Kurum adına yazdığın koç notları: kurumda kalır; kurumun saklama süresi dolunca silinir.",
      "Mesajların: karşı tarafın sohbetinde “silinmiş kullanıcı” adıyla durur; içerikleri saklama süresi dolunca temizlenir.",
      "Onay kayıtların (ör. aydınlatma metnini okuduğunun bilgisi): gerektiğinde kanıt olarak gösterilebilmesi için saklanır.",
      "Faturalar (ödeme yapıldıysa): yasal süre boyunca, en az kişisel bilgiyle saklanır.",
      "İşlem kayıtları: adın yerine takma bir kimlik yazılır.",
      "Yedek kopyalar: yedekleme döngüsü dolunca kendiliğinden silinir.",
    ],
    unaffected: "Öğrencilerinin hesapları ve verileri bu işlemden etkilenmez.",
  },
  guardian: {
    exportIncludes: "Profiliniz, hesap ayarlarınız ve verdiğiniz onayların kaydı.",
    exportExcludes: "Öğrencinin verileri bu dosyada yer almaz; o veriler öğrencinin kendi hesabındadır.",
    csvNote: "Tablo programları için",
    deleteSummary: "Hesabınız silinir; veli bağınız ve öğrencinin özetine erişiminiz sona erer.",
    deleted: ["Profiliniz: adınız, e-posta adresiniz ve hesap ayarlarınız.", "Veli bağınız; öğrencinin özetine erişiminiz kapanır.", "Ödeyicisi olduğunuz abonelik varsa iptal edilir."],
    retained: [
      "Onay kayıtlarınız (verdiğiniz ve reddettiğiniz onaylar, aydınlatma metnini okuduğunuzun bilgisi): gerektiğinde kanıt olarak gösterilebilmesi için saklanır.",
      "Faturalar (ödeme yaptıysanız): yasal süre boyunca, en az kişisel bilgiyle saklanır.",
      "İşlem kayıtları: adınız yerine takma bir kimlik yazılır.",
      "Yedek kopyalar: yedekleme döngüsü dolunca kendiliğinden silinir.",
    ],
    unaffected: "Öğrencinin hesabı ve verileri bu işlemden etkilenmez; silinmez.",
  },
  org: {
    exportIncludes: "Profiliniz ve hesap ayarlarınız.",
    exportExcludes: "Kurumun verileri (üyeler, ilişkiler, koç notları, faturalar) bu dosyada yer almaz; onlar kurumun hesabındadır.",
    csvNote: "Tablo programları için",
    deleteSummary: "Hesabınız silinir; kurumdaki üyeliğiniz sona erer. Kurumun verileri kurumda kalır.",
    deleted: ["Profiliniz: adınız, e-posta adresiniz ve hesap ayarlarınız.", "Kurumdaki üyeliğiniz ve rolünüz."],
    retained: [
      "Kurumun verileri (üyeler, öğrenci ilişkileri, koç notları, şablonlar, faturalar): kurumda kalır.",
      "Onay kayıtlarınız (ör. aydınlatma metnini okuduğunuzun bilgisi): gerektiğinde kanıt olarak gösterilebilmesi için saklanır.",
      "Denetim kaydındaki işlemleriniz: adınız yerine takma bir kimlik yazılır.",
      "Yedek kopyalar: yedekleme döngüsü dolunca kendiliğinden silinir.",
    ],
    unaffected: null,
  },
};

const isFormal = (ctx: AccountCtx) => ctx === "guardian" || ctx === "org";

/** Yeniden doğrulama notu (SECURITY §2.4): veri indirme ve hesap silme son 10 dakikada kimlik doğrulaması ister. */
function StepUpNote({ formal }: { formal: boolean }) {
  return (
    <p className="text-meta text-fg-muted">
      Gerçek üründe bu işlem {formal ? "parolanızı" : "parolanı"} yeniden sorar (iki aşamalı doğrulama açıksa onu da). Prototipte bu adım atlanır.
    </p>
  );
}

function Row({ icon, title, description, badge, action, id }: { icon: ReactNode; title: string; description: ReactNode; badge?: ReactNode; action: ReactNode; id?: string }) {
  return (
    <li id={id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 shrink-0 text-fg-muted [&_svg]:size-5" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-fg">
            {title}
            {badge}
          </p>
          <div className="text-meta text-fg-muted">{description}</div>
        </div>
      </div>
      <div className="shrink-0 pl-8 sm:pl-0">{action}</div>
    </li>
  );
}

/** Kayıtta verilen onayın tarihi ve metnin sürümü. Kayıt ekranından geçmemiş örnek hesaplarda bir şey yazmaz. */
function ConsentNote({ ctx, purpose, label }: { ctx: AccountCtx; purpose: "privacy_notice_ack" | "terms_acceptance"; label: string }) {
  const { state } = useStore();
  const consent = lastConsent(state, ctx, purpose);
  if (!consent) return null;
  return (
    <span className="block" data-consent={purpose}>
      {label}: {formatDateLong(consent.at)} {formatTime(consent.at)}. Sürüm: {consent.version}.
    </span>
  );
}

/**
 * "Gizlilik ve veri" satırları: aydınlatma metni, kullanım koşulları, veri indirme, hesap silme.
 * `linkOnly`: işlemlerin kendisi başka sayfadaysa (öğrencide /ogrenci/gizlilik) yalnızca oraya giden satırı gösterir.
 */
export function DataRightsList({ ctx, linkOnly }: { ctx: AccountCtx; linkOnly?: { href: string; title: string; description: string; label: string } }) {
  const formal = isFormal(ctx);
  const copy = COPY[ctx];
  return (
    <ul className="divide-y divide-line-subtle border-t border-line-subtle" data-rights-list={ctx}>
      <Row
        icon={<FileText />}
        title="Aydınlatma metni"
        description={
          <>
            {formal ? "Hangi verinizi neden işlediğimizin özeti (örnek metin)." : "Hangi verini neden işlediğimizin özeti (örnek metin)."}
            <ConsentNote ctx={ctx} purpose="privacy_notice_ack" label="Okundu" />
          </>
        }
        action={
          <NoticeButton audience={ctx === "student" ? "student" : "formal"} appearance="button">
            Aydınlatma metnini oku
          </NoticeButton>
        }
      />
      <Row
        icon={<ScrollText />}
        title="Kullanım koşulları"
        description={
          <>
            Hizmetin hangi koşullarla kullanıldığı (örnek metin).
            <ConsentNote ctx={ctx} purpose="terms_acceptance" label="Kabul edildi" />
          </>
        }
        action={<TermsButton />}
      />
      {linkOnly ? (
        <Row
          icon={<ShieldCheck />}
          title={linkOnly.title}
          description={linkOnly.description}
          action={
            <Button asChild variant="secondary" size="sm">
              <Link href={linkOnly.href} data-rights-link="">
                {linkOnly.label}
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <Row icon={<Download />} title="Veri indirme" description={copy.exportIncludes} action={<ExportDataDialog ctx={ctx} />} />
          <DeleteRow ctx={ctx} />
        </>
      )}
    </ul>
  );
}

function ExportDataDialog({ ctx }: { ctx: AccountCtx }) {
  const toast = useToast();
  const formal = isFormal(ctx);
  const copy = COPY[ctx];
  const [format, setFormat] = useState<"json" | "csv">("json");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm" data-rights-export="">
          Verilerimi indir
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Verilerimi indir"
        description={formal ? "Üretimde dosya hazırlanınca bildirim alırsınız ve bağlantı sınırlı süre geçerli olur." : "Üretimde dosya hazırlanınca bildirim alırsın ve bağlantı sınırlı süre geçerli olur."}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button onClick={() => toast({ title: "Dışa aktarma isteği alındı (prototip)", description: "Prototipte dosya oluşturulmaz ve hiçbir yere gönderilmez.", tone: "info" })}>Hazırla</Button>
            </DialogClose>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5 text-sm leading-relaxed text-fg-secondary">
            <p>
              <span className="font-medium text-fg">Dosyada olanlar:</span> {copy.exportIncludes}
            </p>
            {copy.exportExcludes ? <p>{copy.exportExcludes}</p> : null}
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-fg">Biçim</p>
            <RadioCards<"json" | "csv">
              label="Dosya biçimi"
              value={format}
              onValueChange={setFormat}
              options={[
                { value: "json", label: "JSON", description: "Makine okunur, tam içerik" },
                { value: "csv", label: "CSV", description: copy.csvNote },
              ]}
            />
          </div>
          <StepUpNote formal={formal} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Hesap silme satırı. Düğme tek bir öğedir ve talep varken "Talebi iptal et" olur: pencere kapanınca odak aynı
 * düğmeye döner (tetikleyici DOM'dan kalkmaz), klavye ve ekran okuyucu kullanıcısı sayfanın başına düşmez.
 */
function DeleteRow({ ctx }: { ctx: AccountCtx }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const formal = isFormal(ctx);
  const copy = COPY[ctx];
  const [open, setOpen] = useState(false);
  const pending = state.deletionRequests[ctx];
  // FR-ORG-02: kurumun en az bir sahibi olmalı. Tek sahip, sahipliği devretmeden ya da kurumu kapatmadan hesabını silemez.
  const owners = state.members.filter((m) => m.role === "owner" && m.status === "active").length;
  const blocked = ctx === "org" && owners <= 1;

  const cancel = () => {
    dispatch({ type: "account/cancelDeletion", ctx });
    toast({ title: "Silme talebi iptal edildi", description: formal ? "Hesabınız açık kalır (prototip: hiçbir veri silinmemişti)." : "Hesabın açık kalır (prototip: hiçbir veri silinmemişti).", tone: "success" });
  };

  return (
    <>
      <Row
        id="hesap-silme"
        icon={<Trash2 />}
        title="Hesap silme"
        badge={
          pending ? (
            <Badge tone="warning" size="sm">
              Silme talebi bekliyor
            </Badge>
          ) : null
        }
        description={
          pending ? (
            <span role="status" data-rights-pending="">
              Talep tarihi: {formatDateLong(pending.requestedAt)}. {formal ? "Bekleme süresi dolana kadar talebi iptal edebilirsiniz" : "Bekleme süresi dolana kadar talebi iptal edebilirsin"}; sürenin uzunluğu henüz belirlenmedi. Prototipte hiçbir veri silinmedi.
            </span>
          ) : (
            copy.deleteSummary
          )
        }
        action={
          <Button
            variant={pending ? "secondary" : "outline"}
            size="sm"
            className={pending ? undefined : "text-danger! hover:text-danger!"}
            data-rights-delete={pending ? "cancel" : "open"}
            onClick={() => (pending ? cancel() : setOpen(true))}
          >
            {pending ? "Talebi iptal et" : "Hesabımı sil"}
          </Button>
        }
      />
      {blocked ? (
        <OwnerBlockedDialog open={open} onOpenChange={setOpen} />
      ) : (
        <DeleteAccountDialog
          ctx={ctx}
          open={open}
          onOpenChange={setOpen}
          onConfirm={() => {
            dispatch({ type: "account/requestDeletion", ctx });
            setOpen(false);
            toast({ title: "Silme talebi alındı (prototip)", description: formal ? "Hiçbir veri silinmedi. Talebi aynı satırdan iptal edebilirsiniz." : "Hiçbir veri silinmedi. Talebi aynı satırdan iptal edebilirsin.", tone: "warning" });
          }}
        />
      )}
    </>
  );
}

function Lists({ ctx }: { ctx: AccountCtx }) {
  const copy = COPY[ctx];
  return (
    <div className="space-y-4" data-rights-lists={ctx}>
      <section aria-labelledby={`sil-${ctx}-silinecek`} className="space-y-1.5">
        <h3 id={`sil-${ctx}-silinecek`} className="text-sm font-semibold text-fg">
          Silinecekler
        </h3>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-fg-secondary" data-rights-deleted="">
          {copy.deleted.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section aria-labelledby={`sil-${ctx}-saklanacak`} className="space-y-1.5">
        <h3 id={`sil-${ctx}-saklanacak`} className="text-sm font-semibold text-fg">
          Bir süre daha saklanacaklar
        </h3>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-fg-secondary" data-rights-retained="">
          {copy.retained.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      {copy.unaffected ? <p className="text-sm leading-relaxed text-fg-secondary">{copy.unaffected}</p> : null}
    </div>
  );
}

function DeleteAccountDialog({ ctx, open, onOpenChange, onConfirm }: { ctx: AccountCtx; open: boolean; onOpenChange: (v: boolean) => void; onConfirm: () => void }) {
  const formal = isFormal(ctx);
  const ackErrId = useId();
  const body = useRef<HTMLDivElement>(null);
  const [ack, setAck] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState<{ text?: string; ack?: string }>({});
  const reset = () => {
    setAck(false);
    setText("");
    setErr({});
  };
  const submit = () => {
    const e: typeof err = {};
    if (text.trim().toLocaleUpperCase("tr-TR") !== "SİL") e.text = formal ? "Onaylamak için SİL yazın." : "Onaylamak için SİL yaz.";
    if (!ack) e.ack = formal ? "Devam etmek için kutuyu işaretleyin." : "Devam etmek için kutuyu işaretle.";
    setErr(e);
    if (e.text || e.ack) {
      // Liste uzun: onay alanı pencerenin kaydırılan bölümünde, görünmeyebilir. İlk hatalı alana odaklan (kaydırır).
      requestAnimationFrame(() => body.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    reset();
    onConfirm();
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent
        modalStrict
        title={formal ? "Hesabınızı silmek istediğinize emin misiniz?" : "Hesabını silmek istediğine emin misin?"}
        description="Bu önizlemede hiçbir şey silinmez. Aşağıdaki liste taslaktır: gerçek üründe neyin silineceğini ve neyin bir süre daha saklanacağını gösterir; hukuk incelemesinden sonra kesinleşecek."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button variant="danger" data-rights-confirm="" onClick={submit}>
              Silme talebini başlat
            </Button>
          </>
        }
      >
        <div className="space-y-4" ref={body}>
          <Lists ctx={ctx} />
          <p className="text-meta leading-relaxed text-fg-muted">
            {formal
              ? "Talebi başlatınca bir bekleme süresi işler; bu süre içinde talebi aynı yerden iptal edebilirsiniz. Bekleme ve saklama sürelerinin uzunluğu henüz belirlenmedi."
              : "Talebi başlatınca bir bekleme süresi işler; bu süre içinde talebi aynı yerden iptal edebilirsin. Bekleme ve saklama sürelerinin uzunluğu henüz belirlenmedi."}{" "}
            <OpenDecision code="Silme" note="Bekleme (geri alma) süresi, erişimlerin hangi anda kapanacağı, saklama süreleri ve reşit olmayan öğrencide veliye bildirim kuralı karar aşamasında (PRD J14, SECURITY §12.1)." />
          </p>
          <Field label={formal ? "Onaylamak için SİL yazın" : "Onaylamak için SİL yaz"} error={err.text}>
            {(a) => (
              <Input
                {...a}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setErr((x) => ({ ...x, text: undefined }));
                }}
                autoComplete="off"
              />
            )}
          </Field>
          <div className="space-y-1.5">
            <Checkbox
              checked={ack}
              onCheckedChange={(v) => {
                setAck(v);
                setErr((x) => ({ ...x, ack: undefined }));
              }}
              invalid={!!err.ack}
              describedBy={err.ack ? ackErrId : undefined}
              label="Bekleme süresi dolduktan sonra bu işlemin geri alınamayacağını anlıyorum."
            />
            {err.ack ? (
              <p id={ackErrId} className="pl-8 text-meta text-danger">
                {err.ack}
              </p>
            ) : null}
          </div>
          <StepUpNote formal={formal} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Kurumun tek sahibi: önce sahiplik devri ya da kurumun kapatılması gerekir (FR-ORG-02). */
function OwnerBlockedDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { state } = useStore();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Önce sahipliği devredin"
        description={`${state.orgSettings.name} kurumunun tek sahibi sizsiniz. Bir kurumun en az bir sahibi olmalıdır; bu yüzden hesabınız şu anda silinemez.`}
        footer={
          <DialogClose asChild>
            <Button variant="secondary">Kapat</Button>
          </DialogClose>
        }
      >
        <div className="space-y-4" data-rights-blocked="">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-fg">Hesabınızı silebilmek için</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-fg-secondary">
              <li>
                sahipliği başka bir yöneticiye devredin (
                <Link href="/kurum/uyeler" className="font-medium text-link underline underline-offset-2 hover:decoration-2">
                  Üyeler ve roller
                </Link>
                ), ya da
              </li>
              <li>
                kurumu kapatın (
                <Link href="/kurum/ayarlar" className="font-medium text-link underline underline-offset-2 hover:decoration-2">
                  Kurum ayarları
                </Link>
                ).
              </li>
            </ul>
            <p className="text-meta text-fg-muted">
              Sahiplik devri bu önizlemede yoktur. <OpenDecision code="FR-ORG-02" note="Sahiplik devrinin adımları (kimin onaylayacağı, bekleme süresi) henüz tasarlanmadı; kural yalnızca “en az bir sahip” olarak yazılı." />
            </p>
          </div>
          <div className="border-t border-line-subtle pt-4">
            <p className="mb-3 text-sm text-fg-secondary">Devirden sonra silme talebi başlatırsanız:</p>
            <Lists ctx="org" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
