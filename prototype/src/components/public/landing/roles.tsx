import Link from "next/link";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";
import { LaptopFrame, PhoneFrame } from "./device-frame";
import { Photo, type PhotoId } from "./photo";
import type { ShotId } from "./shots";

/**
 * 3. Dört rol. Kartlar iki anlamlı sıraya dizilir: üstte öğrenci ve velisi (telefon ekranları), altta koç ve kurum
 * (bilgisayar ekranları). Birincil kitle öğrenci olduğu için öğrenci kartı en geniş olandır. Böylece dört kart
 * birbirinin kopyası olmaz; cihaz da rolün ürünü nerede kullandığını söyler.
 *
 * Fotoğraflar yalnızca atmosferdir (kişiler gerçek değildir, ad ve unvan yazılmaz). Cihazın içindeki ekran,
 * o rolün gerçek panelinin örnek veriyle çekilmiş görüntüsüdür.
 */
type Role = {
  id: string;
  title: string;
  text: string;
  href: string;
  link: string;
  photo: PhotoId;
  shot: ShotId;
  device: "telefon" | "dizustu";
  span: string;
  photoSizes: string;
};

const ROLES: readonly Role[] = [
  {
    id: "ogrenci",
    title: "Öğrenci",
    text: "Planını, denemelerini ve hedefini tek yerden izler. Koçunun neyi göreceğine kendisi karar verir.",
    href: "/ogrenci",
    link: "Öğrenci panelini incele",
    photo: "ogrenci",
    shot: "plan",
    device: "telefon",
    span: "lg:col-span-7",
    photoSizes: "(min-width: 1024px) 40rem, (min-width: 768px) 50vw, calc(100vw - 2.5rem)",
  },
  {
    id: "veli",
    title: "Veli",
    text: "Haftalık toplu özeti ve verdiği onayları görür. Mesajları ve gün sonu notlarını görmez.",
    href: "/veli",
    link: "Veli panelini incele",
    photo: "veli",
    shot: "veli",
    device: "telefon",
    span: "lg:col-span-5",
    photoSizes: "(min-width: 1024px) 28rem, (min-width: 768px) 50vw, calc(100vw - 2.5rem)",
  },
  {
    id: "koc",
    title: "Koç",
    text: "Öğrencilerinin haftasını tek listede görür ve plan atar. Dikkat isteyen öğrenciyi sabit kurallarla fark eder.",
    href: "/koc",
    link: "Koç panelini incele",
    photo: "koc",
    shot: "koc",
    device: "dizustu",
    span: "lg:col-span-6",
    photoSizes: "(min-width: 1024px) 34rem, (min-width: 768px) 50vw, calc(100vw - 2.5rem)",
  },
  {
    id: "kurum",
    title: "Kurum",
    text: "Koltukları, koç atamalarını ve kurum geneli eğilimi izler. Öğrencilerin mesajlarını ve notlarını görmez.",
    href: "/kurum",
    link: "Kurum panelini incele",
    photo: "kurum",
    shot: "kurum",
    device: "dizustu",
    span: "lg:col-span-6",
    photoSizes: "(min-width: 1024px) 34rem, (min-width: 768px) 50vw, calc(100vw - 2.5rem)",
  },
];

export function Roles() {
  return (
    <section id="roller" aria-labelledby="roller-baslik" className="bg-canvas">
      <div className={cn(SITE_WRAP, "py-16 sm:py-24")}>
        <div className="max-w-2xl">
          <h2 id="roller-baslik" className="text-headline font-semibold text-fg">
            Her rolün kendi paneli
          </h2>
          <p className="mt-4 text-lead text-fg-secondary">Öğrenci, veli, koç ve kurum aynı platformu kullanır ama aynı ekranı görmez. Her panel, o kişinin gerçekten yaptığı işe göre kurulu.</p>
        </div>
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
          {ROLES.map((r) => (
            <RoleCard key={r.id} role={r} />
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Kartın tamamı tıklanır (bağlantının ::after katmanı kartı kaplar); odak halkası kartın çevresine çizilir.
 * Fareyle üzerine gelince 2 px yükselir; hareket azaltmada yükselmez.
 */
function RoleCard({ role }: { role: Role }) {
  return (
    <li
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-card border border-line-subtle bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-line motion-reduce:hover:translate-y-0",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus",
        role.span,
      )}
      data-role-card={role.id}
    >
      {/* Cihaz fotoğrafın alt kenarından yükselir; alt kısmı kenarda kesilir, ekranın üstündeki ana bilgi görünür. */}
      <div className="relative h-64 overflow-hidden bg-subtle sm:h-72">
        <Photo id={role.photo} sizes={role.photoSizes} className="h-full w-full" />
        {role.device === "telefon" ? (
          <PhoneFrame shot={role.shot} sizes="11rem" className="absolute bottom-0 right-6 w-40 translate-y-[36%] sm:right-8 sm:w-44" />
        ) : (
          <LaptopFrame shot={role.shot} sizes="(min-width: 1024px) 22rem, (min-width: 768px) 31vw, 70vw" className="absolute bottom-0 right-6 w-[74%] translate-y-[20%] sm:right-8 md:w-[64%]" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <h3 className="text-2xl font-semibold tracking-tight text-fg">{role.title}</h3>
        <p className="mt-2 max-w-md text-body text-fg-secondary">{role.text}</p>
        <Link
          href={role.href}
          className="mt-auto inline-flex min-h-11 items-center self-start pt-3 font-medium text-link underline-offset-4 after:absolute after:inset-0 after:content-[''] group-hover:underline focus-visible:outline-hidden"
        >
          {role.link}
        </Link>
      </div>
    </li>
  );
}
