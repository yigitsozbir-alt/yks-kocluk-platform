"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TERMS_LEAD, TERMS_TITLE, TERMS_VERSION } from "@/lib/terms";
import { LegalDialog, LegalPage } from "./legal-doc";

/*
 * YER TUTUCU. Burada hiçbir hüküm yazmaz; gerçek koşullar hukuk incelemesinden sonra yazılacak. Liste, metinde ele
 * alınması düşünülen konuları sayar; hukuki gereklilik listesi değildir.
 */
const TOPICS = [
  "Kimler hesap açabilir, hesap nasıl kapatılır?",
  "Hizmet neleri kapsar: plan, görev, deneme ve mesaj takibi",
  "Öğrenciden, koçtan, veliden ve kurumdan ne beklenir?",
  "Ücretli paketler, iptal ve iade",
  "Kurallara aykırı kullanımda ne olur?",
  "Koşullar değişirse nasıl haber verilir?",
];

function TermsSummary() {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-fg-secondary">
      <p>Koşullar henüz yazılmadı; burası yer tutucudur. Metinde ele alınması düşünülen konular:</p>
      <ul className="list-disc space-y-1 pl-5">
        {TOPICS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="text-meta text-fg-muted">Sürüm: {TERMS_VERSION}</p>
    </div>
  );
}

export function TermsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <LegalDialog open={open} onOpenChange={onOpenChange} title={TERMS_TITLE} lead={TERMS_LEAD}>
      <TermsSummary />
    </LegalDialog>
  );
}

/** Ayar satırındaki düğme; sayfadan ayrılmadan pencerede açar. */
export function TermsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" size="sm" data-terms-open="" onClick={() => setOpen(true)}>
        Kullanım koşullarını oku
      </Button>
      <TermsDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export function TermsPage() {
  return (
    <LegalPage id="kosullar-baslik" title={TERMS_TITLE} lead={TERMS_LEAD}>
      <TermsSummary />
    </LegalPage>
  );
}
