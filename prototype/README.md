# YKS Koçluk Platformu 2.0 — Faz 1.3 arayüz prototipi

Faz 1.0 prototipinin geliştirilmiş hâli.

- **Faz 1.1:** renk kimliği karşılaştırması, haftalık plan ve görev ayrıntısı, öğrenci hedef takibi, koç panelinde 100 öğrencilik tablo, kurum davet/koç/rapor ekranları, veli paneli düzeltmeleri.
- **Faz 1.2 — tasarım sistemi donduruldu:**
  - Marka **A — Premium Indigo** oldu.
  - Renkler tek dosyada toplandı (`src/styles/tokens.css`).
  - Grafik ve ders renkleri markadan ayrıldı.
  - Tipografi, boşluk, köşe, gölge, kontrol, kart ve modal/çekmece ölçüleri merkezîleştirildi.
- **Faz 1.2.1 — son tasarım kalite düzeltmeleri** (yalnızca üç konu):
  - Aralıklı React #418 hydration hatasının kök nedeni giderildi (`src/components/palette/boot-script.ts`).
  - Geçmiş dönem grafik çubukları yüzeye karşı ≥ 3:1.
  - Öğrenci bağlam rengi markadan ayrıldı.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §13.
- **Faz 1.3 — doğrulama ve prototip testine hazırlık:**
  - Haftalık çubukların izi ≥ 3:1 kenarlı (Öneri A), her günün altında `4/6` biçiminde sayı.
  - Sütun grafiğinde Türkçe yüzde biçimi (`%93`).
  - "Açık karar" rozetleri yalnızca kurum içi test/yönetim ekranlarında (`/koc`, `/kurum`, `/tasarim`).
  - Yazı tipi `next/font/local` ile ön yükleniyor (yavaş 4G'de açılış sayfası LCP'si için).
  - Görev işaretleme ve görev ekleme daha hızlı (4× yavaş işlemcide INP ≤ 200 ms): gereksiz yeniden çizimler kaldırıldı, panel gövdesi bir sonraki karede çiziliyor. Görünüm değişmedi.
  - Pencere kapanınca odak, pencereyi açan öğeye dönüyor (önceden `<body>`'ye düşüyordu; WCAG 2.4.3).
  - Yalnızca test için tanılama paneli (`?tani=1`).
  - Yeni testler (yüzde, iz kontrastı, rozet görünürlüğü, ağ kısıtlı LCP/CLS, INP, pencere davranışı, erişilebilirlik ağacı) ve `tests/run-all.mjs` ile Chromium/WebKit/Firefox koşusu.
  - Windows'ta yerel test, gerçek cihaz, ekran okuyucu ve kullanılabilirlik testi için ayrı bir kit hazırlandı (iç kayıt).

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §14.

- **Önizleme hazırlığı (P1) — yayın yapılmadı:**
  - Her sayfanın en üstünde önizleme uyarı şeridi ("Veriler örnektir, yazdıkların kaydedilmez. Gerçek parolanı yazma.").
  - `npm run onizleme` ile statik dışa aktarma (`onizleme-cikti/`): arama motorlarına kapalı, her dosya kendi başına açılır.
  - Yerel denetim: `npm run onizleme:sun` (statik sunucu, 3400) ve `npm run test:onizleme` (bütün testler statik çıktıda).
  - Bu sırada bulunan ve düzeltilen hatalar: herkese açık sayfalarda mobil menü açılmıyordu (1 px yükseklik); ölçek örneğindeki öğrenci sayfaları önceden üretilmiyordu.
  - Test araçlarında düzeltilen eksik: `crawl`, `flows` ve `targets` testleri hata bulsa da başarı koduyla bitiyordu, bu yüzden `run-all.mjs` özeti bu üç testte her zaman "GEÇTİ" yazıyordu. Artık hata bulunca çıkış kodu 1 dönüyor.
  - **Ek (10 Aralık):** kayıt formuna yazılan e-posta, sonraki sayfanın adresine (`/dogrulama?e=…`) ekleniyor ve böylece sunucuya gidiyordu. Düzeltildi: yazılan e-posta ve davet kodu yalnızca bellekte taşınır (`src/lib/pending-entry.ts`). Yeni `typed` testi bunu kalıcı olarak denetler.

  **Yayın, ürün sahibinin son onayı olmadan yapılmaz.**

- **Denetim düzeltmeleri — gizlilik ve veri hakları (10 Aralık):**
  - Aydınlatma metni özeti her yerden açılır: herkese açık sayfa (`/aydinlatma`), bütün herkese açık sayfaların altbilgisi, giriş formunun altı, dört rolün hesap sayfası.
  - Veri indirme ve hesap silme artık dört rolde de var (önceden yalnızca öğrencide). Silme penceresi "silinecekler" ve "bir süre daha saklanacaklar" listelerini gösterir; talep bekleme süresince iptal edilebilir.
  - Kurum panelinde yeni "Saklama ve silme" ekranı (`/kurum/saklama`): koç notlarının saklama süresi, biten ilişkilerden kalan notlar, tek tek ve toplu silme. Kurum yöneticisinin kişisel hesap sayfası (`/kurum/hesap`).
  - Hiçbir süre söz olarak yazılmaz; süreler "öneri" ya da "henüz belirlenmedi" olarak gösterilir. Hukuki metin yazılmadı; özet, Faz 1.0'daki örnek cümlelerdir.
  - Bulunan ve düzeltilen eski hata: koç kaydında aydınlatma penceresi öğrenci özetini gösteriyordu.
  - Yeni `privacy` testi; takım 21 → 22 test.
  - Güncellenen statik paket (paket 2): 11 Aralık 06:20–22:52 UTC arasında canlı önizlemedeki paketti.
  - Yayından önce son denetim yapıldı (11 Aralık); paket farkı ve geri alma adımları iç kayıtlardadır.
  - Yerel sonuç: tam takım normal derlemede ve statik çıktıda 22/22 geçti (yalnızca Chromium).
  - **Yayın (11 Aralık 06:20 UTC):** paket ürün sahibinin onayıyla canlı önizleme adresine yüklendi; commit ve push yok. Canlı dosyalar paketle aynı; başlıklar, `noindex`, 404 ve mobil görünüm temiz; canlıda `preview` ve `typed` geçti. **`privacy` canlıda başarısız (186/188):** Netlify'ın her HTML sayfasına eklediği satır sonu yüzünden her tam sayfa yüklemesinde React #418 (hydration) hatası oluşuyor; aynı durum 10 Aralık yayınında da vardı. Düzeltme 11 Aralık akşamı projeye uygulandı ve 22:52 UTC'de yayınlandı (aşağıdaki madde).

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §15. **Güncellenen önizleme 11 Aralık 06:20 UTC'de yayınlandı; canlıda çıkan #418 sorunu 22:52 UTC'de paket 3 ile giderildi (aşağıdaki madde).**

- **Barındırma düzeltmesi — React #418, koyu tema açılışı, erken yazılan metin (11 Aralık) — 22:52 UTC'de yayınlandı:**
  - Erken betikler (tema, `?palet=`, `?tani=1`) kök düzenden çıkarıldı; sunucu HTML'inin `<head>` bölümüne React ağacının dışında ekleniyor (`src/app/early-scripts.tsx`). Netlify'ın `<head>` içine yaptığı ekleme artık hydration'ı bozmuyor.
  - Tema, gövde oluşmadan uygulanıyor (`src/components/theme/boot-script.ts`): koyu temada açılışta açık renkli kare boyanmıyor.
  - `Input` ve `Textarea`, sayfa hazır olmadan yazılan metni bileşenin durumuna eşitliyor (`src/components/ui/input.tsx`). Bu, barındırmadan bağımsız ikinci bir kayıp yoluydu.
  - `tests/hydration.cjs` genişletildi: barındırma eklemesinin taklidi, koyu tema ve kökün yeniden kurulması belirtileri, beş "erken yazma" akışı. Test sayısı 22 kaldı.
  - Yerel sonuç (yalnızca Chromium): tam takım tek parça koşuda normal derlemede 22/22 ve yayın paketinden açılan dosyalarda 22/22; `privacy` 188/188, `typed` 33/33.
  - Yeni statik paket (paket 3). **11 Aralık 22:52 UTC'den beri canlı önizlemedeki paket budur.**
  - **Yayın (11 Aralık 22:52 UTC):** ürün sahibinin onayıyla yalnızca önizleme projesine; commit ve push yok. Canlı dosyalar paketle aynı (yalnızca Netlify'ın 326 baytlık eklemesi); başlıklar ve `noindex` temiz. Canlıda `privacy` **188/188** (#418 yok), `preview` geçti, `hydration` hatasız, koyu temada 88/88 yüklemede ilk kare koyu. `typed` ilk koşuda bir zaman aşımıyla başarısız oldu (30/31; ilk sayfa 30 saniyede açılmadı), yeniden koşuda 33/33 geçti; nedeni kanıtlanmadı. Yalnızca Chromium; gerçek telefon denenmedi.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §16.

- **Ana sayfa yenileme (AY, 12 Aralık sabah) — yayın yapılmadı; yerini aşağıdaki ana sayfa 2 aldı:**
  - Ana sayfa baştan kuruldu: giriş (büyük başlık, öğrenci için tek birincil düğme, fotoğrafa binen telefonda gerçek "Bugün" ekranı) · kaydırdıkça ilerleyen uygulama tanıtımı (beş adım; hareket azaltma, kısa ekran ve JavaScript yokken alt alta) · dört rol (öğrenci ve veli telefonla, koç ve kurum bilgisayarla) · bir haftanın zaman çizelgesi ve net grafiği · güven kuralları ve denenebilir paylaşım örneği · panellerdeki öteki özellikler · sınavlar · SSS · son çağrı.
  - Uygulama görüntüleri elle çizilmez: `npm run onizleme` her derlemede gerçek panel ekranlarını örnek veriyle yeniden çeker (`scripts/ekran-goruntuleri.mjs`). Her cihazın üstünde "Örnek veri" etiketi.
  - Fotoğraflar temsilîdir: yapay zekâ ile üretildi, kişiler gerçek değildir (altbilgide yazar). AVIF + WebP, ekrana uygun genişlik; görünmeyen temanın görseli indirilmez (`scripts/gorsel-hazirla.mjs`).
  - Üst menü sayfanın bölümlerine gider (Uygulama, Nasıl çalışır, Güven, Sınavlar, SSS, Paketler); altbilgi dört sütun. Renkler ve arayüz bileşenleri değişmedi; yalnızca ana sayfaya iki büyük yazı boyutu eklendi.
  - Yeni `landing` testi; takım 22 → 23 test.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §17. **Canlı önizlemede hâlâ paket 3 (eski ana sayfa) duruyor.**

- **Ana sayfa 2 ve paketler sayfası (12 Aralık öğleden sonra) — yayın yapılmadı:**
  - Ana sayfa ziyaretçinin soru sırasıyla yeniden kuruldu: giriş (üç yol: tek başına, koçla, kurumla) · nasıl çalışır (yedi bölümlük ürün tanıtımı) · paketler · karşılaştırma · koçluk süreci · güven · SSS · başla. Tanıtım, roller, döngü, özellikler ve sınavlar bölümleri kaldırıldı ya da birleştirildi (gerekçeler: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §18).
  - **Video alanı:** video dosyası yok; tanıtımın yedi bölümü prototipin gerçek ekranlarıyla gösterilir ve sayfa videonun henüz çekilmediğini yazar. `public/tanitim/video/video.json` doldurulunca aynı yerde kapak, oynat düğmesi ve altyazı çıkar; kod değişmez.
  - **Paketler:** Öğrenci Platformu, Kişisel Koçluk, Kurumsal Çözüm. Seçici ve tek karar paneli; telefonda iki sütunlu, seçilebilir karşılaştırma. **Fiyat yok** ("Henüz belirlenmedi"); ödeme dönemleri "öneri".
  - `/fiyatlandirma` artık "Paketler ve karşılaştırma": ana sayfayla aynı veri, karşılaştırmanın bütün satırları, ödeme dönemleri ve ödeme soruları.
  - **Bütün rotalar için:** kök `src/app/loading.tsx` silindi. React sayfaların içeriğini gizli bir parçaya koyuyordu; JavaScript yokken içerik görünmüyordu. Giriş fotoğrafı `<head>`'de bildirimsel önyüklemeyle (yavaş 4G'de LCP).
  - `landing` testi yeni sayfaya göre baştan yazıldı; erişilebilirlik ağacı tabanı (yalnızca altbilgi farkı) incelenip güncellendi.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §18. **Canlı önizlemede hâlâ paket 3 duruyor.**

Ayrıntılar: [`TASARIM_SISTEMI.md`](./TASARIM_SISTEMI.md), [`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md), [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §10–§18.

> **Bu bir prototiptir.** Arka uç, veritabanı, gerçek kimlik doğrulama, ödeme, e-posta veya yapay zekâ bağlantısı **yoktur**. Tüm kişiler, kurumlar, sonuçlar ve e-posta adresleri (`example.com`) **sentetiktir**. Ekrandaki giriş, MFA, izin ve rol ayrımları yalnızca görünümü değiştirir; **hiçbir güvenlik veya yetkilendirme sağlamaz**.
>
> "YKS Koçluk 2.0" adı ve logo geçicidir; marka ve alan adı kararı verilmedi (UX-Q1, K-S11).

Gereksinimler Faz 0.3 tasarım belgelerinden alınmıştır; bu belgeler depoda yer almaz. Belgelerde karara bağlanmamış her konu arayüzde kesikli çerçeveli **"Açık karar · KOD"** işaretiyle gösterilir; üzerine gelince veya odaklanınca açıklaması çıkar. (Faz 1.3) Bu işaret yalnızca kurum içi test/yönetim ekranlarında (`/koc`, `/kurum`, `/tasarim`) görünür; öğrenci, veli, herkese açık sayfalar ve kayıt/giriş/davet akışlarında gösterilmez.

- **Dosyadan program ve Excel (13 Aralık) — yayın yapılmadı:**
  - Koçun öğrenci ayrıntısı → Plan: "Dosyadan yükle" (Excel .xlsx, CSV, metinli PDF), "Excel’e aktar", boş şablon ve "Günler / Tablo" görünümü. Dosya tarayıcıda okunur, hiçbir yere gönderilmez.
  - Dosya seçmek atama yapmaz: okunan program önizlenir, koç kontrol edip tek onayla atar (ürün sahibi kararı) ve görevler öğrencinin planında görünür; aynı haftaya yeni dosya varsayılan olarak bekleyen koç görevlerinin yerine geçer (öğrencinin işaretledikleri ve kendi görevleri kalır). Anlaşılamayan satırlar tahmin edilmez, taslak kalır.
  - Yeni bağımlılık: `pdfjs-dist` 6.5.438 (Apache-2.0), yalnızca PDF seçilince yüklenir. Yeni `odev` testi; takım 23 → 24 test.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §20.
- **Ödev yükleme, uçtan uca tamamlama (16 Aralık) — yayın yapılmadı:**
  - Okuma doğruluğu: eksi sayı, aralık (`40-50`), birimsiz süre, çelişen gün ve tarih, yinelenen satır, kapanmayan CSV tırnağı artık tahmin edilmez; satır işaretlenir ya da koça sorulur. İngilizce başlıklar tanınır. Belirsiz sütunu (ör. hem "Ders" hem "Branş") koç seçer.
  - Güvenlik: aynı onay iki kez gelirse ikincisi yok sayılır; içe aktarma yalnızca seçili öğrencinin görevlerine dokunur; satır düzenlerken Escape pencereyi kapatmaz. Dosya seçmek yine atama yapmaz.
  - Hız: Excel/CSV okuma ve büyük dosyanın yorumu Web Worker'da; önizleme 40'ar satır çizilir.
  - Pencere düzeni (ürün sahibi onayıyla): tek uyarı afişi, "Tümü / Seçim gereken" süzgeci, metinli "Düzelt", onay düğmesinin üstünde sonuç cümlesi ve kaldırılacak eski görev sayısı. Telefonda ilk görev satırı ilk ekranda.
  - Yeni `odev-birim` testi (Node); `odev` genişletildi; takım 24 → 25 test.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §21.
- **Ödev yükleme, yayın öncesi kabul (16 Aralık) — yayın yapılmadı; yeni özellik yok:**
  - Gerçek koç dosyalarına benzeyen yeni sentetik dosyalar (haftalık ızgara Excel'i ve PDF'i, liste Excel'i, Google E-Tablolar CSV'si, Türkçe Excel CSV'si, Word'den PDF). Okuyucuda iki küçük düzeltme: tablo altındaki ya da bütün sütunlara yayılmış notlar görev sayılmaz; iki satırlı gün başlığındaki tarih satırı başlığın parçasıdır.
  - Telefonda sayı ile birimi aynı satırda kalır (bölünmez boşluk; metin ve düzen aynı).
  - 442 ms (390 px) ölçümünün kaynağı: açılır listenin açılışı (belgenin tamamında stil hesabı). Tekrarlı ölçümde test koşulunda (390 px, 4× CPU) son derlemenin 25 koşusunun 4'ü 500 ms'yi geçti: sınır her zaman tutmuyor. Kod değişmedi; düzeltme onay bekliyor.
  - Yeni `odev-kabul` testi (1440 ve dört iPhone boyutu; iPhone profilleri Chromium öykünmesidir, Safari değildir); `odev-birim` U14 grubu; takım 25 → 26 test.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §21.
- **Yetki, gizlilik ve kurum düzeltmeleri (24 Aralık) — yayın yapılmadı:**
  - Kim neyi görebilir, tek tabloda (`src/state/access.ts`). Koç yalnızca koçluk sürerken ve öğrencinin açtığı kadarını görür; koçluk bitince hepsi hemen kapanır. Prototipte sunucu olmadığı için bu kurallar gerçek koruma değildir.
  - Koç: izni olmayan sohbetin önizlemesini, kapatılan görev ilerlemesini ve koçluktan önceki denemeleri artık hiçbir ekranda göremez. Veli onayı bekleyen öğrencinin yalnızca adını ve neden beklediğini görür. Notlarını düzeltebilir.
  - Koçun yanıtından sonra bazı örnek sohbetlerde sayfanın kilitlenmesi giderildi.
  - Veli: koçluğu reddederken sonucunu okur; öğrencinin geri çektiği istek geçmişte “Reddettiniz” görünmez.
  - Kurum: denetim kaydında yalnızca kendi olayları görünür; öğrencisi olan koçun rolü ancak öğrenciler başka koça devredilerek değişir; rapor, küçük grubu ele verecek grubu da gizler.
  - Kayıt: "Kullanım koşulları" okunabilir (örnek metin, `/kullanim-kosullari`); onaylanan metnin sürümü ve zamanı kayda geçer.
  - `YAYIN=1` derlemesinde ekip sayfaları (`/tasarim`) yer almaz. Yeni testler: `birim` ve `yetki`.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §22.
- **Koçluğun geçmişi ve bitişi (25 Aralık) — yayın yapılmadı:**
  - Koç, öğrencisinin geçmiş haftalarını koçluğun başladığı haftaya kadar okur: durum, sonuç, süre ve not. Geçmiş haftada hiçbir şey değiştiremez.
  - Koç da koçluğu bitirebilir: neden ve onay ister, geri alınmaz. Öğrenci kimin bitirdiğini, nedeni ve notu okur; kurum yalnızca kimin bitirdiğini görür.
  - Biten koçluğun bütün görevleri (geçmiş, bu ve gelecek hafta) kilitlenir: silinmez, okunur, işaretlenemez. Öğrencinin kendi görevleri açık kalır.
  - Kurumda öğrencinin satırı "Sona erdi" olur, bir koltuk boşalır.
  - Yeni `kocluk` testi.

  Ayrıntılar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §24.

## Kurulum ve çalıştırma

Gereken: Node.js 20.9 veya üstü, npm.

```bash
cd prototype
npm ci            # bağımlılıkları package-lock.json'a göre kurar
npm run dev       # geliştirme sunucusu → http://localhost:3000
```

Üretim derlemesiyle denemek için:

```bash
npm run build
npm start         # → http://localhost:3000
```

Diğer komutlar:

| Komut | Ne yapar |
|---|---|
| `npm run typecheck` | TypeScript denetimi (`tsc --noEmit`, strict) |
| `npm run lint` | ESLint (next/core-web-vitals + TypeScript). Paylaşım iznini `src/state/access.ts` dışında okuyan kod hata verir |
| `npm run test:birim` | `tests/birim/` altındaki birim testleri (Node, tarayıcısız): yetki tablosu, ilerleme gizliliği, mesaj izni, koç işlemleri, kurum kaydı, koç devri, rapor gizleme, onay kaydı, koç notu, zamana göre sıralama, CSV, haftalık yüzde, taslak atama, öğrencinin haftası, branş denemesi (sınıflandırma ve türünü değiştirme), görevin koçluğu, koçun geçmiş haftaları, koçluğun bitişi, kilitli görevler, ekran metinlerinde belge ya da karar kodu bulunmaması |
| `npm run yayin:denetim` | `YAYIN=1` derlemesini geçici bir kopyada yapar; ekip sayfalarının, onlara giden bağlantıların ve "Açık karar" rozetlerinin yapıda olmadığını denetler. **Yayın yapmaz** |
| `node tests/flows.cjs` | Kayıt, doğrulama, kurulum, giriş, MFA ve davet akışlarını tarayıcıda uçtan uca çalıştırır (Faz 1.0) |
| `node tests/flows-1.1.cjs` | Faz 1.1 akışları: palet önizlemesi, görev ayrıntısı ve ekleme, 100 öğrencilik koç tablosu (sıralama, sayfalama, seçim, toplu mesaj), kurum davet/sınır/atama/rapor, veli erişim uyarısı |
| `node tests/dialogs.cjs` | Açılır pencereleri (görev ayrıntısı, görev ekleme, hedef, toplu mesaj, davet, koç sınırı, atama; ayrıca aydınlatma metni, veri indirme, hesap silme, tek sahip engeli, koç notu silme) hata durumları dahil açar; 390/1440 px ve iki temada axe ile tarar, pencere adını denetler |
| `node tests/crawl.cjs sonuc.json [görüntü-klasörü]` | Bütün rotaları 320/390/768/1024/1440 px ve açık/koyu temada açar; durum kodu, yatay taşma, konsol hatası, axe (WCAG 2.2 AA; 390 ve 1440 px) ve iç bağlantıları denetler. `THEMES=light` veya `THEMES=dark` ile tek tema |
| `node tests/spill.cjs [genişlik ...]` | Bütün rotalarda metnin kartın veya kutunun dışına taşıp taşmadığını denetler (varsayılan 320, 390, 768, 1024, 1280, 1440 px) |
| `node tests/focus.cjs <genişlik> <rota ...>` | Sekme tuşuyla gezer; odaklanan öğenin yapışkan başlık veya alt çubuk altında kalıp kalmadığını ölçer (WCAG 2.4.11) |
| `node tests/targets.cjs <rota ...>` | 390 px'te 24 px'ten küçük hedeflerin aralık istisnasını karşılayıp karşılamadığını ölçer (WCAG 2.5.8) |
| `node tests/tokens.mjs [--md]` | Faz 1.2 token denetimi. Kapsadıkları: açık/koyu anahtar eşliği; kaynakta ham renk, marka `color-mix`'i, keyfi yazı boyutu olmaması; 130 kontrast çifti (Faz 1.3: `chart-track-edge` ve haftalık çubuk dolgusu ↔ iz dahil); grafik serilerinin renk körlüğünde ayrımı; seri, ders, durum ve markanın birbirinden bağımsızlığı; geçmiş dönem çubuğu ve öğrenci bağlam rengi ölçütleri (Faz 1.2.1). Biri bozulursa çıkış kodu 1 olur |
| `node tests/contrast.mjs` | Kısa kontrast denetimi; varsayılan kaynak `src/styles/tokens.css` |
| `node tests/palettes.mjs` | Eski komut (Faz 1.1). Artık `tests/tokens.mjs`'i çalıştırır |
| `node tests/hydration.cjs [sonuc.json]` | Faz 1.2.1. **Production derlemesine** karşı çalışır (`next build && next start`). Üç şeyi denetler: (1) derlenmiş HTML'de `"use client"` modülünden sunucuya geçen sabitler; kök düzende `<head>` öğesi ve React ağacının içinde erken betik olmaması; üç erken betiğin (tema, palet, tanılama) `<head>` içinde ve bu sırada durması; (2) 11 rotayı 390/1440 px ve iki temada dört senaryoda yükleyip React #418 / sayfa hatası sayar: normal, yerleşim parçası 300 ms gecikmeli, karışık gecikmeli ve `barindirma` (Netlify'ın `<head>` içine yaptığı eklemenin taklidi). Her yüklemede ayrıca koyu tema sınıfının düşmesi, koyu temada açık renkli kare ve kökün istemcide yeniden kurulması ölçülür; (3) `erken-yazma`: sayfa hazır olmadan yazılan metnin korunduğu beş akış (11 Aralık eklemeleri). Ortam değişkenleri: `N` (tekrar, 3), `C` (eşzamanlılık, 4), `SCEN`, `ONLY`, `THEMES`, `WIDTHS`, `ERKEN_GECIKME` (ms, 2000). Hata varsa çıkış kodu 1 |

| `node tests/percent.cjs` | Faz 1.3. 61 adres × 390/1440 px × iki tema: görünür metinde ve erişilebilirlik özniteliklerinde `93%` biçimi (`\d\s?%`) kalmadığını ve `Intl` çıktısının `%93` olduğunu denetler |
| `node tests/tracks.cjs` | Faz 1.3. Haftalık çubuk izinin kenarı ve dolgusu ≥ 3:1; yanında görünür değeri olmayan her ince ilerleme izi ≥ 3:1 (K1, K2) |
| `node tests/open-decisions.cjs` | Faz 1.3. "Açık karar" rozetinin yalnızca `/koc`, `/kurum`, `/tasarim` altında çizildiğini, öğrenci/veli/herkese açık/kayıt akışlarında DOM'da bulunmadığını denetler |
| `node tests/network.cjs [sonuc.json]` | Faz 1.3, yalnızca Chromium. Yavaş 4G (562,5 ms gecikme, 1,44 Mbit/s, 4× işlemci) emülasyonunda 11 rota: LCP p75 ≤ 2500 ms, CLS ≤ 0,1, konsol/sayfa hatası 0. `PROFILE=hizli-4g|yavas-3g`, `N` (tekrar, 3), `ONLY`, `THEMES` |
| `node tests/inp.cjs [sonuc.json]` | Faz 1.3, yalnızca Chromium. 4× işlemcide betikli INP: `/ogrenci` görev işaretleme (6 kez), `/ogrenci/plan` görev ekleme (pencereyi aç + "Ekle", 3 kez); 390 mobil (dokunma) ve 1440 masaüstü (tıklama), iki tema. Her durum `N` (varsayılan 3) yeni bağlamda koşulur; koşuların **p75**'i sınırla karşılaştırılır (200 ms; `CPU`, `INP_MAX`). Her etkileşimin gecikme · işleme · sunum dağılımını yazar. Ayrıca "tam güncelleme"yi ölçer: dokunuştan sayfanın son ilgili DOM değişikliğine kadar geçen süre (sınır 1000 ms, `FULL_MAX`; güncelleme gelmezse başarısız). `ONLY=/ogrenci/plan` ile tek rota koşulur |
| `node tests/modal.cjs [sonuc.json]` | Faz 1.3. Pencere davranışı (390/1440): açılışta odak, ertelenmiş gövde, panel yüksekliği, kaplamanın arka planı örtmesi, panel içinde Select, Escape sırası, kapanınca `<body>`'nin eski hâli ve odağın açan öğeye dönmesi, panelden panele geçiş, kaplamaya tıklama, görev işaretleme + "Geri al" |
| `node tests/a11y-snapshot.cjs` | Faz 1.3. Altı çekirdek ekranın erişilebilirlik ağacını (rol, ad, durum) `tests/a11y-baseline/` ile karşılaştırır. `UPDATE=1` tabanı yeniden yazar. Ekran okuyucu el testinin otomatik tabanı |
| `node tests/run-all.mjs [--motor chromium,webkit,firefox]` | Faz 1.3. Bütün paketi seçilen motorlarda sırayla koşar; günlükleri ve `OZET.md`'yi `test-sonuclari/<zaman>/` altına yazar. `--yalniz`, `--atla`, `--adres`. Seçenekler betiğin başında açıklanır |
| `node tests/preview.cjs [sonuc.json]` | Önizleme hazırlığı. Her adreste üç genişlikte (320/390/1440): önizleme şeridi tek, en üstte, örtülmemiş, taşmıyor, odaklanabilir öğe içermiyor; `noindex` etiketi var; hiçbir istek 400+ dönmüyor. Ayrıca `?sekme=` ile doğru sekmenin açılması ve mobil menünün konumu. `STATIK=1` ile yanıt başlığı (`X-Robots-Tag`) ve 404 durumu da denetlenir |
| `node tests/typed.cjs [sonuc.json]` | Önizleme ek denetimi. "Yazdıkların kaydedilmez" sözünü sınar: dört kayıt akışını, girişi ve davet kodunu işaretli değerlerle yürütür, bütün adreslerde görünür alanları doldurur; tarayıcıdan çıkan her isteğin adresini, gövdesini ve başlıklarını, adres çubuğunu, çerezleri ve tarayıcı depolamasını işaret için tarar. Site dışı istek, GET dışı istek ve çerez de hata sayılır. `STATIK=1` ile statik çıktıda |
| `node tests/privacy.cjs [sonuc.json]` | Denetim düzeltmeleri. 390 mobil ve 1440 masaüstü: giriş ekranındaki aydınlatma bağlantısı, herkese açık sayfalarda altbilgi bağlantısı, dört hesap sayfasında role uygun özet, veri indirme, hesap silme (listeler, süre yazılmaması, taslak notu, hata ve odak, talep ve iptal), kurumun tek sahibi engeli, kişisel talebin kurum denetim kaydına yazılmaması, saklama ekranı (süre değişikliği, tekil/erken/toplu silme, denetim kaydı), davet ekranlarında parola alanı olmaması. Konsol hatası, dosya indirme ve GET dışı istek de hata sayılır. `STATIK=1` ile statik çıktıda |
| `node tests/yetki.cjs [sonuc.json]` | Yetki ve gizlilik akışları, 390 ve 1440 px: koçun mesaj ve ilerleme izinleri, menüdeki okunmamış sayısı, veli onayı bekleyen öğrenci, biten koçluk, kurum denetim kaydı, rol değişikliğinde devir, rapor gizleme, kullanım koşulları, 14 yaş altı ekranı, koç notu, hata ekranı, denemeyi silip geri alma, izin isteğini geri çekme, koçluğu reddeden veli, denemeyi kimin girdiği. `YALNIZ=A,C` ile yalnızca seçilen bölümler |
| `node tests/landing.cjs [sonuc.json]` | Ana sayfa ve paketler sayfası (ana sayfa 2). 14 ekran boyutu (320 × 568 – 2560 × 1440) × iki tema + 390 × 844 @3x: taşma, bölüm sırası, tek `h1`, doğru fotoğraf ve tema, ana düğmenin ilk ekranda olması, tanıtımın yedi bölümü (her birinde tek panel, çerçeve sahneye sığar, "Örnek veri" görünür), indirilen görselin ekrana uygunluğu, yanlış tema dosyası ve çift istek. Giriş fotoğrafının önyüklemesi (HTML'de dört bağlantı; dört tema durumu). Tanıtımda tıklama, ok tuşları, Home/End, önceki/sonraki ve odak. Video: boşken oynatıcı yok; sentetik dosyalarla (`tests/fixtures/tanitim-video/`) kapak, oynatma, altyazı, bölüme atlama; dokuz hatalı bilgi durumu. JavaScript kapalı düzen; derin bağlantılar; paket seçici (adres, geçmiş); karşılaştırma (telefonda iki sütun, yapışkan başlıkta odak); yasaklı ifade taraması (sahte sayı, yorum, fiyat, indirim, garanti); paketler sayfası 390/1440 × iki tema; görsel dosyalarının listesi ve bütçesi. Statik çıktıda da yalnızca adres değişir |
| `node tests/odev.cjs [sonuc.json]` | Dosyadan program (koç → öğrenci ayrıntısı → Plan). 1440 masaüstü ve 390 mobil: araç çubuğu, boş şablonun indirilmesi ve geçerli .xlsx olması, okunamayan dosyaların hata metinleri (eski .xls, taranmış PDF, boş şablon), altı örnek dosyanın okunan satır sayıları (CSV UTF-8 ve Windows-1254, iki XLSX, üç PDF), dosya seçmenin tek başına atama yapmaması, tek onayla atama, seçim gereken satırların atanamaması, "Dosyadakilerle değiştir" ve "Yanına ekle", Tablo görünümünde düzeltme ve satır ekleme, Excel'e aktarılan dosyanın geri okunması, atanan görevlerin öğrencinin planında görünmesi. Dış istek, GET dışı istek ve sayfa hatası da hata sayılır. Örnek dosyalar `tests/fixtures/odev/` (sentetik). `STATIK=1` ile statik çıktıda (16 Aralık) Ayrıca: süre birimi, sayfa ve sütun seçimi, satırı önizlemede düzeltme, satırı dışarıda bırakma, yinelenenler, çift tık, okunurken kapatma, başka öğrenci, "Tümü / Seçim gereken" süzgeci, onay düğmesinin üstündeki sonuç cümlesi, telefonda ilk görev satırının ilk ekranda olması, açık ve koyu temada axe, büyük dosyalarda ana iş parçacığında 500 ms'den uzun görev olmaması (4× CPU) |
| `node tests/odev-birim.mjs [sonuc.json]` | (16 Aralık) Dosyadan programın okuma kütüphanesi, tarayıcısız (Node): XLSX, CSV ve PDF okuyucuları, başlık eşleme, değer çözme ve doğrulama kuralları, arka plan yolu; `tests/fixtures/odev/` dosyalarıyla. `tests/_ts-kanca.mjs` TypeScript kaynağını yükler |
| `node tests/odev-kabul.cjs [sonuc.json]` | (16 Aralık) Ödev yüklemenin yayın öncesi kabulü. 1440 masaüstü ve iPhone SE (320), SE 3. nesil (375), 13 (390), 15 Pro Max (430) cihaz tanımları; `KABUL_PROFIL=1440,iphone-13` ile süzülür. Gerçekçi sentetik dosyaların özetleri ve tablo altı notların atlanması; dosya seçimi, sayfa ve sütun seçimi, satır düzeltme, satırı dışarıda bırakma, süzgeç, değiştir/ekle seçimi, "Başka dosya seç", Escape ve "Kapat" öğrencinin iki haftalık planını ve öğrenci ekranını değiştirmez; aynı dosya iki kez; çift tıklama; bu haftayı değiştirirken tamamlanan, kısmen yapılan, geçmiş ve öğrencinin kendi görevleri kalır; öğrencinin tamamladığı görev yeniden yüklemede korunur; sayı ile birimi aynı satırda; dış istek ve sayfa hatası yok. Varsayılan motor Chromium: iPhone profilleri **cihaz öykünmesidir (simülasyon)**; `BROWSER=webkit` WebKit kurulu bir makinede aynı akışı koşar |
| `node tests/kayit-koruma.mjs` | Öğrenci kaydının korunması (Node): koç görevi düzenler, siler ya da kaldırırken öğrencinin sonucu, süresi ve notu kaybolmaz |
| `node tests/plan-mobil.cjs`, `node tests/pencere-mobil.cjs` | Telefonda koç planı ve ortak pencereler: başlık, gövde ve alt bölüm üst üste binmez, bütün denetimlere ulaşılır |
| `node tests/plan-deneme.cjs [sonuc.json]` | Haftalık plan ve denemeler, 390 ve 1440 px: haftalık yüzdenin öğrenci, koç ve veli ekranlarında aynı olması, koçun yalnızca ekrandaki haftanın taslaklarını ataması, öğrencinin yalnızca içinde bulunduğu haftada görev eklemesi, branş denemesinin genel netleri değiştirmemesi, tek ders girilen denemenin doğru türle kaydedilmesi ve türünün silmeden değiştirilmesi, telefonda "Kaydet" ve "Çevir" düğmelerinin en az 44 px olması, sabit günün değiştiği haftalar. `YALNIZ=Y,D` ile yalnızca seçilen bölümler, `STATIK=1` ile statik çıktıda |
| `node tests/kocluk.cjs [sonuc.json]` | Koçluğun geçmişi ve bitişi, 390 ve 1440 px: koçun geçmiş haftaları yalnızca okuması, "Koçluğu bitir" penceresi (neden, onay, vazgeçme, klavye, üst üste iki basış), bittikten sonra koçun, öğrencinin, kurumun ve velinin gördükleri, bütün haftalarda kilitli görevler, neden ve notun yalnızca öğrencide yazması, başlamadan biten koçluk, koçu olmayan ve iki koçla çalışan öğrenci, geçmiş haftanın dört ekranda aynı yüzdesi; iki temada axe, 320 px’te taşma. `YALNIZ=H,B` ile yalnızca seçilen bölümler, `STATIK=1` ile statik çıktıda |
| `node tests/bildirim.cjs [sonuc.json]` | Bütün ekranların ortak bildirimi, 390 ve 1440 px: düğmesinin telefonda (dik ve yan) en az 44 px olması, düğmenin işini yapıp bildirimi kapatması, çarpının, sağa kaydırmanın ve Escape'in iş yapmadan kapatması, üst üste üç bildirim, klavye sırası, ekran okuyucuya okunması, kendiliğinden kapanma süreleri. `STATIK=1` ile statik çıktıda |
| `npm run onizleme` | Önizleme için statik dışa aktarma → `onizleme-cikti/`. Normal derlemeyi (`.next`) korur. Çıktıyı denetler: her HTML'de `noindex` ve önizleme şeridi; `_headers` dosyası; gizli dosya yok. Son adımda ana sayfadaki panel ekran görüntülerini bu derlemeden yeniden çeker (Playwright + Chromium gerekir; başarısız olursa çıktı silinir). **Yayın yapmaz** |
| `npm run ekran` | Ana sayfa için gerçek panel ekranlarını `onizleme-cikti/`'dan çeker → `public/tanitim/ekran/` (telefon 390 × 844 @2x, dizüstü 1280 × 800; açık ve koyu; AVIF ≤ 50 KB, WebP ≤ 80 KB). `npm run onizleme` bunu kendisi çalıştırır |
| `npm run gorsel` | Ana sayfa fotoğraflarını `tanitim-kaynak/foto/*.png`'den AVIF + WebP'ye çevirir → `public/tanitim/foto/` (büyütme yok, boyut bütçeli). Kaynak PNG'ler depoda değildir; fotoğraf değişmedikçe çalıştırmak gerekmez |
| `npm run onizleme:sun` | `onizleme-cikti/` klasörünü `http://localhost:3400` adresinde sunar (bağımlılıksız statik sunucu; `_headers` dosyasındaki başlıkları uygular, metin dosyalarını gzip ile sıkıştırır, bulunmayan adreste 404 döner). `CSP_ZORLA=1` ile içerik güvenliği politikası raporlama yerine zorlanır |
| `npm run test:onizleme` | Bütün test takımını statik çıktıda koşar (`run-all.mjs --motor chromium --statik`). Önce `npm run onizleme` ve ayrı terminalde `npm run onizleme:sun` |

Test betikleri çalışan bir sunucu ister (varsayılan `http://localhost:3000`, değiştirmek için `BASE_URL`; `npm run start:test` derlemeyi 3100'de açar). (Faz 1.3) Tarayıcı betikleri `playwright` paketini kullanır; paket artık geliştirme bağımlılığıdır (`1.63.0`). Tarayıcıları bir kez kurmak için `npx playwright install chromium webkit firefox`. Mevcut betikler `BROWSER=webkit` veya `BROWSER=firefox` ile başka motorda koşar (varsayılan Chromium). `axe-core`, ESLint eklentisinin bağımlılığı olarak `node_modules` içinde gelir.

## Gezinme

Ana sayfadaki "Prototip" alt bilgisinden ya da uygulama içindeki bağlam seçiciden (üst çubukta, sol üstte) dört panel arasında geçilir. Veriler bellekte tutulur: sayfa **yenilenince sıfırlanır**. Tema tercihi tarayıcıda (`localStorage`, anahtar `yks2-tema`) saklanır.

Örnek zaman sabittir: **8 Aralık 2026 Salı, 14:30 (Europe/Istanbul)**. "Bugün", gecikme ve hafta hesapları buna göre yapılır.

| Alan | Rotalar |
|---|---|
| Herkese açık | `/` (tanıtım), `/fiyatlandirma` (paketler ve karşılaştırma), `/aydinlatma` (aydınlatma metni özeti, örnek), `/kullanim-kosullari` (kullanım koşulları, örnek), `/tasarim` (tasarım sistemi; `/tasarim` sayfaları `YAYIN=1` derlemesinde yer almaz), `/tasarim/renkler` (renk kimliği karşılaştırması), `/tasarim/renkler/ornek` |
| Hesap | `/giris`, `/kayit` (rol seçimi), `/kayit/ogrenci`, `/kayit/koc`, `/kayit/kurum`, `/kayit/veli`, `/dogrulama`, `/iki-asamali`, `/davet`, `/baslangic` |
| Öğrenci (Elif, 12. sınıf, 17 yaş) | `/ogrenci` (Bugün), `/ogrenci/plan`, `/ogrenci/denemeler`, `/ogrenci/mesajlar`, `/ogrenci/daha-fazla` → koçlarım, koç notları, akademik profil, gizlilik ve veri, veliler, hesap, asistan (önizleme) |
| Koç (Burak, 24 öğrenci; listede "100 öğrenci" örneği seçilebilir) | `/koc` (öğrenci listesi: kart ve tablo), `/koc/ogrenciler/[id]`, `/koc/mesajlar`, `/koc/sablonlar`, `/koc/davetler`, `/koc/daha-fazla`, `/koc/hesap`, `/koc/asistan` (önizleme) |
| Kurum (Kavşak Eğitim; koltuklar dolu) | `/kurum` (genel bakış), `/kurum/ogrenciler`, `/kurum/koclar`, `/kurum/davetler`, `/kurum/raporlar`, `/kurum/uyeler` (üyeler ve roller), `/kurum/iliskiler`, `/kurum/sablonlar`, `/kurum/faturalama`, `/kurum/denetim`, `/kurum/saklama` (saklama ve silme), `/kurum/ayarlar`, `/kurum/hesap` (yöneticinin kendi hesabı) |
| Veli (Ayşe Aksoy) | `/veli` (özet), `/veli/onaylar`, `/veli/faturalama`, `/veli/hesap` |

### Prototipte kullanılan örnek değerler

| Nerede | Değer |
|---|---|
| E-posta doğrulama ve MFA kodu | `123456` |
| Koç bağlantı kodu (davet) | `K7QM-4XPT-29` (başka her kod "kullanılamıyor" hatası verir) |
| Giriş ekranında hata durumu | Parola olarak `yanlisparola` |
| Giriş | Herhangi bir e-posta ve parola; ardından açılacak panel seçilir. Koç ve kurum için MFA adımı gelir |
| Kayıt parolası | En az 10 karakter; `1234567890` gibi sızmış örnek parolalar reddedilir |
| Renk paleti önizlemesi (Faz 1.1 karar kaydı) | Herhangi bir sayfaya `?palet=b` veya `c` (isteğe bağlı `&tema=light` / `dark`). `a` varsayılandır. Yalnızca o sekmede geçerlidir, kaydedilmez |
| Koç ölçeği | `/koc` başlığında "100 öğrenci" seçimi 76 sentetik öğrenci ekler; yenileyince 24'e döner |

## Klasör yapısı

```
prototype/
  src/app/                 Next.js App Router rotaları (her klasör bir sayfa)
  src/components/ui/       Temel bileşenler (Button, Field, Dialog, Select, Tabs, Toast, Skeleton …)
  src/components/shell/    Uygulama çerçevesi: üst çubuk, kenar menü, mobil alt gezinme, bağlam seçici
  src/components/domain/   Alan bileşenleri: görev satırı, görev/deneme formu, ders işareti, açık karar işareti
  src/components/charts/   Net eğilimi, haftalık çubuklar, sütun grafiği, satır içi eğilim (her biri tablo karşılığıyla)
  src/components/{student,coach,org,guardian,public,auth,messages,account,assistant,palette}/  Ekranlar
  src/data/                Sentetik veri (öğrenci, 24 + 76 öğrencilik koç listesi, çok koçlu örnek kurum)
  src/state/               Bellek içi durum deposu (useReducer), seçiciler ve yetki kuralları (access.ts: kim neyi görür)
  src/lib/                 Tarih, sayı ve TL biçimlendirme (tr-TR, Europe/Istanbul); typography.ts (yazı rolleri), chart-tokens.ts (grafik renkleri)
  src/styles/tokens.css    Renk token'ları (açık/koyu) — renklerin tek kaynağı
  src/styles/palette-archive.css  Faz 1.1 B/C paletleri (yalnızca ?palet= önizlemesi)
  src/app/globals.css      Tailwind v4 eşlemesi; tipografi, köşe, kontrol, pencere ölçekleri; hareket kuralları
  src/app/fonts.ts         (Faz 1.3) Inter'in iki alt kümesi (latin, latin-ext), next/font/local ile ön yüklenir
  src/components/diagnostics/  (Faz 1.3) Yalnızca test için tanılama paneli (?tani=1)
  src/components/shell/preview-strip.tsx  (Önizleme) Her sayfanın en üstündeki uyarı şeridi
  src/lib/pending-entry.ts (Önizleme) Yazılan e-posta ve davet kodunu ekranlar arasında yalnızca bellekte taşır; adrese ve depolamaya yazmaz
  src/lib/tablo/           (Dosyadan program) Excel .xlsx okuma/yazma, CSV, PDF metin katmanı; başlık eşleme ve değer çözme. Yalnızca dosya pencereleri açılınca yüklenir. Excel ve CSV okuma Web Worker'da (okuyucu.worker.ts, arka-plan.ts)
  src/components/public/notice.tsx        (Denetim) Aydınlatma metni özeti: pencere, düğme ve /aydinlatma sayfası
  src/components/account/data-rights.tsx  (Denetim) Dört rol için veri indirme ve hesap silme satırları
  src/components/org/retention-view.tsx   (Denetim) Kurum "Saklama ve silme" ekranı
  src/components/public/landing/          (Ana sayfa) Bölüm bileşenleri, cihaz çerçeveleri, ekran görüntüsü ve fotoğraf öğeleri
  src/components/public/packages/         (Ana sayfa 2) Paket verisi (tek kaynak), paket seçici, karşılaştırma
  public/tanitim/video/video.json         (Ana sayfa 2) Tanıtım videosu bilgisi; video yokken {"video": null}
  tests/fixtures/tanitim-video/           (Ana sayfa 2) Yalnızca test için sentetik video, kapak ve altyazı; yayına girmez
  tests/fixtures/odev/                    (Dosyadan program) Sentetik örnek CSV, XLSX ve PDF dosyaları ve onları üreten betikler (gerçekçi olanlar: `olustur-gercekci.py` ve `olustur-gercekci.cjs`)
  public/tanitim/ekran/, public/tanitim/foto/  (Ana sayfa) Üretilmiş görseller ve özetleri (ekranlar.json, fotograflar.json)
  scripts/ekran-goruntuleri.mjs, scripts/gorsel-hazirla.mjs  (Ana sayfa) Görsel üretim betikleri
  tanitim-kaynak/          (Ana sayfa) Fotoğraf kaynakları (PNG); depoya girmez (.gitignore)
  scripts/onizleme.mjs     (Önizleme) Statik dışa aktarma ve çıktı denetimi; yayın yapmaz
  onizleme-cikti/          (Önizleme) `npm run onizleme` çıktısı; depoya girmez (.gitignore)
  tests/                   Tarayıcı ve kontrast denetim betikleri; tests/birim/ birim testleri; tests/a11y-baseline/ erişilebilirlik ağacı tabanları
```

Teknoloji: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Radix UI, Recharts, next-themes, lucide-react, pdfjs-dist (yalnızca PDF'ten program okurken yüklenir), Inter (yerel paket, `next/font/local` ile kendi sunucusundan ve ön yüklemeli; harici yazı tipi veya CDN isteği yoktur).

## Bu prototipte olmayanlar

- Gerçek arka uç, PostgreSQL/Supabase veya Firebase bağlantısı
- Gerçek kimlik doğrulama, oturum, MFA veya parola saklama
- Gerçek yetkilendirme: rol ve paylaşım anahtarları yalnızca arayüzü değiştirir
- Gerçek ödeme, fatura, e-posta, bildirim veya yapay zekâ çağrısı
- Gerçek kullanıcı verisi; kalıcı kayıt (yenileyince sıfırlanır)
- Üretim güvenlik altyapısı (zorlanan CSP, hız sınırı, denetim kaydı mühürleme vb.)

Belgeler:

- Tasarım sistemi: [`TASARIM_SISTEMI.md`](./TASARIM_SISTEMI.md)
- Grafik renkleri: [`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md)
- Tasarım kararları ve açık kararlar: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md)
- Faz 1.1 renk kimliği karşılaştırması: `/tasarim/renkler` sayfası

Test günlükleri, ekran görüntüleri, değişen dosya listeleri, yayın kayıtları ve planlama belgeleri iç kayıtlardır; bu depoda yer almaz.
