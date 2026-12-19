/**
 * Paket aileleri ve karşılaştırma: ana sayfa (#paketler, #karsilastirma) ile Paketler sayfasının (/fiyatlandirma)
 * TEK veri kaynağı.
 *
 * Kurallar (proje kuralı 8 ve görevin fiyatlandırma kuralları):
 * - Yalnızca prototipte VAR olan özellik "var" yazılır; her satır, varsa, kendi ekranına bağlanır.
 * - Planlanan özellik "planned" (Planlanıyor) olarak durur ve paketin kapsamına sayılmaz.
 * - Fiyat yazılmaz. Ödeme dönemleri ve yenileme "öneri"dir; satır açıklaması bunu söyler.
 * - Açık karar kodları (BM-Q…) herkese açık sayfada gösterilmez (Faz 1.3 sahip kararı); kararsız konu düz
 *   cümleyle "henüz belirlenmedi" diye yazılır.
 *
 * Bu dosya "use client" DEĞİLDİR: sunucu bileşenleri (SSS) ve istemci bileşenleri (seçici, karşılaştırma) aynı
 * kaynaktan okur.
 */

export type FamilyId = "ogrenci" | "kocluk" | "kurum";

export const FAMILY_IDS: readonly FamilyId[] = ["ogrenci", "kocluk", "kurum"];

export type Item = { text: string; href?: string };

export type Family = {
  id: FamilyId;
  /** Her yerde aynı ad (proje kuralı 7). */
  name: string;
  /** Seçicideki durum cümlesi: ziyaretçi kendi durumunu seçer. */
  situation: string;
  forWhom: string;
  benefit: string;
  /** Bugün prototipte olan kapsam. Kişisel Koçluk'ta öğrencinin aldıkları. */
  includes: readonly Item[];
  /** Yalnızca Kişisel Koçluk: koçun kullandıkları. */
  coachIncludes?: readonly Item[];
  /** Bu sürümde olmayan ve ziyaretçinin bekleyebileceği şeyler (ör. görüşme planlama). */
  notIncluded?: readonly string[];
  /** Planlanıyor: satılmaz. */
  planned: readonly string[];
  /** Kurumsal Çözüm: kurumun görmedikleri. */
  privacyNote?: string;
  payer: string;
  period: string;
  cta: { href: string; label: string };
  secondaryCta?: { href: string; label: string; lead: string };
};

export const FAMILIES: readonly Family[] = [
  {
    id: "ogrenci",
    name: "Öğrenci Platformu",
    situation: "Tek başıma çalışacağım",
    forWhom: "Planını kendi kuran, ilerlemesini kendi izlemek isteyen öğrenci.",
    benefit: "Her gün ne çalışacağın belli; denemelerinin gidişatını tek grafikte, hedefe kalan neti tek kartta görürsün.",
    includes: [
      { text: "Bugün ekranı: günün görevleri, çalışma süresi, çözülen soru", href: "/ogrenci" },
      { text: "Haftalık planını kendin kurma", href: "/ogrenci/plan" },
      { text: "Görev işaretleme, doğru-yanlış sayısı ve süre", href: "/ogrenci" },
      { text: "Gün sonu enerji ve kısa not", href: "/ogrenci" },
      { text: "TYT ve AYT deneme takibi, net eğilimi grafiği", href: "/ogrenci/denemeler" },
      { text: "Hedef kartı: hedefe kalan net", href: "/ogrenci" },
      { text: "Veli bağlantısı ve velinin haftalık özeti", href: "/ogrenci/veliler" },
      { text: "Paylaşım izinleri, veri indirme ve hesap silme", href: "/ogrenci/gizlilik" },
    ],
    planned: ["Konu takibi", "Eksik konu belirleme", "Puan ve sıralama tahmini"],
    payer: "Sen; 18 yaşından küçüksen velin.",
    period: "Aylık ya da sınava kadar.",
    cta: { href: "/kayit/ogrenci", label: "Öğrenci olarak başla" },
  },
  {
    id: "kocluk",
    name: "Kişisel Koçluk",
    situation: "Bir koçla çalışacağım",
    forWhom: "Haftalık planını bir koçla kurmak ve düzenli takip edilmek isteyen öğrenci; öğrencilerini bu düzenle izlemek isteyen koç.",
    benefit: "Planını koçun kurar ve ilerlemeni izler; takıldığında aynı yerden yazarsın. Koçun yalnızca senin açtığın alanları görür.",
    includes: [
      { text: "Öğrenci Platformu'ndaki her şey" },
      { text: "Koçun yoksa öğrenci arayan bir koç sana atanır", href: "/baslangic" },
      { text: "Koçunun atadığı haftalık plan; istersen kendi görevlerini de eklersin", href: "/ogrenci/plan" },
      { text: "Koçunla birebir mesajlaşma", href: "/ogrenci/mesajlar" },
      { text: "Koç notları", href: "/ogrenci/koc-notlari" },
      { text: "Koçunun neyi göreceğini tek tek seçme", href: "/ogrenci/gizlilik" },
      { text: "18 yaşından küçüksen koçluk velinin onayıyla başlar", href: "/veli/onaylar" },
    ],
    coachIncludes: [
      { text: "Öğrenci listesi (kart ve tablo) ve dikkat işaretleri", href: "/koc" },
      { text: "Öğrenci ayrıntısı: özet, plan, notlar", href: "/koc/ogrenciler/elif" },
      { text: "Plan şablonları", href: "/koc/sablonlar" },
      { text: "Toplu mesaj ve öğrenci daveti", href: "/koc/davetler" },
      { text: "“Öğrenci arıyorum” seçeneği: koç isteyen öğrenciler sana atanır", href: "/koc/davetler" },
    ],
    notIncluded: ["Görüşme planlama: görüşmelerin düzenini koçunla birlikte belirlersin."],
    planned: ["Konu takibi", "Eksik konu belirleme", "Puan ve sıralama tahmini"],
    payer: "Henüz belirlenmedi: koçluk ücretinin kime ve nasıl ödeneceği karara bağlanmadı.",
    period: "Dört haftalık ya da sınava kadar.",
    cta: { href: "/kayit/ogrenci", label: "Öğrenci olarak başla" },
    secondaryCta: { href: "/kayit/koc", label: "Koç olarak başla", lead: "Koç musun?" },
  },
  {
    id: "kurum",
    name: "Kurumsal Çözüm",
    situation: "Kurumumu yöneteceğim",
    forWhom: "Birden çok koç ve öğrenciyle çalışan dershane, etüt merkezi ve koçluk kurumu.",
    benefit: "Koç atamalarını, koltukları ve kurum geneli gidişatı tek panelden yönetirsiniz; öğrencilerin özel alanlarını görmeden.",
    includes: [
      { text: "Kişisel Koçluk'taki koç ve öğrenci araçları" },
      { text: "Genel bakış: koltuk kullanımı, koç ataması bekleyen öğrenciler", href: "/kurum" },
      { text: "Öğrenciler, koçlar ve koçluk ilişkileri: atama ve devir", href: "/kurum/iliskiler" },
      { text: "Davetler, üyeler ve roller", href: "/kurum/uyeler" },
      { text: "Kurum raporları", href: "/kurum/raporlar" },
      { text: "Şablon kütüphanesi", href: "/kurum/sablonlar" },
      { text: "Denetim kaydı, saklama ve silme kuralları", href: "/kurum/denetim" },
    ],
    privacyNote: "Kurum yöneticisi öğrencilerin mesajlarını, gün sonu notlarını ve yapay zekâ konuşmalarını görmez.",
    planned: ["Tek oturum açma (SSO)", "Kurum sistemleriyle bağlantı (API)"],
    payer: "Kurum; kurumsal faturayla.",
    period: "Aylık ya da eğitim yılı.",
    cta: { href: "/kayit/kurum", label: "Kurumunu yönet" },
  },
];

export const FAMILY_BY_ID: Record<FamilyId, Family> = Object.fromEntries(FAMILIES.map((f) => [f.id, f])) as Record<FamilyId, Family>;

// ---------------------------------------------------------------------------------------------------------------
// Karşılaştırma

export type Cell = { kind: "yes"; text?: string } | { kind: "no"; text?: string } | { kind: "planned" } | { kind: "text"; text: string };

export type Row = {
  id: string;
  label: string;
  /** Satırın altındaki kısa açıklama (ör. "Öneri; karar verilmedi."). */
  hint?: string;
  /** Prototipte bu özelliğin ekranı. */
  href?: string;
  /** Ana sayfadaki kısa karşılaştırmada da gösterilir. */
  key?: boolean;
  cells: Record<FamilyId, Cell>;
};

export type Group = { id: string; title: string; rows: readonly Row[] };

const yes = (text?: string): Cell => ({ kind: "yes", text });
const no = (text?: string): Cell => ({ kind: "no", text });
const planned: Cell = { kind: "planned" };
const txt = (text: string): Cell => ({ kind: "text", text });
const all = (c: Cell): Record<FamilyId, Cell> => ({ ogrenci: c, kocluk: c, kurum: c });

export const COMPARISON: readonly Group[] = [
  {
    id: "plan",
    title: "Plan ve görevler",
    rows: [
      { id: "bugun", label: "Bugün ekranı", hint: "Günün görevleri, çalışma süresi, çözülen soru ve hedef bir arada.", href: "/ogrenci", cells: all(yes()) },
      {
        id: "plan",
        label: "Haftalık plan",
        href: "/ogrenci/plan",
        key: true,
        cells: { ogrenci: txt("Kendin kurarsın"), kocluk: txt("Koçun kurar; sen de görev eklersin"), kurum: txt("Koç kurar; kurum şablonları kullanılabilir") },
      },
      { id: "gorev", label: "Görev işaretleme, doğru-yanlış ve süre", href: "/ogrenci", key: true, cells: all(yes()) },
      { id: "gunsonu", label: "Gün sonu enerji ve not", hint: "Koçun görmesi için ayrıca izin gerekir; başta kapalıdır.", href: "/ogrenci", cells: all(yes()) },
    ],
  },
  {
    id: "analiz",
    title: "Deneme, analiz ve raporlama",
    rows: [
      { id: "deneme", label: "TYT ve AYT deneme takibi", hint: "Netler hesaplanır; toplam net eğilimi grafikte görünür.", href: "/ogrenci/denemeler", key: true, cells: all(yes()) },
      { id: "hedef", label: "Hedef kartı", hint: "TYT ve AYT netlerini hedefinle karşılaştırır, hedefe kalan neti gösterir.", href: "/ogrenci", cells: all(yes()) },
      {
        id: "koc-liste",
        label: "Koçun öğrenci listesi ve dikkat işaretleri",
        hint: "Dikkat isteyen öğrenci sabit kurallarla işaretlenir.",
        href: "/koc",
        key: true,
        cells: { ogrenci: no(), kocluk: yes("Koçun kullanır"), kurum: yes("Kurumun koçları kullanır") },
      },
      { id: "kurum-rapor", label: "Kurum raporları", hint: "Toplu ve isimsiz istatistikler; tek bir öğrencinin verisi görünmez.", href: "/kurum/raporlar", cells: { ogrenci: no(), kocluk: no(), kurum: yes() } },
      { id: "konu", label: "Konu takibi ve eksik konu belirleme", key: true, cells: all(planned) },
      { id: "puan", label: "Puan ve sıralama tahmini", cells: all(planned) },
    ],
  },
  {
    id: "koc",
    title: "Koç desteği",
    rows: [
      { id: "mesaj", label: "Koçla birebir mesajlaşma", hint: "Velin ve kurum bu mesajları göremez.", href: "/ogrenci/mesajlar", key: true, cells: { ogrenci: no(), kocluk: yes(), kurum: yes() } },
      { id: "notlar", label: "Koç notları", href: "/ogrenci/koc-notlari", cells: { ogrenci: no(), kocluk: yes(), kurum: yes() } },
      {
        id: "sablon",
        label: "Plan şablonları ve toplu mesaj",
        hint: "Koçun kullandığı araçlar.",
        href: "/koc/sablonlar",
        cells: { ogrenci: no(), kocluk: yes(), kurum: yes("Kurumun şablon kütüphanesiyle") },
      },
      {
        id: "gorusme",
        label: "Görüşme planlama",
        hint: "Platform koçla görüşme ayarlamaz ve görüşme sayısı vaat etmez.",
        key: true,
        cells: { ogrenci: no(), kocluk: no("Bu sürümde yok"), kurum: no("Bu sürümde yok") },
      },
      {
        id: "eslesme",
        label: "Koçla nasıl bağlanırsın",
        key: true,
        cells: { ogrenci: no("Koç yok"), kocluk: txt("Koçun davet eder ya da öğrenci arayan bir koç sana atanır"), kurum: txt("Kurum koçlarını ve öğrencilerini davet eder") },
      },
    ],
  },
  {
    id: "veli",
    title: "Veli",
    rows: [
      {
        id: "veli-onay",
        label: "Veli onayı (18 yaşından küçükler)",
        href: "/veli/onaylar",
        cells: { ogrenci: txt("Ödeme gibi işlemler için"), kocluk: txt("Koçluk başlamadan önce"), kurum: txt("Koçluk başlamadan önce") },
      },
      { id: "veli-ozet", label: "Velinin haftalık özeti", hint: "Velin mesajlarını ve gün sonu notlarını görmez.", href: "/veli", key: true, cells: all(yes()) },
    ],
  },
  {
    id: "kurum",
    title: "Kurum yönetimi",
    rows: [
      {
        id: "koltuk",
        label: "Koltuk, koç ataması ve devir",
        hint: "Kurumun ödediği her etkin koçluk ilişkisi bir koltuk kullanır.",
        href: "/kurum/iliskiler",
        key: true,
        cells: { ogrenci: no(), kocluk: no(), kurum: yes() },
      },
      { id: "roller", label: "Üyeler ve roller", href: "/kurum/uyeler", cells: { ogrenci: no(), kocluk: no(), kurum: yes() } },
      { id: "denetim", label: "Denetim kaydı", href: "/kurum/denetim", cells: { ogrenci: no(), kocluk: no(), kurum: yes() } },
      { id: "saklama", label: "Saklama ve silme kuralları", href: "/kurum/saklama", cells: { ogrenci: no(), kocluk: no(), kurum: yes() } },
    ],
  },
  {
    id: "gizlilik",
    title: "Gizlilik ve veri hakları",
    rows: [
      {
        id: "paylasim",
        label: "Koçun neyi göreceğini seçme",
        hint: "Kapatmak hemen geçerli olur; açmak yeni onay ister.",
        href: "/ogrenci/gizlilik",
        cells: { ogrenci: txt("Koç bağlanınca"), kocluk: yes(), kurum: yes() },
      },
      { id: "indir-sil", label: "Veri indirme ve hesap silme", hint: "Her pakette ve ücretsiz.", href: "/ogrenci/gizlilik", key: true, cells: all(yes()) },
    ],
  },
  {
    id: "sinir",
    title: "Kapsam ve kullanım sınırı",
    rows: [
      { id: "sinav", label: "Desteklenen sınavlar", hint: "KPSS, DGS ve LGS planlanıyor.", key: true, cells: all(txt("YKS: TYT, AYT, YDT")) },
      { id: "koc-sayisi", label: "Koç sayısı", cells: { ogrenci: no(), kocluk: txt("Bir koç"), kurum: txt("Birden çok koç") } },
      {
        id: "ogrenci-sayisi",
        label: "Koç başına öğrenci",
        hint: "Koltuk sayısını kurum seçer; koç için sınır henüz belirlenmedi.",
        cells: { ogrenci: no(), kocluk: txt("Henüz belirlenmedi"), kurum: txt("Kurumun koltuk sayısı kadar") },
      },
    ],
  },
  {
    id: "odeme",
    title: "Ödeme, süre ve yenileme",
    rows: [
      { id: "odeyen", label: "Kim öder", key: true, cells: { ogrenci: txt("Öğrenci; 18 yaşından küçükse veli"), kocluk: txt("Henüz belirlenmedi"), kurum: txt("Kurum") } },
      {
        id: "donem",
        label: "Ödeme dönemi ve yenileme",
        hint: "Öneri; karar verilmedi. Sınava kadar plan yenilenmez.",
        key: true,
        cells: { ogrenci: txt("Aylık ya da sınava kadar"), kocluk: txt("Dört haftalık ya da sınava kadar"), kurum: txt("Aylık ya da eğitim yılı") },
      },
      { id: "iptal", label: "İptal", hint: "Planlanan kural; bu önizlemede ödeme yok.", cells: all(txt("Ödenmiş dönemin sonuna kadar erişim sürer")) },
      { id: "iade", label: "İade", hint: "Yayından önce hukuki incelemeyle yazılacak.", cells: all(txt("Henüz belirlenmedi")) },
      { id: "fiyat", label: "Fiyat", key: true, cells: all(txt("Henüz belirlenmedi")) },
    ],
  },
];

/** Ana sayfadaki kısa karşılaştırma: yalnızca `key` satırları, grupları korunarak. */
export const KEY_COMPARISON: readonly Group[] = COMPARISON.map((g) => ({ ...g, rows: g.rows.filter((r) => r.key) })).filter((g) => g.rows.length > 0);

/** Ödeme dönemleri (öneri): Paketler sayfasındaki açıklama. */
export const PERIODS: readonly { id: string; name: string; text: string; families: string; renews: string }[] = [
  { id: "aylik", name: "Aylık", text: "Takvim ayı. Yenilemeden önce hatırlatma gelir; yenilemeyi tek adımla kapatırsın.", families: "Öğrenci Platformu, Kurumsal Çözüm", renews: "Yenilenir" },
  { id: "dort-hafta", name: "Dört haftalık", text: "28 gün: koçluğun haftalık plan ritmine denk dört plan haftası. Tarih aralığı her yerde yazar.", families: "Kişisel Koçluk", renews: "Yenilenir" },
  { id: "sinava-kadar", name: "Sınava kadar", text: "Tek ödeme; YKS tarihinde biter. Otomatik ödeme yoktur.", families: "Öğrenci Platformu, Kişisel Koçluk", renews: "Yenilenmez" },
  { id: "egitim-yili", name: "Eğitim yılı", text: "Kurumla sözleşme; eylülden hazirana. Koltuk sayısı dönem içinde artırılabilir.", families: "Kurumsal Çözüm", renews: "Sözleşmeye göre" },
];
