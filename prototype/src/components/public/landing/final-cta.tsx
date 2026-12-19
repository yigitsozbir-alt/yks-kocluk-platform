import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";
import { Photo } from "./photo";

/**
 * Son çağrı (#basla): üç rol düğmesi ve veli bağlantısı. Fotoğrafın yanında tarafsız metin; başarı hikâyesi ima eden
 * ifade ("kazandı", "hedefine ulaştı") yazılmaz (plan §12). Telefonda önce metin ve düğmeler, sonra fotoğraf.
 * Veliye "siz" diye seslenilir (kayıt ekranındaki dille aynı).
 */
const TEXT_LINK = "inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4 hover:decoration-2";

export function FinalCta() {
  return (
    <section id="basla" aria-labelledby="basla-baslik" className="bg-canvas">
      <div className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16")}>
        <div className="lg:order-last">
          <h2 id="basla-baslik" className="text-headline font-semibold text-fg">
            Hangi rolle başlıyorsun?
          </h2>
          <p className="mt-4 max-w-lg text-lead text-fg-secondary">Hesap oluşturmak bu önizlemede bir şey kaydetmez; akışı baştan sona deneyebilirsin.</p>
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
            <Button asChild size="lg">
              <Link href="/kayit/ogrenci">Öğrenci olarak başla</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/kayit/koc">Koç olarak başla</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/kayit/kurum">Kurumunu yönet</Link>
            </Button>
          </div>
          {/* Bağlantı kendi satırında: cümlenin içinde 44 px'lik dokunma alanı satır aralığını bozuyordu. */}
          <div className="mt-8 max-w-lg border-t border-line-subtle pt-6">
            <p className="text-body text-fg-secondary">
              <span className="font-medium text-fg">Veli misiniz?</span> Veli bağı öğrencinin onayıyla kurulur; çocuğunuzun gönderdiği davet ya da bağlantı koduyla katılırsınız.
            </p>
            <Link href="/kayit/veli" className={cn(TEXT_LINK, "mt-1")}>
              Veli olarak katıl
            </Link>
          </div>
          {/* İletişim: bu önizlemede kanal yok; uydurma adres ya da numara yazılmaz (proje kuralı 8). */}
          <p className="mt-6 max-w-lg text-meta text-fg-muted" data-contact-status="">
            İletişim: bu önizlemede e-posta, telefon ya da form yok; iletişim bilgileri henüz eklenmedi.
          </p>
        </div>
        <Photo id="son-cagri" sizes="(min-width: 1024px) 34rem, calc(100vw - 2.5rem)" className="aspect-[3/2] w-full rounded-card" />
      </div>
    </section>
  );
}
