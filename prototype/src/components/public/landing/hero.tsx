import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";
import { PhoneFrame } from "./device-frame";
import { HeroPhoto } from "./photo";

const TEXT_LINK = "inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4 hover:decoration-2";

/**
 * 1. Giriş. Başlık onaylı slogandır; açıklama üç yolu adlandırır (tek başına, koçla,
 * kurumla). İkinci düğme paketlere gider; ilk ekrandaki tek somut bilgi desteklenen sınavlardır.
 * Telefonda: metin → düğmeler → yatay fotoğraf ve küçük telefon (en büyük öğe başlık kalır).
 * 1024 px ve üstünde: solda metin, sağda dikey fotoğraf; telefon fotoğrafın sol alt köşesine biner.
 * Hareket: yüklemede yalnızca bir kez (metin ve telefon); fotoğraf hareket etmez.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-baslik" className="border-b border-line-subtle">
      <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-12 pb-14 pt-10 sm:pt-14 lg:min-h-[calc(100svh-7rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:py-12")}>
        <div className="anim-enter max-w-xl">
          <p className="text-sm font-medium text-fg-secondary">YKS hazırlığı için koçluk platformu</p>
          {/* İki cümle ayrı satır bloğu: dar ekranda her cümle kendi içinde kırılır, cümleler birbirine karışmaz.
              Aradaki boşluk görünmez ama ekran okuyucu ve metin kopyalama iki cümleyi ayrı okur. */}
          <h1 id="hero-baslik" className="mt-4 text-display font-semibold text-fg">
            <span className="block">Hedefin belli.</span>{" "}
            <span className="block">Yol haritan hazır.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lead leading-relaxed text-fg-secondary sm:text-xl sm:leading-relaxed">
            Haftalık planın, görevlerin ve deneme netlerin tek yerde. Tek başına çalışabilir, bir koçla ilerleyebilir ya da kurumunla kullanabilirsin.
          </p>
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
            <Button asChild size="lg">
              <Link href="/kayit/ogrenci">Öğrenci olarak başla</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <a href="#paketler">Paketleri incele</a>
            </Button>
          </div>
          <p className="mt-6 text-sm text-fg-secondary" data-hero-fact="">
            Şimdilik yalnızca YKS: TYT, AYT ve YDT.
          </p>
          <p className="mt-5 flex flex-wrap items-center gap-x-4 text-sm text-fg-secondary">
            <span className="basis-full sm:basis-auto">Koçlar ve kurumlar için:</span>
            <Link href="/kayit/koc" className={TEXT_LINK}>
              Koç olarak başla
            </Link>
            <Link href="/kayit/kurum" className={TEXT_LINK}>
              Kurumunu yönet
            </Link>
          </p>
        </div>

        <div className="relative mx-auto mb-[9%] w-full max-w-[44rem] lg:mx-0 lg:mb-0 lg:flex lg:max-w-none lg:justify-end">
          <div className="relative aspect-[3/2] w-full lg:aspect-[2/3] lg:h-[min(42rem,calc(100svh-13rem))] lg:w-auto" data-hero-visual="">
            <div className="h-full w-full overflow-hidden rounded-card bg-subtle">
              <HeroPhoto />
            </div>
            <PhoneFrame shot="bugun" sizes="(min-width: 1024px) 15rem, 26vw" className="anim-enter-late absolute -bottom-[9%] left-[5%] w-[27%] lg:-bottom-6 lg:-left-[24%] lg:w-[52%]" />
          </div>
        </div>
      </div>
    </section>
  );
}
