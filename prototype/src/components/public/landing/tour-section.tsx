import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";
import { ProductTour } from "./product-tour";

/**
 * 2. Nasıl çalışır (#urun): sayfanın merkezindeki ürün tanıtımı. Yedi bölüm, prototipin gerçek ekranları;
 * video hazır olduğunda aynı yerde oynatılır (product-tour.tsx).
 */
export function TourSection() {
  return (
    <section id="urun" aria-labelledby="urun-baslik" className="bg-canvas">
      <div className={cn(SITE_WRAP, "py-16 sm:py-24")}>
        <h2 id="urun-baslik" className="text-headline font-semibold text-fg">
          Bir hazırlık haftası, gerçek ekranlarla
        </h2>
        <p className="mt-4 max-w-2xl text-lead text-fg-secondary">
          Plan, görev, deneme, koç ve veli: yedi bölümde bir haftanın nasıl geçtiğini gör. Her bölümdeki bağlantı o ekranı prototipte açar.
        </p>
        <div className="mt-10 sm:mt-12">
          <ProductTour />
        </div>
      </div>
    </section>
  );
}
