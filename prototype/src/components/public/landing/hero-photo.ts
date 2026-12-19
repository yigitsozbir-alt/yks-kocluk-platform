/**
 * Giriş fotoğrafının dosyaları ve boyutları. Liste tek yerde dursun diye buradadır:
 * - photo.tsx (HeroPhoto): <picture> kaynakları ve <head> içindeki önyükleme bağlantıları;
 * - HERO_PRELOAD_SCRIPT: kullanıcı sistemden farklı bir tema seçtiyse doğru dosyanın önyüklemesi.
 *
 * Neden önyükleme: iki tema için iki fotoğraf da sayfada durur, görünmeyeni indirilmesin diye ikisi de tembel yüklenir
 * (loading="lazy"). Tembel görsel ancak yerleşim hesaplanınca istenir; en büyük öğe (LCP) bu fotoğraf olduğu için
 * yavaş bağlantıda geç boyanıyordu (ölçüm: p75 2804 ms).
 *
 * Neden bildirimsel bağlantı: <head>'deki satır içi betikler stil dosyası inene kadar çalışmaz; betikle eklenen
 * önyükleme yavaş 4G'de fotoğraf isteğini ≈ 0,9 s geciktiriyordu. <link rel="preload" media> ise HTML'in ilk
 * parçasıyla görülür. Tema varsayılan olarak sistemden gelir; dört bağlantının media koşulu (kadraj + sistem teması)
 * yalnızca görünecek dosyayı indirir. Sistemden farklı tema seçmiş kullanıcıda doğru dosyayı tema ön betiği önyükler;
 * o durumda sistem temasının dosyası da bir kez iner (bilinen bedel).
 * AVIF desteklemeyen tarayıcı önyüklemeyi atlar (type) ve WebP'yi her zamanki gibi görsel isteğiyle alır.
 */
export const PHOTO_BASE = "/tanitim/foto";

export const HERO_FRAMES = {
  /** 1024 px ve üstü: dikey kadraj. */
  tall: { name: "hero-dikey", widths: [480, 768, 1024], sizes: "28rem", media: "(min-width: 1024px)", preloadMedia: "(min-width: 1024px)" },
  /** Altında: yatay kadraj. (preloadMedia: <picture> dikey kaynağın media koşulu tutmayınca yatayı seçer; bağlantı aynısını söyler.) */
  wide: { name: "hero-yatay", widths: [480, 768, 1152, 1536], sizes: "(min-width: 768px) 44rem, calc(100vw - 2.5rem)", preloadMedia: "(max-width: 1023.98px)" },
} as const;

/** Açık temada gündüz, koyu temada akşam fotoğrafı. */
export const HERO_TIMES = { light: "gunduz", dark: "aksam" } as const;

/** Önyükleme bağlantısının tema koşulu: sistem teması (next-themes varsayılanı "system"). */
export const HERO_SCHEME_MEDIA = { light: "(prefers-color-scheme: light)", dark: "(prefers-color-scheme: dark)" } as const;

const F = HERO_FRAMES;
const json = (v: unknown) => JSON.stringify(v).replace(/"/g, "'");

/**
 * Tema ön betiğinin ARDINDAN çalışır (src/app/early-scripts.tsx): <html> sınıfı o anda doğru temayı taşır.
 * Yalnızca ana sayfada ve yalnızca seçili tema sistem temasından farklıysa iş yapar (öteki durumda <head>'deki
 * bildirimsel bağlantı doğru dosyayı zaten istemiştir). Hata olursa sessizce geçer (fotoğraf yine tembel yüklenir).
 */
export const HERO_PRELOAD_SCRIPT =
  "try{var p=location.pathname,d=document.documentElement.classList.contains('dark');" +
  `if((p==='/'||p==='/index.html')&&d!==matchMedia('${HERO_SCHEME_MEDIA.dark}').matches){` +
  `var t=d?'${HERO_TIMES.dark}':'${HERO_TIMES.light}',` +
  `w=matchMedia('${F.tall.media}').matches,` +
  `f=w?{n:'${F.tall.name}',x:${json(F.tall.widths)},s:'${F.tall.sizes}'}:{n:'${F.wide.name}',x:${json(F.wide.widths)},s:'${F.wide.sizes}'},` +
  "l=document.createElement('link');l.rel='preload';l.as='image';l.type='image/avif';" +
  "l.setAttribute('fetchpriority','high');" +
  `l.setAttribute('imagesrcset',f.x.map(function(x){return '${PHOTO_BASE}/'+f.n+'-'+t+'-'+x+'.avif '+x+'w'}).join(', '));` +
  "l.setAttribute('imagesizes',f.s);l.setAttribute('data-hero-preload','');document.head.appendChild(l)}}catch(e){}";
