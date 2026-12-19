import localFont from "next/font/local";

/*
 * Faz 1.3 — yazı tipi yükleme stratejisi (İP-6).
 *
 * Sorun: Inter, @fontsource CSS'i üzerinden yükleniyordu. Tarayıcı yazı tipi dosyasını ancak CSS indirilip
 * ayrıştırıldıktan ve metin yerleştirildikten sonra keşfediyordu; yavaş 4G'de açılış sayfasının LCP'si
 * (ana başlık) yazı tipini bekleyip ~3,1 s'ye çıkıyordu (Faz 1.3 hazırlık ölçümü).
 *
 * Çözüm: aynı iki dosya next/font/local ile verilir. Next.js:
 *   - dosyaları /_next/static/media/ altına içerik özetli adla koyar (kalıcı, değişmez önbellek);
 *   - kök düzen kullandığı için her sayfanın <head>'ine <link rel="preload" as="font"> ekler
 *     (yazı tipi CSS'i beklemeden, HTML ile birlikte istenir).
 *
 * Türkçe için iki alt küme gerekir: latin (ç, ö, ü, ı dahil) ve latin-ext (ğ, ş, İ). Aralıklar @fontsource'taki
 * ile birebir aynıdır; kiril, yunan ve vietnam alt kümeleri hiç indirilmediği için bırakıldı.
 * Yedek yazı tipi ölçü ayarı (adjustFontFallback) kapalı: iki alt kümenin aynı aileyi paylaşabilmesi için
 * ara bir yedek aile eklenmemeli; ölçülen CLS zaten ≤ 0,008.
 *
 * Kaynak: @fontsource-variable/inter 5.3.1 (Inter 4, değişken ağırlık 100–900), SIL Open Font License 1.1
 * (node_modules/@fontsource-variable/inter/LICENSE).
 *
 * Not: next/font yükleyicisi yalnızca doğrudan yazılmış sabitleri kabul eder; unicode-range değerleri bu yüzden
 * değişkene alınmadan satır içinde.
 */

export const interLatin = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-inter-latin",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

export const interLatinExt = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-inter-latin-ext",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
});
