import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/cn";

/** Herkese açık sayfaların içerik genişliği (public-shell.tsx içindeki WRAP bu sabittir). */
export const SITE_WRAP = "mx-auto w-full max-w-site px-5 sm:px-8";

/** Şeridin her sayfada aynı olan cümlesi. tests/preview.cjs bu metni arar. */
export const PREVIEW_STRIP_TEXT = "Veriler örnektir, yazdıkların kaydedilmez. Gerçek parolanı yazma.";

/**
 * Önizleme şeridi: her sayfanın en üstünde, atlama bağlantısından hemen sonra durur.
 * - Odaklanabilir öğe içermez; klavye sırasını ve odak sayılarını değiştirmez.
 * - Sayfayla birlikte kayar (yapışkan değildir); panellerde üst çubuktaki "Prototip" etiketi görünür kalır.
 * - Sunucuda üretilir; istemci betiği gerektirmez.
 * `extra`: yalnızca herkese açık sayfalarda eklenen ikinci cümle ("Ad ve logo geçicidir.").
 */
export function PreviewStrip({ extra, className, innerClassName }: { extra?: string; className?: string; innerClassName?: string }) {
  return (
    <div role="note" aria-label="Önizleme uyarısı" data-preview-strip="" className={cn("border-b border-line-subtle bg-subtle", className)}>
      <p className={cn("flex items-start gap-2 py-2 text-meta text-fg-secondary", innerClassName)}>
        <FlaskConical className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden />
        <span>
          <strong className="font-medium text-fg">Önizleme.</strong> {PREVIEW_STRIP_TEXT}
          {extra ? ` ${extra}` : null}
        </span>
      </p>
    </div>
  );
}

/**
 * Herkese açık sayfalardaki şerit. Ayrıca adres parametresi okuyan sayfaların (davet, doğrulama, iki aşamalı)
 * `Suspense` yedeği olarak kullanılır: bu sayfaların ilk HTML'i içerik taşımaz; şerit yine de HTML'de bulunur ve
 * içerik yüklendiğinde aynı yerde kalır (yerleşim kayması olmaz).
 */
export function PublicPreviewStrip() {
  return <PreviewStrip extra="Ad ve logo geçicidir." innerClassName={SITE_WRAP} />;
}
