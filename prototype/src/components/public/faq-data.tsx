import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Sık sorulan sorular: tek kaynak. Ana sayfa iki grubu da, paket sayfası yalnızca "Ödeme ve üyelik" grubunu gösterir.
 * Cevaplar panellerdeki metinlerden ve paket verisinden alınır (scopes.ts varsayılanları, guardians-view.tsx,
 * packages/data.ts). Karara bağlanmamış konular açıkça "henüz belirlenmedi" ya da "öneriliyor" diye yazılır; herkese
 * açık sayfada karar kodu gösterilmez.
 * Hukuki bir hak (cayma, iade süresi vb.) varsayılarak yazılmaz.
 */
export type FaqItem = { id: string; q: string; a: ReactNode };
export type FaqGroup = { id: "kullanim" | "odeme"; title: string; items: readonly FaqItem[] };

const TEXT_LINK = "font-medium text-link underline underline-offset-4 hover:decoration-2";

export const FAQ_GROUPS: readonly FaqGroup[] = [
  {
    id: "kullanim",
    title: "Kullanım ve gizlilik",
    items: [
      {
        id: "kocsuz",
        q: "Koç olmadan kullanabilir miyim?",
        a: "Evet. Öğrenci Platformu tek başına çalışmak içindir: planını kendin kurar, görevlerini ve denemelerini takip edersin. İstediğinde bir koçla bağlanabilirsin.",
      },
      {
        id: "koc-bulma",
        q: "Koçumu nasıl bulurum?",
        a: "Koçun yoksa, kurulumun son adımında ya da Koçlarım sayfasında “Bana koç atansın” dersin; öğrenci arayan koçlardan biri sana atanır. Koçunun davetiyle ya da kurumunun atamasıyla da bağlanabilirsin. 18 yaşından küçüksen koçluk, velin onay verince başlar.",
      },
      {
        id: "kim-gorur",
        q: "Verilerimi kim görür?",
        a: "Koçun yalnızca senin açtığın alanları görür. Başta açık olanlar: plan ve görevler, görev ilerlemesi, deneme sonuçları ve mesajlaşma. Başta kapalı olanlar: gün sonu notların, önceki denemelerin ve koçunun senin adına deneme girmesi. Kapatmak hemen geçerli olur; açmak yeni onay ister.",
      },
      {
        id: "veli",
        q: "Velim ne görür?",
        a: "Bağlı koçunun ve kurumunun adını, ilişki durumunu, haftalık toplu özeti (ör. plan tamamlama oranı) ve kendi verdiği onayların geçmişini görür. Mesajlarını, gün sonu notlarını ve yapay zekâ sohbetlerini göremez.",
      },
      {
        id: "koc-degisimi",
        q: "Koçumu beğenmezsem değiştirebilir miyim?",
        a: "Evet. Koçlarım sayfasında “Koçumu değiştir”i seçip nedenini belirtirsin; nedenini koçun görmez. Bağımsız bir koçla çalışıyorsan öğrenci arayan başka bir koç atanır; kurumun aracılığıyla çalışıyorsan yeni koçunu kurum atar. Planların, görevlerin ve denemelerin sende kalır; yeni koçun önceki denemelerini ancak sen “Önceki denemeler” iznini açarsan görür. 18 yaşından küçüksen yeni koçluk, velin onay verince başlar.",
      },
      {
        id: "sinavlar",
        q: "Hangi sınavlara hazırlanabilirim?",
        a: "Şimdilik yalnızca YKS: TYT, AYT ve YDT. KPSS, DGS ve LGS planlanıyor; bu sürümde yoklar.",
      },
      {
        id: "gercek-mi",
        q: "Bu site gerçek mi?",
        a: "Bu bir arayüz önizlemesi. Ekranlardaki kişiler, netler ve tarihler örnek veridir; yazdıkların kaydedilmez. Gerçek kimlik doğrulama, ödeme, e-posta ya da yapay zekâ bağlantısı yoktur.",
      },
    ],
  },
  {
    id: "odeme",
    title: "Ödeme ve üyelik",
    items: [
      {
        id: "ucret",
        q: "Ücretli mi, fiyatlar ne kadar?",
        a: (
          <>
            Fiyatlar henüz belirlenmedi ve bu önizlemede satın alma yoktur. Paketlerin kapsamı ve önerilen ödeme dönemleri{" "}
            <Link href="/fiyatlandirma" className={TEXT_LINK}>
              Paketler ve karşılaştırma
            </Link>{" "}
            sayfasında.
          </>
        ),
      },
      {
        id: "kim-oder",
        q: "Ödemeyi kim yapar?",
        a: "Öğrenci Platformu’nu sen, 18 yaşından küçüksen velin öder; Kurumsal Çözüm’ü kurum öder. Kişisel Koçluk’ta ücretin kime ve nasıl ödeneceği henüz belirlenmedi.",
      },
      {
        id: "odeme-erisim",
        q: "Ödemeyi velim ya da kurumum yaparsa verilerimi görür mü?",
        a: "Hayır. Ödeme yapmak veri erişimi vermez; kimin neyi göreceğini senin paylaşım tercihlerin belirler.",
      },
      {
        id: "deneme-suresi",
        q: "Deneme süresi var mı?",
        a: "Kart istemeyen bir deneme süresi öneriliyor; süresi henüz belirlenmedi. Deneme bitince kendiliğinden ücret alınmaması öneriliyor.",
      },
      {
        id: "iptal",
        q: "Aboneliğimi nasıl iptal ederim?",
        a: "Bu önizlemede abonelik yok. Planlanan kural: iptal ettiğinde yenileme durur ve ödediğin dönemin sonuna kadar erişimin sürer. Sınava kadar alınan dönem zaten yenilenmez.",
      },
      {
        id: "iade",
        q: "Para iadesi var mı?",
        a: "Henüz belirlenmedi. İade koşulları yayından önce hukuki incelemeyle yazılacak.",
      },
      {
        id: "bitince",
        q: "Abonelik biterse verilerim ne olur?",
        a: "Hesabın ve verilerin silinmez; verilerini her zaman indirebilir ya da hesabını silebilirsin. Abonelik yalnızca ücretli özellikleri değiştirir.",
      },
      {
        id: "koltuk",
        q: "Kurum için koltuk ne demek?",
        a: "Kurumun ödediği her etkin koçluk ilişkisi bir koltuk kullanır. Koltuklar doluysa yeni ilişki koltuk açılana kadar bekler; mevcut ilişkiler etkilenmez.",
      },
      {
        id: "iletisim",
        q: "Sorum olursa kime yazarım?",
        a: "Bu önizlemede iletişim kanalı yok: e-posta, telefon ya da form bulunmaz. Prototipteki mesajlar da kimseye ulaşmaz.",
      },
    ],
  },
];

export const FAQ_BY_ID = Object.fromEntries(FAQ_GROUPS.map((g) => [g.id, g])) as Record<FaqGroup["id"], FaqGroup>;
