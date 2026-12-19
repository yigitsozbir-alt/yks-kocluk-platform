import { cn } from "@/lib/cn";
import { DEVICE, SHOTS, shotFallback, shotSrcSet, type ShotId, type ShotTheme } from "./shots";

/**
 * Tek temanın ekran görüntüsü (AVIF + WebP). Statik dışa aktarmada Next'in görsel iyileştirmesi çalışmadığı için
 * <img> doğrudan kullanılır; dosyaları ve genişlikleri scripts/ekran-goruntuleri.mjs üretir.
 *
 * sizes: çerçevenin ekrandaki CSS genişliği (tarayıcı 1× ve 2× dosya arasında buna göre seçer).
 * display: <picture> öğesinin görünürlük sınıfları. cn() çakışan sınıfları ayıklamadığı için tek yerden verilir.
 */
export function ShotPicture({
  id,
  theme,
  sizes,
  alt,
  loading = "lazy",
  display = "block",
}: {
  id: ShotId;
  theme: ShotTheme;
  sizes: string;
  alt: string;
  loading?: "lazy" | "eager";
  display?: string;
}) {
  const d = DEVICE[SHOTS[id].device];
  return (
    <picture className={cn("h-full w-full", display)}>
      <source type="image/avif" srcSet={shotSrcSet(id, theme, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={shotSrcSet(id, theme, "webp")} sizes={sizes} />
      <img
        src={shotFallback(id, theme)}
        width={d.width}
        height={d.height}
        alt={alt}
        loading={loading}
        decoding="async"
        data-shot={id}
        data-shot-theme={theme}
        className="block h-full w-full object-cover object-top"
      />
    </picture>
  );
}

/**
 * Gerçek panel ekranı, iki temada: etkin olmayan temanınki CSS ile gizlenir (display: none). İkisi de
 * `loading="lazy"` olduğu için gizli olan hiç indirilmez; tema değiştirilince öteki o anda yüklenir.
 */
export function ThemedShot({ id, sizes, decorative }: { id: ShotId; sizes: string; decorative?: boolean }) {
  const alt = decorative ? "" : SHOTS[id].alt;
  return (
    <>
      <ShotPicture id={id} theme="acik" sizes={sizes} alt={alt} display="block dark:hidden" />
      <ShotPicture id={id} theme="koyu" sizes={sizes} alt={alt} display="hidden dark:block" />
    </>
  );
}
