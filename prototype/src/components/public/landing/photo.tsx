import { preload } from "react-dom";
import { cn } from "@/lib/cn";
import { HERO_FRAMES, HERO_SCHEME_MEDIA, HERO_TIMES, PHOTO_BASE } from "./hero-photo";

/**
 * Ana sayfa fotoğrafları (temsilî: yapay zekâ ile üretildi, kişiler gerçek değildir; altbilgide yazar).
 * Yalnızca atmosfer içindir; bilgi taşımadıkları için alt metinleri boştur. Uygulama ekranları her zaman
 * gerçek ekran görüntüsüdür (shot.tsx).
 * Dosyaları scripts/gorsel-hazirla.mjs üretir (public/tanitim/foto/, AVIF + WebP). Büyütme yoktur:
 * her fotoğraf en çok kaynağının yarısı genişliğinde gösterilir (retina ekranda keskin kalsın diye).
 */
const BASE = PHOTO_BASE;

export type PhotoId = "ogrenci" | "koc" | "kurum" | "veli" | "masa" | "son-cagri";

const srcSet = (name: string, widths: readonly number[], format: "avif" | "webp") => widths.map((w) => `${BASE}/${name}-${w}.${format} ${w}w`).join(", ");

const WIDE = [480, 768, 1152] as const;

export function Photo({ id, sizes, className }: { id: PhotoId; sizes: string; className?: string }) {
  return (
    <picture className={cn("block overflow-hidden bg-subtle", className)}>
      <source type="image/avif" srcSet={srcSet(id, WIDE, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(id, WIDE, "webp")} sizes={sizes} />
      <img src={`${BASE}/${id}-768.webp`} width={1536} height={1024} alt="" loading="lazy" decoding="async" data-photo={id} className="h-full w-full object-cover" />
    </picture>
  );
}

/**
 * Hero kadrajı: 1024 px ve üstünde dikey fotoğraf, altında yatay. Açık temada gündüz, koyu temada akşam.
 * Dosya ve boyut listesi hero-photo.ts'tedir; ana sayfada temaya uyan dosya <head> içinde önyüklenir (LCP).
 */
export function HeroPhoto({ className }: { className?: string }) {
  const { tall, wide } = HERO_FRAMES;
  // <head>'e dört önyükleme bağlantısı (React bunları stil dosyasından önce yazar). media: kadraj + sistem teması;
  // tarayıcı yalnızca tutan bağlantının dosyasını, <picture> ile aynı aday listesinden seçerek indirir (hero-photo.ts).
  for (const [scheme, t] of [[HERO_SCHEME_MEDIA.light, HERO_TIMES.light], [HERO_SCHEME_MEDIA.dark, HERO_TIMES.dark]] as const) {
    for (const f of [tall, wide]) {
      preload(`${BASE}/${f.name}-${t}-${f.widths[1]}.avif`, {
        as: "image",
        type: "image/avif",
        fetchPriority: "high",
        imageSrcSet: srcSet(`${f.name}-${t}`, f.widths, "avif"),
        imageSizes: f.sizes,
        media: `${scheme} and ${f.preloadMedia}`,
      });
    }
  }
  return (
    <>
      {([HERO_TIMES.light, HERO_TIMES.dark] as const).map((t) => (
        <picture key={t} className={cn("h-full w-full", t === HERO_TIMES.light ? "block dark:hidden" : "hidden dark:block", className)}>
          <source media={tall.media} type="image/avif" srcSet={srcSet(`${tall.name}-${t}`, tall.widths, "avif")} sizes={tall.sizes} />
          <source media={tall.media} type="image/webp" srcSet={srcSet(`${tall.name}-${t}`, tall.widths, "webp")} sizes={tall.sizes} />
          <source type="image/avif" srcSet={srcSet(`${wide.name}-${t}`, wide.widths, "avif")} sizes={wide.sizes} />
          <source type="image/webp" srcSet={srcSet(`${wide.name}-${t}`, wide.widths, "webp")} sizes={wide.sizes} />
          <img
            src={`${BASE}/${wide.name}-${t}-768.webp`}
            width={1536}
            height={1024}
            alt=""
            loading="lazy"
            fetchPriority="high"
            decoding="async"
            data-photo={`hero-${t}`}
            className="h-full w-full object-cover"
          />
        </picture>
      ))}
    </>
  );
}
