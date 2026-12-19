"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { OpenDecision } from "@/components/domain/open-decision";
import { cn } from "@/lib/cn";
import { NOTICE_LEAD, NOTICE_TITLE } from "@/lib/notice";
import { PublicShell, WRAP } from "./public-shell";

/**
 * Aydınlatma metni özeti kime hitap ediyor: öğrenci ("sen"), yetişkin roller ("siz") ya da ikisi birden.
 * Giriş ekranı ve herkese açık sayfa bütün rollere açık olduğu için iki bölümü birlikte gösterir.
 */
export type NoticeAudience = "student" | "formal" | "both";

/*
 * ÖRNEK ÖZET. Bu cümleler Faz 1.0'dan beri kayıt formundaki pencerede duruyordu; buraya taşındı, değiştirilmedi.
 * Gerçek aydınlatma metni hukuk incelemesinden sonra yazılacak.
 */
const STUDENT = [
  "Hesabını açmak için e-posta adresini, görünen adını ve doğum ayı/yılını işliyoruz. Okul adı ve T.C. kimlik numarası istenmez.",
  "Plan, görev ve deneme verilerin senin hesabındadır. Bir koçla çalışırsan, koç yalnızca senin açtığın paylaşımları görür.",
  "18 yaşından küçüksen bazı işlemler velinin onayını gerektirir. Verilerini istediğin an indirebilir veya hesabını silebilirsin.",
];
const FORMAL = [
  "Hesabınızı açmak için adınızı, e-posta adresinizi ve kurum hesabında kurum adını işliyoruz. T.C. kimlik numarası istenmez.",
  "Öğrencinin plan, görev ve deneme verileri öğrencinin hesabındadır. Ödeme yapmak bu verilere erişim vermez; neyi göreceğinizi öğrencinin paylaşım tercihleri belirler.",
  "Verilerinizi istediğiniz an indirebilir veya hesabınızı silebilirsiniz.",
];

/**
 * Özetin gövdesi. `consentNote`: kayıt formundaki "okudum" kutusuna bağlı pencerede, okundu kaydının açık rıza
 * olmadığını söyleyen dipnotu ekler.
 */
export function NoticeSummary({ audience, consentNote, headingLevel = 3 }: { audience: NoticeAudience; consentNote?: boolean; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const id = useId();
  const paragraphs = (items: string[]) => items.map((t) => <p key={t}>{t}</p>);
  return (
    <div className="space-y-3 text-sm leading-relaxed text-fg-secondary">
      {audience === "both" ? (
        <>
          <section aria-labelledby={`${id}-ogrenci`} className="space-y-3">
            <H id={`${id}-ogrenci`} className="text-body font-semibold text-fg">
              Öğrenciler için
            </H>
            {paragraphs(STUDENT)}
          </section>
          <section aria-labelledby={`${id}-yetiskin`} className="space-y-3 border-t border-line-subtle pt-4">
            <H id={`${id}-yetiskin`} className="text-body font-semibold text-fg">
              Koçlar, kurumlar ve veliler için
            </H>
            {paragraphs(FORMAL)}
          </section>
        </>
      ) : (
        paragraphs(audience === "formal" ? FORMAL : STUDENT)
      )}
      {consentNote ? (
        <p className="text-meta text-fg-muted">
          Okundu bilgisi bir kayıt olarak tutulur; bu, açık rıza anlamına gelmez. <OpenDecision code="HUKUK" note="Aydınlatma metni ve açık rıza gerektiren işlemlerin listesi hukuk incelemesiyle kesinleşecek (SECURITY §13)." />
        </p>
      ) : null}
    </div>
  );
}

/** Özeti pencerede gösterir. `footer` verilmezse tek düğme "Kapat"tır. */
export function NoticeDialog({ open, onOpenChange, audience, consentNote, footer }: { open: boolean; onOpenChange: (v: boolean) => void; audience: NoticeAudience; consentNote?: boolean; footer?: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={NOTICE_TITLE}
        description={NOTICE_LEAD}
        footer={
          footer ?? (
            <DialogClose asChild>
              <Button variant="secondary">Kapat</Button>
            </DialogClose>
          )
        }
      >
        <NoticeSummary audience={audience} consentNote={consentNote} />
      </DialogContent>
    </Dialog>
  );
}

/**
 * Özeti pencerede açan düğme. Sayfadan ayrılmadığı için formlara yazılanlar kaybolmaz (giriş ekranı).
 * `appearance="link"`: bağlantı görünümlü, dokunma hedefi en az 44 px yüksekliğinde (giriş formunun altı).
 * `appearance="button"`: ayar satırlarındaki diğer işlemlerle aynı görünümde ikincil düğme (hesap ayarları).
 */
export function NoticeButton({ audience, children = "Aydınlatma metnini oku", className, appearance = "link" }: { audience: NoticeAudience; children?: ReactNode; className?: string; appearance?: "link" | "button" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {appearance === "button" ? (
        <Button variant="secondary" size="sm" data-notice-open="" onClick={() => setOpen(true)} className={className}>
          {children}
        </Button>
      ) : (
        <button type="button" data-notice-open="" onClick={() => setOpen(true)} className={cn("inline-flex min-h-11 items-center text-sm font-medium text-link underline underline-offset-4 hover:decoration-2", className)}>
          {children}
        </button>
      )}
      <NoticeDialog open={open} onOpenChange={setOpen} audience={audience} />
    </>
  );
}

/** Herkese açık sayfa: altbilgideki "Aydınlatma metni" bağlantısının hedefi. Her sayfadan tek tıkla ulaşılır. */
export function NoticePage() {
  return (
    <PublicShell>
      <section aria-labelledby="aydinlatma-baslik" className="border-b border-line-subtle">
        <div className={cn(WRAP, "py-14 lg:py-20")}>
          <h1 id="aydinlatma-baslik" className="max-w-3xl text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
            {NOTICE_TITLE}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-fg-secondary">{NOTICE_LEAD} Bu sayfa, metnin sitede nerede duracağını ve her ekrandan nasıl açılacağını gösterir.</p>
          <Banner tone="prototype" title="Önizleme" className="mt-8 max-w-3xl">
            Bu sitede yazdıkların kaydedilmez ve hiçbir yere gönderilmez; bütün ekranlar örnek veriyle çalışır.
          </Banner>
        </div>
      </section>
      <section aria-label="Özet" className="bg-surface">
        <div className={cn(WRAP, "py-12 lg:py-14")}>
          <div className="max-w-3xl">
            <NoticeSummary audience="both" headingLevel={2} />
            <p className="mt-8 text-sm text-fg-secondary">
              Hesabın varsa aynı özeti <span className="font-medium text-fg">Hesap ayarları → Gizlilik ve veri</span> bölümünde de bulursun; verilerini indirme ve hesabını silme adımları oradadır.
            </p>
            <div className="mt-6">
              <Button asChild variant="secondary">
                <Link href="/">Ana sayfaya dön</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
