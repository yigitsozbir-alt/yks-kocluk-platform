"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { PublicShell, WRAP } from "./public-shell";

/* Aydınlatma metni ve kullanım koşullarının ortak penceresi ile sayfası. Metnin kendisi notice.tsx ve terms.tsx içindedir. */

/** Metni pencerede gösterir. `footer` verilmezse tek düğme "Kapat"tır. */
export function LegalDialog({ open, onOpenChange, title, lead, footer, children }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; lead: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={title}
        description={lead}
        footer={
          footer ?? (
            <DialogClose asChild>
              <Button variant="secondary">Kapat</Button>
            </DialogClose>
          )
        }
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Herkese açık sayfa; altbilgideki bağlantının hedefi. */
export function LegalPage({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <PublicShell>
      <section aria-labelledby={id} className="border-b border-line-subtle">
        <div className={cn(WRAP, "py-14 lg:py-20")}>
          <h1 id={id} className="max-w-3xl text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-fg-secondary">{lead} Bu sayfa, metnin sitede nerede duracağını ve her ekrandan nasıl açılacağını gösterir.</p>
          <Banner tone="prototype" title="Önizleme" className="mt-8 max-w-3xl">
            Bu sitede yazdıkların kaydedilmez ve hiçbir yere gönderilmez; bütün ekranlar örnek veriyle çalışır.
          </Banner>
        </div>
      </section>
      <section aria-label="Özet" className="bg-surface">
        <div className={cn(WRAP, "py-12 lg:py-14")}>
          <div className="max-w-3xl">
            {children}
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
