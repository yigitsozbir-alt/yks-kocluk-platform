"use client";
import { useCallback, useId, useLayoutEffect, useRef, type ChangeEvent, type ChangeEventHandler, type ComponentProps, type ReactNode, type Ref } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { TYPE } from "@/lib/typography";

export const fieldControlClass =
  "w-full rounded-control border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-muted transition-colors duration-150 " +
  "hover:border-fg-muted focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus " +
  "aria-[invalid=true]:border-danger-solid aria-[invalid=true]:focus-visible:outline-danger-solid disabled:cursor-not-allowed disabled:bg-subtle disabled:text-fg-muted";

type TextControl = HTMLInputElement | HTMLTextAreaElement;

/** Alanın kendi onChange işleyicisine verilecek en yalın değişiklik olayı (işleyiciler yalnızca target.value okur). */
function changeEventFor<T extends TextControl>(el: T): ChangeEvent<T> {
  const native = new Event("input", { bubbles: true });
  return {
    nativeEvent: native,
    target: el,
    currentTarget: el,
    type: "change",
    bubbles: true,
    cancelable: false,
    defaultPrevented: false,
    eventPhase: 3,
    isTrusted: false,
    timeStamp: native.timeStamp,
    preventDefault() {},
    stopPropagation() {},
    isDefaultPrevented: () => false,
    isPropagationStopped: () => false,
    persist() {},
  };
}

/**
 * Sayfa hazır olmadan (uygulama JS'i gelmeden önce) yazılan metni korur.
 *
 * Sorun: React, sunucudan gelen alanı devralırken (hydration) DOM'daki değeri bırakır ama bileşenin durumunu
 * güncellemez; durum boş kalır ve form ilk kez yeniden çizildiğinde (ör. kullanıcı başka alana yazınca) yazılan metin
 * silinir, doğrulama da alanı boş sayar. Tarayıcının otomatik doldurduğu ya da geri yüklediği değerlerde de aynısı olur.
 *
 * Çözüm: alan ilk yerleştiğinde DOM'daki değer React'in bildiği değerden farklıysa alanın kendi onChange işleyicisi
 * o değerle bir kez çağrılır; durum yazılan metne eşitlenir. Bu, yerleşim etkisinde yapılır: aynı işlemde, boyamadan
 * ve başka her yeniden çizimden önce. DOM'a hiç yazılmaz; imleç, seçim ve klavyenin yazım durumu yerinde kalır.
 * İstemcide sonradan kurulan alanlarda (pencereler, site içi geçişler) DOM değeri zaten eşit olduğundan bir şey yapmaz.
 *
 * Kapsam: değeri dışarıdan yönetilen (value + onChange) metin alanları. İşleyiciye gerçek bir React olayı değil,
 * yukarıdaki yalın olay verilir; bu projedeki işleyicilerin tamamı yalnızca e.target.value okur.
 * Denetim: tests/hydration.cjs ("erken-yazma" senaryosu).
 */
function usePreHydrationValue<T extends TextControl>(
  value: string | number | readonly string[] | undefined,
  onChange: ChangeEventHandler<T> | undefined,
  outerRef: Ref<T> | undefined,
) {
  const innerRef = useRef<T | null>(null);
  const atMount = useRef<{ value: typeof value; onChange: typeof onChange } | null>({ value, onChange });

  useLayoutEffect(() => {
    const el = innerRef.current;
    const first = atMount.current;
    atMount.current = null;
    if (!el || !first || first.value == null || !first.onChange) return;
    if (el.value === String(first.value)) return;
    try {
      first.onChange(changeEventFor(el));
    } catch (err) {
      // React'in olay işleyicilerindeki gibi: hata çizimi bozmasın, ama sessizce de yutulmasın.
      queueMicrotask(() => {
        throw err;
      });
    }
  }, []);

  return useCallback(
    (node: T | null) => {
      innerRef.current = node;
      if (typeof outerRef === "function") {
        const cleanup = outerRef(node);
        if (typeof cleanup === "function") {
          return () => {
            innerRef.current = null;
            cleanup();
          };
        }
      } else if (outerRef) {
        outerRef.current = node;
      }
    },
    [outerRef],
  );
}

export function Input({ className, ref, ...props }: ComponentProps<"input">) {
  const setRef = usePreHydrationValue<HTMLInputElement>(props.value, props.onChange, ref);
  return <input ref={setRef} className={cn(fieldControlClass, "h-control-field", className)} {...props} />;
}

/** autoGrow: içerikle birlikte büyüyen tek satırlık yazma alanı (mesaj kutusu). */
export function Textarea({ className, autoGrow, ref, ...props }: ComponentProps<"textarea"> & { autoGrow?: boolean }) {
  const setRef = usePreHydrationValue<HTMLTextAreaElement>(props.value, props.onChange, ref);
  return (
    <textarea
      ref={setRef}
      className={cn(fieldControlClass, "py-2.5 leading-relaxed", autoGrow ? "field-sizing-content max-h-40 min-h-11 resize-none text-body" : "min-h-24 resize-y", className)}
      {...props}
    />
  );
}

export interface FieldA11y {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
}

export interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  optional?: boolean;
  className?: string;
  labelAction?: ReactNode;
  children: (a11y: FieldA11y) => ReactNode;
}

/** Etiket + ipucu + hata iletişimi; hata ekran okuyucuya aria-describedby ile bağlanır. */
export function Field({ label, hint, error, required, optional, className, labelAction, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className={TYPE.label}>
          {label}
          {required ? <span className="ml-0.5 text-danger" aria-hidden>*</span> : null}
          {optional ? <span className="ml-1.5 text-xs font-normal text-fg-muted">(isteğe bağlı)</span> : null}
        </label>
        {labelAction}
      </div>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined, "aria-required": required || undefined })}
      {error ? (
        <p id={errId} className="flex items-start gap-1.5 text-meta text-danger">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className={TYPE.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
