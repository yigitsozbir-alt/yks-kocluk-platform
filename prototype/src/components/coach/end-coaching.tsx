"use client";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { Check, Info, Unlink, X } from "lucide-react";
import { useStore } from "@/state/store";
import { viaOrg } from "@/state/access";
import { END_NOTE_MAX, END_REASONS, endInputErrors } from "@/state/relationship-end";
import type { EndReason, Relationship } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { RadioCards } from "@/components/ui/radio-cards";
import { useToast } from "@/components/ui/toast";

const BTN_PHONE = "max-sm:h-control-lg max-sm:min-h-control-lg";

/**
 * Koçun koçluğu bitirdiği yer: öğrenci sayfasında "Kapsam" sekmesinin sonu. Yanlışlıkla bitirmeye karşı: düğme ayrı bir
 * sekmede durur, pencere dışarı tıklamayla kapanmaz, neden seçili gelmez, onay kutusu ister ve odak bitiren düğmede başlamaz.
 */
export function EndCoaching({ rel, name, drafts }: { rel: Relationship; name: string; /** Koçun atamadığı taslakların sayısı. */ drafts: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Section title="Koçluğu bitir" id="kocluk-bitir" className="border-t border-line-subtle pt-5" description="Bu öğrenciyle çalışmayı bırakıyorsan koçluğu buradan bitirirsin. Erişimin hemen kapanır; öğrencinin kayıtları kendi hesabında kalır.">
      <div>
        <Button variant="outline" className={`text-danger! hover:text-danger! ${BTN_PHONE}`} onClick={() => setOpen(true)}>
          <Unlink aria-hidden /> Koçluğu bitir
        </Button>
      </div>
      <EndCoachingDialog rel={rel} name={name} drafts={drafts} open={open} onOpenChange={setOpen} />
    </Section>
  );
}

interface Errors {
  reason?: string;
  note?: string;
  ack?: string;
}

function EndCoachingDialog({ rel, name, drafts, open, onOpenChange }: { rel: Relationship; name: string; drafts: number; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { dispatch } = useStore();
  const router = useRouter();
  const toast = useToast();
  const [reason, setReason] = useState<EndReason | "">("");
  const [note, setNote] = useState("");
  const [ack, setAck] = useState(false);
  const [err, setErr] = useState<Errors>({});
  const [leaving, startLeaving] = useTransition();
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const noteRequired = reason === "diger";

  const close = (o: boolean) => {
    onOpenChange(o);
    if (o) return;
    setReason("");
    setNote("");
    setAck(false);
    setErr({});
  };

  /** Pencere uzun, ekran kısa olabilir: eksik alana gidilir ve uyarısı da (alanın ilk açıklaması) görünür yere getirilir. */
  const goTo = (selector: string) =>
    requestAnimationFrame(() => {
      const field = body.current?.querySelector<HTMLElement>(selector);
      field?.focus();
      const warning = field?.closest("[aria-describedby]")?.getAttribute("aria-describedby")?.split(" ")[0];
      if (warning) document.getElementById(warning)?.scrollIntoView({ block: "nearest" });
    });

  const submit = () => {
    if (leaving) return;
    const found: Errors = { ...endInputErrors({ reason, note }), ...(ack ? {} : { ack: "Devam etmek için bu kutuyu işaretle." }) };
    setErr(found);
    if (found.reason) return goTo('[role="radio"]');
    if (found.note) return goTo("textarea");
    if (found.ack) return goTo('[role="checkbox"]');
    if (!reason) return;
    // Bitiş ile listeye dönüş aynı geçişte işlenir: arada "Bu öğrenciyi göremiyorsun" ekranı görünmez.
    startLeaving(() => {
      dispatch({ type: "relationship/coachEnd", relationshipId: rel.id, reason, note });
      router.push("/koc");
    });
    toast({ title: "Koçluk bitti", description: `${name} artık listende değil. Kayıtları kendi hesabında duruyor (prototip: yenilediğinde geri gelir).`, tone: "success" });
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        modalStrict
        phone="sheet"
        title={`${name} ile koçluğu bitir`}
        description="Erişimin hemen kapanır ve bu işlem geri alınamaz. Yeniden çalışmak için yeni bir davet gerekir."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary" className={BTN_PHONE}>
                Vazgeç
              </Button>
            </DialogClose>
            <Button variant="danger" loading={leaving} className={BTN_PHONE} onClick={submit}>
              Koçluğu bitir
            </Button>
          </>
        }
      >
        <div ref={body} className="space-y-5">
          <fieldset>
            <legend className="text-sm font-medium text-fg">
              Neden bitiriyorsun?
              <span className="ml-0.5 text-danger" aria-hidden>
                *
              </span>
            </legend>
            {/* Uyarı seçeneklerin üstünde durur: altında kalsa kısa ekranda ilk seçenekle birlikte görünmez. */}
            {err.reason ? (
              <p id={`${id}-neden`} className="mt-0.5 scroll-mt-8 text-meta text-danger" role="alert">
                {err.reason}
              </p>
            ) : null}
            <p id={`${id}-ipucu`} className="mb-2 mt-0.5 text-meta text-fg-muted">
              Öğrenci seçtiğin nedeni görür.
            </p>
            <RadioCards
              required
              label="Neden bitiriyorsun?"
              columns="grid-cols-1"
              value={reason}
              onValueChange={(v) => {
                setReason(v);
                setErr((x) => ({ ...x, reason: undefined, note: undefined }));
              }}
              options={END_REASONS}
              describedBy={err.reason ? `${id}-neden ${id}-ipucu` : `${id}-ipucu`}
            />
          </fieldset>

          <Field
            label={noteRequired ? "Kısaca açıkla" : "Öğrenciye not"}
            required={noteRequired}
            optional={!noteRequired}
            error={err.note}
            hint={`Öğrenci bu notu görür. Sağlık, aile ya da ödeme bilgisi yazma. En çok ${END_NOTE_MAX} karakter.`}
          >
            {(a) => (
              <Textarea
                {...a}
                value={note}
                maxLength={END_NOTE_MAX}
                onChange={(e) => {
                  setNote(e.target.value);
                  setErr((x) => ({ ...x, note: undefined }));
                }}
              />
            )}
          </Field>

          <div>
            <h3 className="mb-2 text-sm font-medium text-fg">Ne olacak?</h3>
            <ul className="space-y-2.5 text-sm text-fg-secondary">
              <li className="flex gap-2">
                <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Öğrenci listenden çıkar. Planını, denemelerini ve notlarını artık göremezsin.
              </li>
              <li className="flex gap-2">
                <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Sohbet kapanır: sen göremezsin, öğrenci yalnızca okur.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> Atadığın görevler öğrencide geçmiş kayıt olarak kalır ve kilitlenir; bu haftanın ve sonrasının görevleri de işaretlenemez.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> Öğrencinin girdiği kayıtlar, denemeleri ve paylaştığın notlar silinmez.
              </li>
              {drafts > 0 ? (
                <li className="flex gap-2">
                  <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Atamadığın {drafts} taslak öğrenciye gitmez.
                </li>
              ) : null}
              {viaOrg(rel) ? (
                <li className="flex gap-2">
                  <Info className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden /> Kurum, koçluğu senin bitirdiğini görür; seçtiğin nedeni ve notunu görmez.
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-1.5">
            <Checkbox
              required
              checked={ack}
              invalid={!!err.ack}
              describedBy={err.ack ? `${id}-onay` : undefined}
              onCheckedChange={(v) => {
                setAck(v);
                setErr((x) => ({ ...x, ack: undefined }));
              }}
              label="Erişimimin hemen kapanacağını anlıyorum."
            />
            {err.ack ? (
              <p id={`${id}-onay`} className="pl-8 text-meta text-danger" role="alert">
                {err.ack}
              </p>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
