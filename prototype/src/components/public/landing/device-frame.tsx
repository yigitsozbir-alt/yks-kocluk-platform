import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ThemedShot } from "./shot";
import type { ShotId } from "./shots";

/**
 * CSS ile çizilmiş cihaz çerçeveleri (görsel dosyası yok). Ekran görüntüsü esnetilmez: ekran alanı çekimle
 * aynı en-boy oranındadır (telefon 390 × 844, dizüstü 1280 × 800).
 * Telefonun köşe ve kenar ölçüleri yüzdeyle verilir: çerçeve 100 px de olsa 260 px de olsa aynı görünür.
 * Bu bir donanım çizimidir; arayüz token'ı değildir (TASARIM_KARARLARI.md §17).
 */

/**
 * Çerçeve, "Örnek veri" etiketi için kendini konumlandırır (`relative`). Çağıran `absolute`, `fixed` ya da `sticky`
 * verirse onunki kullanılır: `cn` çakışan sınıfları ayıklamaz ve iki konum sınıfı birlikte olursa CSS'te sonra gelen
 * (`relative`) kazanır; cihaz o zaman fotoğrafın üstüne binmek yerine altına düşer.
 */
const POSITION = /(?:^|\s)(?:absolute|fixed|sticky)(?=\s|$)/;
function frameClass(className?: string) {
  return className && POSITION.test(className) ? className : cn("relative", className);
}

/** Her çerçevenin üstündeki etiket: ekrandaki veriler prototipin örnek verisidir (proje kuralı 8). */
export function SampleTag({ className }: { className?: string }) {
  return (
    <span className={cn("pointer-events-none absolute z-10 inline-flex h-5 items-center whitespace-nowrap rounded-md border border-line bg-surface px-1.5 text-caption font-medium text-fg-secondary shadow-xs", className)}>
      Örnek veri
    </span>
  );
}

export function PhoneFrame({ shot, sizes = "16rem", tag = true, decorative, className, children }: { shot?: ShotId; sizes?: string; tag?: boolean; decorative?: boolean; className?: string; children?: ReactNode }) {
  return (
    <div className={frameClass(className)} data-device="telefon">
      {tag ? <SampleTag className="-top-2.5 left-1/2 -translate-x-1/2" /> : null}
      <div className="rounded-[15%/7%] bg-black p-[3.5%] shadow-lg ring-1 ring-line-strong">
        <div className="relative aspect-[390/844] overflow-hidden rounded-[11%/5.1%] bg-canvas">{shot ? <ThemedShot id={shot} sizes={sizes} decorative={decorative} /> : children}</div>
      </div>
    </div>
  );
}

export function LaptopFrame({ shot, sizes = "36rem", tag = true, className }: { shot: ShotId; sizes?: string; tag?: boolean; className?: string }) {
  return (
    <div className={frameClass(className)} data-device="dizustu">
      {tag ? <SampleTag className="-top-2.5 left-4" /> : null}
      <div className="rounded-t-lg bg-black p-[1.6%] pb-[2.4%] shadow-lg ring-1 ring-line-strong">
        <div className="relative aspect-[1280/800] overflow-hidden rounded-xs bg-canvas">
          <ThemedShot id={shot} sizes={sizes} />
        </div>
      </div>
      <div className="relative -mx-[5%] h-2 rounded-b-md bg-line-strong sm:h-2.5" aria-hidden>
        <span className="absolute left-1/2 top-0 h-1 w-[16%] -translate-x-1/2 rounded-b-sm bg-line" />
      </div>
    </div>
  );
}
