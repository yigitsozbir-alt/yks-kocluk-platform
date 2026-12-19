"use client";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { memo, useDeferredValue, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ModalOpenMark } from "./modal-open-mark";
import { useFocusReturn } from "./focus-return";
import { TYPE } from "@/lib/typography";
import { ALT_EYLEM } from "./toast";

export const Sheet = D.Root;
export const SheetTrigger = D.Trigger;
export const SheetClose = D.Close;

/**
 * Ertelenmiş gövde (Faz 1.3, K8 — INP). İlk oluşturmada boş döner; React, gövdeyi hemen ardından arka
 * planda (kesilebilir geçiş olarak) oluşturur. Böylece panelin çerçevesi — başlık, "Kapat", alt
 * düğmeler — tıklamayla aynı karede çizilir; ağır form içeriği açılış etkileşiminin süresine girmez.
 * Odak davranışı değişmez: Radix, açılışta ilk odaklanabilir öğeye ("Kapat") odaklar ve bu öğe çerçevededir.
 */
const DeferredBody = memo(
  function DeferredBody({ children }: { children: ReactNode; frozen: boolean }) {
    const ready = useDeferredValue(true, false);
    return ready ? children : null;
  },
  // Kapanırken (`frozen`) gövde son çizilen hâliyle kalır; kapanış animasyonu için form yeniden oluşturulmaz.
  (_prev, next) => next.frozen,
);

/**
 * Telefonda alttan, tablet ve masaüstünde sağdan açılan panel.
 * `deferBody`: gövdeyi bir sonraki karede oluşturur (yalnızca içeriği telefonda da paneli dolduran ağır
 * formlarda kullanın; panel baştan son yüksekliğinde, 92dvh, açılır ki gövde gelince zıplamasın).
 * `open`: `deferBody` ile birlikte verilirse panel kapanırken gövde yeniden oluşturulmaz.
 */
export function SheetContent({ title, description, children, footer, className, deferBody, open }: { title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; className?: string; deferBody?: boolean; open?: boolean }) {
  const focusReturn = useFocusReturn();
  return (
    <D.Portal>
      <D.Overlay className="anim-overlay fixed inset-0 z-50 bg-overlay" />
      <D.Content
        onOpenAutoFocus={focusReturn.onOpenAutoFocus}
        onCloseAutoFocus={focusReturn.onCloseAutoFocus}
        className={cn(
          "anim-sheet fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-sheet border border-line bg-raised shadow-dialog",
          "md:inset-y-0 md:left-auto md:right-0 md:h-dvh md:max-h-none md:w-sheet md:rounded-none md:rounded-l-sheet md:border-y-0 md:border-r-0",
          deferBody && "h-[92dvh]",
          className,
        )}
      >
        <ModalOpenMark />
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line md:hidden" aria-hidden />
        <div className="flex items-start gap-3 border-b border-line-subtle px-dialog pb-4 pt-4 md:pt-dialog">
          <div className="min-w-0 flex-1">
            <D.Title className={TYPE.dialogTitle}>{title}</D.Title>
            {description ? <D.Description className="mt-1 text-sm text-fg-secondary">{description}</D.Description> : null}
          </div>
          <D.Close aria-label="Kapat" className="-mr-1.5 inline-flex size-control-sm items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg">
            <X className="size-4" aria-hidden />
          </D.Close>
        </div>
        {/* `relative`: gövdedeki mutlak konumlu öğeler (sr-only metin, görünmez "gönder" düğmesi) gövdeye bağlanır ve onunla kayar. */}
        <div className="relative min-h-0 flex-1 overflow-y-auto px-dialog py-4">{deferBody ? <DeferredBody frozen={open === false}>{children}</DeferredBody> : children}</div>
        {footer ? <div {...ALT_EYLEM} className="pb-safe flex flex-col-reverse gap-2 border-t border-line-subtle px-dialog py-4 sm:flex-row sm:justify-end">{footer}</div> : null}
      </D.Content>
    </D.Portal>
  );
}
