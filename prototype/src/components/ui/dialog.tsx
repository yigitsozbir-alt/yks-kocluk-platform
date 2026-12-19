"use client";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ModalOpenMark } from "./modal-open-mark";
import { useFocusReturn } from "./focus-return";
import { TYPE } from "@/lib/typography";
import { ALT_EYLEM } from "./toast";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

const SIZE = { sm: "max-w-dialog-sm", md: "max-w-dialog-md", lg: "max-w-dialog-lg" } as const;

export interface DialogContentProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof SIZE;
  /** Yıkıcı onaylarda dışarı tıklayınca kapanmasın */
  modalStrict?: boolean;
  /** Escape'e basıldığında; `preventDefault` pencereyi açık tutar (ör. satır düzenlenirken Escape yalnızca düzenlemeyi kapatsın). */
  onEscapeKeyDown?: (e: KeyboardEvent) => void;
  /**
   * Telefonda (640 px altı) alttan açılan çekmece: tam genişlik, ekranın altına yaslı; başlık ve alt düğmeler
   * sabit, yalnızca orta içerik kayar. Açıklama, başlığı büyütmesin diye içeriğin başında görünür (ekran okuyucu
   * yine pencerenin açıklaması olarak duyar). iPhone'un üst ve alt güvenli alanları gözetilir. Masaüstü değişmez.
   */
  phone?: "sheet";
  className?: string;
}

/** Alt güvenli alan (ana ekran çubuğu) kadar boşluk; en az 0,75 rem. */
const SAFE_BOTTOM = "max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]";

export function DialogContent({ title, description, children, footer, size = "md", modalStrict, onEscapeKeyDown, phone, className }: DialogContentProps) {
  const focusReturn = useFocusReturn();
  const sheet = phone === "sheet";
  const descInBody = sheet && !!description && !!children;
  return (
    <D.Portal>
      <D.Overlay className="anim-overlay fixed inset-0 z-50 bg-overlay" />
      <D.Content
        onOpenAutoFocus={focusReturn.onOpenAutoFocus}
        onCloseAutoFocus={focusReturn.onCloseAutoFocus}
        onPointerDownOutside={modalStrict ? (e) => e.preventDefault() : undefined}
        onEscapeKeyDown={onEscapeKeyDown}
        aria-describedby={description ? undefined : undefined}
        className={cn(
          "anim-pop fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-card border border-line bg-raised shadow-dialog",
          SIZE[size],
          sheet &&
            "max-sm:top-auto max-sm:m-0 max-sm:h-auto max-sm:max-h-[calc(100dvh_-_max(0.5rem,env(safe-area-inset-top)))] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:rounded-t-sheet max-sm:border-x-0 max-sm:border-b-0",
          className,
        )}
      >
        <ModalOpenMark />
        {sheet ? <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" aria-hidden /> : null}
        <div className={cn("flex shrink-0 items-start gap-3 px-dialog pb-2 pt-dialog", sheet && "max-sm:border-b max-sm:border-line-subtle max-sm:pb-3 max-sm:pt-3")}>
          <div className="min-w-0 flex-1">
            <D.Title className={TYPE.dialogTitle}>{title}</D.Title>
            {description ? <D.Description className={cn("mt-1", TYPE.bodySecondary, descInBody && "max-sm:sr-only")}>{description}</D.Description> : null}
          </div>
          <D.Close aria-label="Kapat" className="-mr-1.5 -mt-1 inline-flex size-control-sm items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg">
            <X className="size-4" aria-hidden />
          </D.Close>
        </div>
        {children ? (
          // `flex-auto` (1 1 auto), `flex-1` (1 1 0%) DEĞİL. Pencerenin yüksekliği içeriğe göre belirlenir (`h-fit`); WebKit
          // (iPhone Safari) bu durumda 0% tabanını gerçekten 0 sayar ve gövdeyi yalnızca dolgusu kadar (24 px) bırakır:
          // içerik başlık ile alt bölüm arasında kaybolur. `auto` taban her motorda içeriğin boyudur; pencere en büyük
          // yüksekliğine ulaşınca gövde küçülür (`min-h-0`) ve kendi içinde kayar.
          // `relative`: gövdedeki mutlak konumlu öğeler (sr-only metin, görünmez "gönder" düğmesi, dosya girişi) gövdeye
          // bağlanır ve onunla kayar. Yoksa pencerenin kendisine bağlanıp onu taşırırlar; pencere `overflow-hidden` olsa da
          // odakla ya da programla kayar ve başlık ile "Kapat" ekranın dışına çıkar. tests/pencere-mobil.cjs ikisini de denetler.
          <div className={cn("relative min-h-0 flex-auto overflow-y-auto px-dialog py-3", sheet && "max-sm:overscroll-contain", sheet && !footer && SAFE_BOTTOM)}>
            {descInBody ? (
              // Görünen kopya; ekran okuyucu açıklamayı başlıktaki (gizli) özgün metinden bir kez duyar.
              <p aria-hidden className={cn("mb-3 sm:hidden", TYPE.bodySecondary)}>
                {description}
              </p>
            ) : null}
            {children}
          </div>
        ) : null}
        {footer ? <div {...ALT_EYLEM} className={cn("flex shrink-0 flex-col-reverse gap-2 border-t border-line-subtle px-dialog py-4 sm:flex-row sm:justify-end", sheet && "max-sm:pt-3", sheet && SAFE_BOTTOM)}>{footer}</div> : null}
      </D.Content>
    </D.Portal>
  );
}
