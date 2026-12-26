# Faz 1.0–1.3 prototipi — tasarım kararları ve açık kararlar

> Belgenin düzeni:
> - §1–§9: Faz 1.0 kararları. Sonraki fazlarda değişen satırlar yerinde güncellendi ve "(Faz 1.1)" ya da "(Faz 1.2)" ile işaretlendi.
> - §10: Faz 1.1 değişiklikleri.
> - §11: Faz 1.1 açık ürün kararları.
> - §12: Faz 1.2 tasarım sistemi dondurma kararları ve açık tasarım konuları.
> - §13: Faz 1.2.1 son tasarım kalite düzeltmeleri.
> - §14: Faz 1.3 doğrulama ve prototip testine hazırlık.
> - §15: Denetim düzeltmeleri — gizlilik ve veri hakları (aydınlatma metnine erişim, veri indirme, hesap silme, saklama ve silme).
> - §16: Barındırma düzeltmesi — erken betiklerin yeri ve form alanı eşitlemesi.
> - §17: Ana sayfa yenileme (AY).
> - §18: Ana sayfa 2 ve paketler sayfası.

Bu belge, prototipte **arayüz için** verilen kararları ve belgelerde hâlâ açık olan konuları listeler. Buradaki kararlar ürün kararı değildir; ürün sahibinin onayıyla kesinleşir. Kaynak: Faz 0.3 tasarım belgeleri (ürün gereksinimleri, arayüz tasarım sistemi, güvenlik mimarisi, veri modeli, iş modeli, yapay zekâ mimarisi). Bu belgeler ve aşağıda anılan iç test kayıtları, planlar ve raporlar depoda yer almaz.

## 1. Görsel yön

| Konu | Karar | Gerekçe |
|---|---|---|
| Genel ton | Sade, beyaz/kırık beyaz zemin, ince çizgiler, düşük gölge; gradyan yok | Brief: "premium SaaS", gradyan yasak. Yoğun veri ekranlarında (koç listesi, denetim kaydı) okunabilirlik |
| Birincil renk | (Faz 1.2) **A — Premium Indigo**: `#4c51d6` açık, `#5a5fe8` koyu. Ürün sahibi kararıdır. Değerler `src/styles/tokens.css`'te | UX belgesinde renk değişkenleri yalnızca anlam olarak tanımlı. Çivit eğitim ürünlerinde güven ve odak çağrışımı yapar; kırmızı/yeşil durum renkleriyle karışmaz |
| Bağlam renkleri | Öğrenci, koç, kurum, veli için dört ayrı ton; yalnızca üst çubuktaki bağlam işaretinde ve avatarlarda | Kullanıcının hangi panelde olduğunu bilmesi (UX §3.1). Ana arayüzü renklendirmez |
| Ders renkleri | 8 ders + "genel"; her zaman simge ve adla birlikte. (Faz 1.2) Matematik ve Geometri marka çividinden uzaklaştırıldı | UX §2: renk tek başına anlam taşımaz |
| Yazı tipi | Inter (değişken, yerel paket) | Türkçe karakter desteği, eşit genişlikli rakamlar (net, yüzde, saat). Harici yazı tipi isteği yok |
| Yarıçap | (Faz 1.2) Rol token'ları: kontrol 8, açılır pencere 12, kart ve modal 16, çekmece 20 px (`rounded-control`, `rounded-popover`, `rounded-card`, `rounded-sheet`) | Yumuşak ama "oyuncak" değil; yönetici ekranlarıyla uyumlu |
| Tema | Açık + koyu + sistem; aynı anlamsal değişkenlerden | Brief. Koyu tema MVP'de mi R2'de mi sunulacağı açık (UX-Q3) |
| Hareket | Kısa (120–480 ms), yalnızca giriş, onay işareti, iskelet; `prefers-reduced-motion` ile kapanır | Brief: aşırı animasyon yok |
| Para | `₺` ve `tr-TR` biçimi yardımcı fonksiyonda; prototipte hiçbir yerde tutar gösterilmez | Fiyat uydurmama kuralı. Gösterim biçimi açık (UX-Q6) |
| Hitap | Öğrenciye ve koça "sen"; veliye ve kurum yöneticisine "siz" (panelleri, kayıt formları ve kurum MFA kurulumu dahil). Herkese ortak ekranlar (tanıtım, giriş, e-posta doğrulama) "sen" ile yazıldı | UX §1.5 önerisi; açık karar (UX-Q2) |

## 2. Yapı ve gezinme

| Konu | Karar |
|---|---|
| Kırılımlar | Telefon < 768, tablet 768–1023, masaüstü ≥ 1024 px. En dar 320 px'te yatay kaydırma yok |
| Öğrenci | Telefonda alt çubuk: Bugün · Plan · Denemeler · Mesajlar · Daha fazla. Tablette daraltılmış, masaüstünde tam yan menü (UX §3.3) |
| Koç | Telefonda alt çubuk: Öğrenciler · Mesajlar · Şablonlar · Daha fazla. Masaüstünde öğrenci listesi + ayrıntı iki bölmeli |
| Kurum | (Faz 1.1) Masaüstünde iki gruplu yan menü: günlük işler (Genel bakış · Öğrenciler · Koçlar · Davetler · Raporlar) ve "Yönetim" (Üyeler ve roller · İlişkiler · Şablon kütüphanesi · Faturalama · Denetim kaydı · Ayarlar). Telefonda alt çubuk: Genel bakış · Öğrenciler · Davetler · Daha fazla (Faz 1.0'da Üyeler vardı). **Sapma:** UX §3.3 koç ve kurum için aynı sekmeleri öngörüyor; kurum yöneticisinin şablon değil üye, davet ve öğrenci yönettiği için ayrıldı. Ürün sahibinin onayı gerekir |
| Veli | Tek sayfa + üst menü; alt çubuk yok (UX §3.3) |
| Panel geçişi | Üst çubukta bağlam seçici (prototip kolaylığı). Gerçek üründe kullanıcı yalnızca sahip olduğu rollere geçebilir |
| Herkese açık | Tanıtım sayfası, paketler, tasarım sistemi, kayıt ve giriş akışları ayrı, sade bir çerçevede |

## 3. Öğrenci paneli (öncelikli)

- **Bugün:** günün görevleri ilk ekranda; ilerleme halkası, tek dokunuşla tamamla/geri al, D/Y/B girişi, gün sonu enerji ve not. Görev satırları ders simgesiyle; koçun atadığı görevler işaretli.
- **Plan:** haftalık görünüm (1440 px ve üstünde 7 sütunlu pano; daha dar ekranlarda gün seçici ve gün listesi, çünkü 1024–1280 px'te yan menüyle birlikte 7 sütun görev başlıklarını kesiyordu), görev ekleme/düzenleme yan paneli, hafta gezinmesi.
- **Denemeler:** TYT/AYT ayrı net eğilimi; net = D − Y/4 (açık karar D-Q6: hedef yıl için doğrulanmalı); deneme ekleme formunda ders başına soru sınırı denetimi.
- **Mesajlar:** koç sohbeti; bitmiş ilişkinin sohbeti salt okunur.
- **Daha fazla:** koçlarım (paylaşım kapsamları), gizlilik ve veri (indir, sil, kapsam daraltma), veliler, akademik profil, hesap ve güvenlik, asistan önizlemesi.
- Öğrenci her ekranda verisinin kendisinde olduğunu ve kimin neyi gördüğünü görür (K1, K3).

## 4. Koç, kurum ve veli

- **Koç listesi** 24 öğrenciyle çizildi (Faz 1.1: 100 öğrencilik örnek, tablo görünümü ve toplu işlemler eklendi, bkz. §10.4); arama, durum ve dikkat filtresi, sıralama. **Dikkat işaretleri belirleyicidir (yapay zekâ yok):** 3 gün etkinlik yok; bu hafta planlananın %50'sinden azı tamamlandı (en az 3 görev); aynı tür son iki denemede net 5 veya daha fazla düştü (`exams.read` varsa); art arda 3 görev atlandı. Eşikler örnektir.
- **Kurum:** koltuk kullanımı, koç dağılımı, askıdaki koçun öğrencilerini devretme (PRD J4: ilişki aynı kalır, yeni koç eski mesajları görmez, öğrenci bilgilendirilir), koltuk bekleyen ilişkiler, denetim kaydı (filtre + CSV), ayarlar (MFA, varsayılan kapsamlar, yönetici görünürlüğü, kurumu kapatma).
- Hassas kurum işlemlerinde "son 10 dakikada yeniden doğrulama" notu gösterilir; prototipte adım atlanır.
- **Veli:** yalnızca izin verilen kapsam. L1 (beyan edilmiş bağ) ile L2 (desteklenmiş bağ) farkı önizlenebilir. Mesajlar, gün sonu notları, koç notları ve yapay zekâ konuşmaları hiçbir seviyede gösterilmez; "Göremeyecekleriniz" kutusu bunu açıkça söyler. Ödemek veri erişimi vermez.

## 5. Hesap akışları

- Kayıt: rol seçimi → (öğrenci) ay/yıl ile yaş kapısı → hesap formu → e-posta doğrulama → kurulum sihirbazı. Koç ve kurum için doğrulamadan sonra atlanamaz MFA kurulumu ve kurtarma kodları.
- Parola: en az 10 karakter, karmaşıklık kuralı yok, sızmış parola listesine karşı denetim (SECURITY §2.2). Güç göstergesi yalnızca uzunluğa bakar.
- Aydınlatma metni "okundu" kaydı ile açık rıza ayrı kutular; isteğe bağlı rıza boş başlar.
- Giriş hataları tek tiptir ("E-posta veya parola hatalı"); "Hesabıma erişemiyorum" yanıtı hesabın varlığını sızdırmaz.
- Davet: bağlantı kodu 10 karakter (4-4-2), 24 saat, tek kullanım; geçersiz/süresi dolmuş/kullanılmış kodlar aynı hatayı verir. Kapsamlar tek tek açılıp kapanır; temel profil zorunlu, geçmiş denemeler ve gün sonu notları varsayılan kapalı, yapay zekâ kullanılamaz. Reşit olmayan öğrencide ilişki veli onayına düşer.
- Kurulum sihirbazı 6 adım (UX §4.2): yalnızca ilk adım zorunlu; başlangıç planı kural tabanlıdır (zayıf ders ×1,5, orta ×1, güçlü ×0,7 ağırlık; öneri).

## 6. Erişilebilirlik (hedef WCAG 2.2 AA)

- Her sayfada atlama bağlantısı, tek `h1`, sıralı başlıklar, görünür odak halkası.
- Form alanlarında görünür etiket; hata metni `aria-describedby` ile bağlı; gönderimde ilk hatalı alana odak.
- Dokunma hedefleri telefonda en az 44 px (alt çubuk, ana düğmeler, satır eylemleri).
- Grafiklerin her birinin ekran okuyucu için tablo karşılığı var. (Faz 1.3 düzeltmesi:) Değerler her grafikte görünür değildi; haftalık çubuklarda sayılar yalnızca ekran okuyucu tablosundaydı. Faz 1.3'te haftalık çubukların altına `tamamlanan/planlanan` (ör. `4/6`) eklendi; diğer grafiklerde güncel/son değer görünür yazılıdır, tüm değerler tablo karşılığındadır (§14).
- Renk tek başına bilgi taşımaz (durum rozetlerinde simge/metin, derslerde simge).
- Düğmenin erişilebilir adı ekranda görünen yazıyı içerir (WCAG 2.5.3, sesli komutla gezinme için). Ek bağlam `aria-label` ile değil, ekran okuyucuya özel metinle eklenir.
- Metin içindeki bağlantılar yalnızca renkle değil, alt çizgiyle de ayrılır.
- Yapışkan üst başlık ve telefondaki sabit alt çubuk klavye odağını örtmez: sayfa kaydırma payı (`scroll-padding`) bu çubukların yüksekliği kadar ayrıldı (WCAG 2.4.11).
- Kontrast: tüm metin/zemin çiftleri iki temada 4.5:1, kontrol kenarları ve odak halkası 3:1 üstünde (`tests/contrast.mjs`).

## 7. Belgelerle çelişen veya yorum gerektiren noktalar

| # | Konu | Belge | Prototipte ne yapıldı |
|---|---|---|---|
| Ç-1 | Kapalı yapay zekâ özelliği | UX §4.8: "Özellik kapalı → görünmez" | Brief "AI ekranı yalnızca görsel ve üretimde kapalı olarak işaretli" istiyor. Asistan ekranları "Önizleme · üretimde kapalı" etiketiyle gösterildi. Üretimde gizlenmeli |
| Ç-2 | Kurum mobil sekmeleri | UX §3.3: koç ve kurum aynı sekmeler | Kurum için Genel bakış · Öğrenciler · Davetler · Daha fazla (Faz 1.1) |
| Ç-3 | Renk körlüğüne dayanıklı ders paleti | UX §2 | Sekiz ayırt edilebilir renk renk körlüğünde mümkün değil; renk + simge + ad üçlüsüyle çözüldü |
| Ç-4 | Koyu tema | UX-Q3: MVP'de mi belli değil | Brief gereği tam desteklendi |
| Ç-5 | Bileşen temeli | UX-Q4: Radix mi React Aria mı | Prototipte Radix; üretim seçimi açık |
| Ç-6 | Birincil renk | Kullanılan tasarım rehberi menekşe/lavanta tonlarından kaçınmayı öneriyor | Çivit korundu; marka seçilince değişkenden değiştirilir |

## 8. Açık kararlar (arayüzde işaretli olanlar)

> **Faz 1.3:** "Açık karar" rozetleri yalnızca kurum içi test/yönetim ekranlarında (`/koc`, `/kurum`, `/tasarim` ve alt sayfaları) görünür. Öğrenci, veli, herkese açık sayfalar ve kayıt/giriş/davet/başlangıç akışlarında gösterilmez (§14). Aşağıdaki "Göründüğü yer" sütunu kararın arayüzde **nerede ilgili olduğunu** gösterir; öğrenci ve veli ekranlarında rozet artık çizilmez.

| Kod | Konu | Göründüğü yer |
|---|---|---|
| Q-04 | Koçluk ilişkisi için veli onayı zorunlu mu; asgari yaş 14 önerisi | Öğrenci kaydı, davet, veli onayları |
| Q-07 | Öğrenci başına etkin ilişki sayısı; ilişki başına koltuk; `pending_seat` bekleme süresi | Davet, kurum genel bakış, ilişkiler |
| Q-08 | Kurum yöneticisinin öğrenci görünürlüğü varsayılanı ve meta veri alanları | Kurum öğrenciler, ayarlar |
| Q-09 | Koç notlarının görünürlüğü ve saklama süresi | Koç notları, kurum ayarları |
| Q-12 | Google ile giriş MVP'de mi | Giriş ve kayıt |
| Q-13 | Şehir/okul gibi demografik alanlar | Kurulum, akademik profil |
| Q-17 | Doğum tarihinin saklanma hassasiyeti | Öğrenci kaydı |
| Q-19 | Veli bağı seviyeleri (L1/L2), kanıt türleri, öğrenci başına veli | Veli özeti, veli kaydı, onaylar |
| Q-21 | Kurum kapanınca kısıtlı mod süresi | Kurum ayarları |
| Q-22 | Veli onay isteklerinin geçerlilik süresi (7 gün örnek) | Veli onayları |
| S-Q14 | Kurum personeli rolü için MFA | Üyeler, ayarlar |
| J1 | Yalnızca TYT alan seçeneği | Kurulum |
| J2 | Geçmiş denemelerin varsayılan kapalı olması | Davet, paylaşım ayarları |
| BM-Q1 / BM-Q2 | Hangi ödeme modlarının koltuk kullandığı; paket yapısı | Faturalama, paketler |
| BM-Q4 | Deneme süresi (kartsız deneme önerisi) | Paketler SSS |
| PSP | Ödeme kuruluşu seçimi | Kurum faturalama |
| HUKUK | Aydınlatma metni ve açık rıza gerektiren işlemler | Kayıt |
| AI kapısı | Yapay zekâ üretim kapısı | Asistan önizlemeleri, kurum ayarları |
| Bildirim | Bildirim kanalı (e-posta, push, WhatsApp/Telegram) | Hesap ayarları, kurum özeti |
| Silme | Hesap silme bekleme/geri alma süresi | Gizlilik ve veri |
| Eşikler | Dikkat işareti eşikleri | Koç listesi |
| Eşleştirme | Otomatik koç atamasında seçim kuralı (prototipte en az öğrencisi olan koç); kurum koçlarına otomatik atama yapılıp yapılmayacağı (§19) | Koç davetleri ("Öğrenci arıyorum") |
| UX-Q2 / UX-Q3 / UX-Q4 / UX-Q6 | Hitap, koyu tema, bileşen temeli, para ve net gösterimi | Tasarım sistemi sayfası, genel |
| UX-Q1 / K-S11 | Ürün adı, marka ve alan adı | Logo ve tüm başlıklar ("YKS Koçluk 2.0" geçici) |

## 9. Bilerek yapılmayanlar

- Fiyat ve tutar: hiçbir pakette rakam yok ("Fiyat: belirlenmedi"). Faturalama geçmişinde tutar sütunu "Belirlenmedi".
- Satış metinlerinde yapay zekâ vaadi yok (Q-18).
- Gerçek güvenlik izlenimi verecek öğeler (kilit simgeli "güvenli" rozetleri vb.) kullanılmadı; her güvenlik adımının yanında "prototipte atlanır/gerçekleşmez" notu var.

## 10. Faz 1.1 — iyileştirmeler ve kararlar

Faz 1.1 mevcut prototipi korudu; ekranlar yeniden yazılmadı, yerinde geliştirildi. Arka uç, gerçek kimlik doğrulama, ödeme, e-posta veya yapay zekâ bağlantısı eklenmedi; bütün veriler sentetik kaldı.

### 10.1 Renk kimliği

- Üç aday palet (A · İndigo, B · Lacivert, C · Zümrüt), açık ve koyu varyantlarıyla `globals.css` içinde **yalnızca `html[data-palette]` altında** tanımlandı. Varsayılan görünüm Faz 1.0 mor-mavi paletidir ve değişmedi.
- Karşılaştırma ekranı `/tasarim/renkler`, bileşen örneği `/tasarim/renkler/ornek`. Herhangi bir sayfa `?palet=a|b|c&tema=light|dark` ile o sekmede önizlenir; tercih kaydedilmez.
- Ölçümler, puanlama ve öneri: `/tasarim/renkler` sayfası. Öneri (karar değil): şimdilik A; kurumsal satış öncelikse B, ama önce Matematik ve bilgi mavisinin markadan ayrılması gerekir; C önerilmez.
- Varsayılana yalnızca eksik iki grafik değişkeni (`chart-5`, `chart-6`) eklendi; mevcut değerlerin hiçbiri değişmedi.

### 10.2 Haftalık plan, görev ayrıntısı, görev ekleme

| Konu | Karar | Gerekçe |
|---|---|---|
| Görünümler | Hafta panosu (≥ 1280 px), Gün ve Liste. Telefonda ve tablette Gün varsayılan | 7 sütun dar ekranda görev adlarını kesiyordu (Faz 1.0 §5.3) |
| Pano kartı | Ders adı ve simgesi üstte, görev adı en çok 3 satır, alt satırda miktar (soru görevinde soru sayısı, diğerlerinde tür + süre). Tamamlama düğmesi ayrı; kartın geri kalanı ayrıntıyı açar | Tek dokunuşla tamamlama ile yanlışlıkla açılmayı ayırmak |
| Gün başlığı | Gün, tarih, bugün işareti, tamamlanan/toplam, planlanan süre, ince ilerleme çubuğu | Gün yükünü bir bakışta görmek |
| Kaynak işareti | Koçun atadığı görev kilit, kendi görevin kalem simgesiyle; anlamı plan başlığının altında her zaman yazılı | Simge tek başına anlam taşımaz |
| Ders süzgeci | Ders çipleri; seçili olan çerçeveyle ve `aria-pressed` ile belirtilir | Hızlı odaklanma; renk tek başına seçim göstermez |
| Görev ayrıntısı | Yan panel (telefonda alttan). İki bölüm: "Görev bilgileri" (koçun görevinde kilitli) ve "Senin alanların" (durum: Bekliyor/Tamamlandı/Kısmen/Atlandı, D/Y/B, gerçek süre, kendi notun) | Kilit arayüz kuralıdır; prototipte gerçek yetkilendirme yoktur (J8) |
| Görev ekleme | Gün, Ders, Görev türü, Konu (sık konu önerileriyle), Soru sayısı (yalnız soru türünde), Süre, Açıklama. Koç modunda ek olarak "Görev adı"; koçun eklediği görev taslak olarak düşer | UX §4.3 |
| Doğrulama | Gönderimde üstte hata özeti ("N alanı düzeltmen gerekiyor"), alanın altında hata metni, ilk hatalı alana odak | Formların ortak davranışı |

### 10.3 Öğrenci YKS hedef takibi

- "Hedefim" kartı: hedef bölüm ve üniversite, isteğe bağlı hedef başarı sırası, sınav türü başına hedef net.
- Karşılaştırma tabanı **son 3 denemenin ortalamasıdır**: tek denemenin dalgalanması yumuşar. Kart "Hedefine N net kaldı" der.
- **Tahmin dili yok:** kart sıralama veya yerleşme tahmini yapmaz ve bunu açıkça yazar. Puan/sıralama tahmini R2 kapsamındadır.
- Net gelişimi kartı (`NetProgressCard`) öğrenci panosunda ve koçun öğrenci ayrıntısında aynı bileşendir.

### 10.4 Koç paneli — 100 öğrenci

| Konu | Karar |
|---|---|
| Ölçek | Liste başlığında "24 öğrenci / 100 öğrenci" seçimi. 100'lük örnek 76 sentetik öğrenci ekler; bellekte üretilir, yenilenince 24'e döner |
| Görünüm | Kart ve tablo. Tablo yalnızca ≥ 768 px'te; telefonda kartlar |
| Tablo sütunları | Seçim, Öğrenci, Sınıf, Alan, Son TYT, Net değişimi, Bu hafta tamamlama, Son etkinlik, Mesaj, Dikkat. Bütün sütunlar sıralanabilir; `aria-sort`; boş değerler her yönde en sonda |
| Arama ve süzgeç | Ad araması; durum sekmeleri (Tümü · Dikkat gerektiren · Okunmamış mesaj · Veli onayı bekleyen); sınıf ve alan seçimi; hazır sıralamalar; "Filtreleri temizle" |
| Sayfalama | 25 / 50 / 100 satır; önceki/sonraki ve sayfa numaraları; "76–100 / 100" bilgisi. Sıralama veya süzgeç değişince sayfa 1'e döner |
| Çoklu seçim | Satır onay kutusu, "bu sayfadaki tümü", "filtreye uyan N öğrencinin tümü". Seçim çubuğu: toplu mesaj ve seçimi temizle |
| Toplu mesaj | Yalnızca ilişkisi etkin, mesaj kapsamı açık ve sohbeti olan öğrencilere tek tek gönderilir; diğerleri "atlanacak" diye sayıyla gösterilir. Gerçek gönderim yok |
| Dikkat işaretleri | Tabloda tek simge + sayı; ayrıntı açılır pencerede. Kartta çipler. Belirleyici kurallar, yapay zekâ yok |
| Öğrenci ayrıntısı | "Özet" sekmesi: akademik özet (KPI), paylaşım kapsamı ve **görmediğin bilgiler**, net gelişimi, deneme geçmişi, son mesajlar. Masaüstünde liste yanında önizleme paneli |

### 10.5 Kurum operasyonları

| Ekran | Ne var | Not |
|---|---|---|
| `/kurum/davetler` | Koltuk kullanımı; öğrenci ve ekip davetleri ayrı sekmede; yeniden gönder, geri al; bekleyen/süresi dolmuş/kabul edilmiş durumları | Öğrenci daveti formunda koç atama ("Sonra ata" dahil, koçun yükü ve sınırıyla), ödeme sorumlusu seçimi. **Fiyat gösterilmez** |
| `/kurum/koclar` | Koç başına yük ve sınır, "Koç ataması bekleyenler" listesi, öğrenci atama, sınır belirleme (1–200; mevcut yükün altındaysa uyarı; "Sınırı kaldır") | Sınır aşımı engel değil uyarıdır (açık karar) |
| `/kurum/raporlar` | İsimsiz grup raporu: sınıf, alan veya sınıf × alan kırılımı; bu hafta / son 4 hafta | En küçük grup 5 öğrencinin altındaysa satır gizlenir ("Gizlendi"). Öğrenci adı yoktur |
| `/kurum/uyeler` | Üyeler ve "Roller ve yetkiler" tablosu (SECURITY §4.2: Sahip, Yönetici, Koç, Personel × 13 izin) | Personel satırları S-Q14 nedeniyle "açık" işaretli |
| Öğrenciler, İlişkiler | "Koç atanmamış" süzgeci; koç atama penceresi kapasite bilgisiyle | Askıdaki koçun öğrencileri ile hiç koç atanmamış öğrenciler ayrı listelenir |

### 10.6 Veli paneli

- Her veli sayfasının başında: **"Prototip: gerçek erişim denetimi yok"**. Neyi görüp neyi göremeyecekleri yalnızca arayüzde gösterilir; gerçek üründe sunucuda ve veritabanında uygulanacaktır.
- Özet: durum özeti (bu hafta/geçen hafta tamamlama, bekleyen onay, etkin koçluk), "Onayınızı bekleyenler", koçluk ilişkileri, "Görebildikleriniz ve göremedikleriniz" (L1, L2 ve hiçbir seviyede görülmeyenler).
- Mesajlar, gün sonu notları, koç notları ve yapay zekâ konuşmaları hiçbir seviyede gösterilmez (veri modelinde `ai_conversations` kaydının sahibi öğrencidir).
- Faturalama: kimin hangi ilişkiyi ödediği ("Ödeme sorumluluğu"), veli olarak ödeyicisi olunan abonelikler, ödeme yöntemi ve faturalar. "Ödemek veri erişimi vermez." Tutar yok.

### 10.7 Tutarlılık

- Ortak bileşenler: `Table` (sıralama, `aria-sort`, kendi kabında yatay kayma), `Segmented`, `Banner` (prototip tonu dahil), `OpenDecision`, ilerleme çubukları, `NetProgressCard`, form `Field` ve hata özeti. Yeni ekranlarda ham renk yok; hepsi anlamsal değişkenler.
- Rol bazlı mobil gezinme: Öğrenci (Bugün · Plan · Denemeler · Mesajlar · Daha fazla), Koç (Öğrenciler · Mesajlar · Şablonlar · Daha fazla), Kurum (Genel bakış · Öğrenciler · Davetler · Daha fazla), Veli (üst menü). "Daha fazla" sayfası alt çubukta olmayan her bölümü açıklamasıyla listeler.
- Alt gezinme ve yan menüde rozetler: okunmamış mesaj, bekleyen davet, koç ataması bekleyen öğrenci.

## 11. Faz 1.1 açık ürün kararları

Aşağıdakiler arayüzde örnek değerle çalışıyor ama **karar değildir**. Çoğu ekranda "Açık karar · KOD" işaretiyle gösterilir.

| # | Kod | Soru | Prototipte şu an | Nerede |
|---|---|---|---|---|
| 1 | Renk kimliği | ~~Nihai marka paleti hangisi?~~ **Kapandı (Faz 1.2): A — Premium Indigo** | A varsayılan | §12 |
| 2 | Renk kimliği-2 | ~~A'daki iyileştirmeler varsayılana alınsın mı?~~ **Kapandı (Faz 1.2):** alındı; grafik renkleri ayrıca markadan bağımsız hâle getirildi | — | §12, GRAFIK_RENK_SISTEMI.md |
| 3 | Koç kapasitesi | Koç başına varsayılan öğrenci sınırı; sınır uyarı mı engel mi; koç kendi sınırını belirleyebilir mi? | Burak 30, Pınar 25, diğerleri sınırsız; aşım yalnızca uyarı | `/kurum/koclar`, atama ve davet pencereleri |
| 4 | Rapor eşiği | İsimsiz raporda en küçük grup kaç öğrenci; küçük gruplar birleştirilsin mi? | 5; küçük grup gizlenir, birleştirilmez | `/kurum/raporlar` |
| 5 | Davet süresi | Davet bağlantısının geçerlilik süresi ve hatırlatma sıklığı | 7 gün (örnek); hatırlatma yok | `/kurum/davetler` |
| 6 | Fiyat | Bireysel abonelik ve kurum koltuğu fiyatları | Hiçbir yerde tutar yok | Davet formu, faturalama ekranları |
| 7 | BM-Q1 | Kurum, öğrenci ve veli arasında kim öder; hangi ödeme modu koltuk kullanır? | Davette "Kurum öder" (koltuk kullanır) / "Öğrenci/veli öder" (koltuk kullanmaz) seçimi; velide ödeme sorumluluğu listesi | Davet formu, veli faturalama |
| 8 | S-Q14 | Kurum personeli rolünün yetkileri ve MFA zorunluluğu | Rol tablosunda personel satırları "açık" | `/kurum/uyeler` |
| 9 | Q-19 | Veli bağı seviyeleri (L1/L2), kanıt türleri ve L2'nin göreceği ek içerik | L2 önizlemede ek olarak günlük ilerleme (görev sayıları) ve TYT toplam netleri (öğrenci paylaşırsa) görünür | Veli özeti, onaylar |
| 10 | Q-07 | Öğrenci başına etkin ilişki ve koltuk kuralı | Kurumun ödediği her etkin ilişki bir koltuk kullanır; koltuk doluysa ilişki koltuk bekler | Davetler, genel bakış |
| 11 | Eşikler | Dikkat işareti eşikleri (3 gün etkinliksizlik, %50 altı tamamlama, 5 net düşüş, art arda 3 atlanan görev); kim ayarlar? | Sabit örnek değerler | Koç listesi |
| 12 | Toplu mesaj (kodsuz) | Koç birden çok öğrenciye aynı mesajı gönderebilsin mi; reşit olmayan öğrencilerde ek kural var mı? | Yalnızca mesaj kapsamı açık ve ilişkisi etkin öğrencilere, tek tek sohbetlere | Koç listesi seçim çubuğu |
| 13 | Hedef karşılaştırması (kodsuz) | Hedef net neyle karşılaştırılsın: son deneme, son 3 deneme ortalaması, en iyi deneme? | Son 3 deneme ortalaması; tahmin yok | Öğrenci panosu "Hedefim" |
| 14 | Kurum mobil sekmeleri (Ç-2) | UX §3.3'ten sapma onaylanıyor mu? | Genel bakış · Öğrenciler · Davetler · Daha fazla | Kurum telefon görünümü |
| 15 | Ölçek (teknik not) | 100+ öğrencide sayfalama, arama ve sıralama sunucuda mı yapılacak? | Hepsi tarayıcıda, bellekteki sentetik veriyle; gerçek performans ölçülmedi | Koç listesi |

## 12. Faz 1.2 — tasarım sistemi donduruldu

Mevcut prototipte **yalnızca tasarım sistemi değişiklikleri** yapıldı:
- Ekranlar yeniden yazılmadı; akış, içerik ve yerleşim değişmedi.
- Arka uç, veritabanı, kimlik doğrulama, ödeme, e-posta veya yapay zekâ bağlantısı eklenmedi.
- Bütün veriler sentetik kaldı.
- Eski uygulamaya (`public/`) dokunulmadı.

Ayrıntılı kurallar:
- [`TASARIM_SISTEMI.md`](./TASARIM_SISTEMI.md)
- [`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md)

### 12.1 Ürün sahibinin kararları

| # | Karar |
|---|---|
| 1 | Ana palet **A — Premium Indigo** |
| 2 | Grafik renkleri marka renginden **bağımsız** |
| 3 | Açık ve koyu tema desteklenir |
| 4 | Next.js 15, React 19, TypeScript ve Tailwind v4 korunur |

### 12.2 Uygulanan kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Tek kaynak | Bütün renkler `src/styles/tokens.css` dosyasında; açık ve koyu temanın 84 anahtarı aynı. `globals.css` yalnızca Tailwind eşlemesi ve ölçekleri içerir. Tailwind'in hazır renk paleti kapalı | Rengi tek yerden değiştirmek; token dışı renk sınıfını imkânsız kılmak |
| Marka token seti | Primary, hover, active, subtle (+ yazı ve kenar), focus ring; zemin, yüzey, yükseltilmiş yüzey, kenar ve üç metin tonu ayrı token | Önceden bileşenlerde 14 farklı oranla `color-mix(var(--action-primary) …)` yazılıyordu |
| Grafik renkleri | Markadan, derslerden ve durumlardan bağımsız 5 seri + nötr. Sıra sabittir. Renk körlüğünde komşu seriler en az ΔE 10,1 farklıdır. İşaretçi ve çizgi deseni zorunludur | Ürün sahibi kararı 2. Faz 1.1'de 1. seri marka rengiydi, 3. seri Kimya rengine yakındı |
| İlerleme göstergeleri | Kişisel ilerleme (halka, görev çubuğu, adım göstergesi) marka rengini kullanır. Karşılaştırmalı rapor çubukları veri rengini kullanır (`tone="data"`) | "Benim ilerlemem" bir arayüz durumudur; "değerleri karşılaştır" bir veri gösterimidir |
| Ders renkleri | Matematik `#2f5fd0` → `#0369a1`, Geometri `#6b4ad6` → `#9b2fa8` (koyu temada da). Markaya uzaklık 4,2 → 11,9 ve 4,8 → 16,3 | Matematik ve Geometri marka gibi okunuyordu |
| Koyu tema dolgu simgesi | Başarı dolgusu üzerindeki onay işareti beyaz yerine koyu mürekkep: 2,84 → 6,83:1 | WCAG 1.4.11 |
| Tipografi | 403 keyfi boyut (`text-[13px]` …) ölçek adımlarına çevrildi: `text-micro/caption/meta/body/lead/title/hero`. Başlık ve metin rolleri `TYPE` nesnesinde | Tek ölçek; görünüm değişmedi (aynı piksel değerleri) |
| Ölçüler | Kontrol yükseklikleri (`h-control-*`), duyarlı boşluklar (`px-page-x`, `px-card`, `px-dialog`), pencere genişlikleri (`max-w-dialog-*`, `w-sheet`, `max-w-page`), köşe ve gölge rolleri | Aynı değerlerin elle tekrarı yerine rol adı |
| Kart standardı | `Card` bileşeni ve aynı görünümü elle kopyalayan 47 yer, ayrıca kenarlıklı 14 panel → `rounded-card shadow-card` | Tek kart görünümü |
| Düğme yüksekliği | Düğme boyutlarına `min-h-control-*` eklendi. Koç ve kurum kayıt formunda "Hesabı oluştur" telefonda 20 px'e çöküyordu (Faz 1.1'den kalma); şimdi 36 px | Kontrol boyutu standardı her kapta geçerli olmalı |
| Denetim | `tests/tokens.mjs`; `tests/palettes.mjs` artık onu çalıştırır | Kurallar belge olarak kalmasın, test edilsin |

### 12.3 Görünümde fark edilebilecek değişiklikler

Bunlar bilerek yapıldı; Faz 1.1 hâline göre farklar:

1. **Grafik çizgi ve çubukları** artık marka çividi değil, mavi (`#0c8bbb` / `#219ed5`). Çok serili net grafiğinde seriler mavi, pas, deniz yeşili ve mürdüm.
2. **Haftalık çubukların zemini** ve **geçmiş dönem sütunları** mavinin açık tonlarına geçti; önceden çivit karışımıydı.
3. **Matematik** ders işareti camgöbeği-mavi, **Geometri** mor-pembe oldu.
4. **Seçili satır, seçili kart ve "bugün" hücresi** tek bir `primary-subtle` tonuna bağlandı. Önceden %5–14 arası farklı karışımlar vardı; ton farkı çok küçüktür.
5. **Koyu temada tamamlanan görevin onay işareti** koyu renkte (yeşil zemin üzerinde).
6. **Matematik ve Geometri dışında** ders, durum ve bağlam renkleri ve bütün nötrler **Faz 1.1 A paletiyle aynıdır**.

### 12.4 Açık tasarım konuları

Ölçümlü liste [`TASARIM_SISTEMI.md`](./TASARIM_SISTEMI.md) §13 ve [`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md) §9'dadır. Özet:

| # | Konu | Durum |
|---|---|---|
| 1 | Öğrenci bağlam rengi markaya çok yakın (ΔE 2,8); kurum bağlamı 7,1 | **Öğrenci: Faz 1.2.1'de çözüldü** (§13). Kurum bağlamı değiştirilmedi |
| 2 | Bilgi mavisi markaya yakın (7,3) | Değiştirilmedi. Durum renkleri korunmuştur |
| 3 | Fizik–Tarih ders renkleri yakın (4,4) | Faz 1.0'dan beri var; ders adı her zaman yazılı |
| 4 | Koyu temada 5. seri ile uyarı dolgusu yakın (5,3) | Bugün hiçbir grafikte birlikte kullanılmıyor |
| 5 | Geçmiş dönem çubukları 3:1'in altında (2,11 / 2,46) | **Faz 1.2.1'de çözüldü:** 3,50 / 3,51 (§13) |
| 6 | Palet karşılaştırma ekranı (`/tasarim/renkler`) ve `?palet=b\|c` önizlemesi hâlâ duruyor | Karar kaydı olarak korundu; ürün sahibi onaylarsa kaldırılabilir |
| 7 | `tests/palettes.mjs` silinmedi | Silme işlemi bu oturumda izin almadı; dosya `tests/tokens.mjs`'i çalıştıran kısa bir yönlendirmeye çevrildi |
| 8 | Görevde "48 rota" yazıyor, prototipte 53 sayfa dosyası var. Tarama 58 adresi açıyor (sorgu parametreli varyantlar, örnek öğrenci ve sohbet sayfaları, 404 dahil) | 53'ün hepsi tarandı |
| 9 | Sayfaya özgü ham ölçek kullanımları: açılış kartları `rounded-2xl`, plan gün hücreleri, mesaj balonları, `Switch` başparmağı `bg-white`, bildirim genişliği `w-[380px]` | Görsel dili değiştirmemek için bilerek bırakıldı |
| 10 | Tam taramada bir kez (koyu, 768 px, `/`) React hydration hatası #418 görüldü; 80 yeniden yüklemede tekrarlanmadı | **Faz 1.2.1'de kök nedeni bulundu ve giderildi.** Test ortamı kaynaklı değildi; uygulamadaki bir modül sınırı hatasıydı (§13) |

## 13. Faz 1.2.1 — son tasarım kalite düzeltmeleri

Kapsam yalnızca üç konudur. Bunların dışında görsel dil, marka, veri serileri ve diğer token'lar değişmedi. Faz 1.3'e başlanmadı.

| # | Konu | Karar | Neden |
|---|---|---|---|
| 1 | Aralıklı React #418 (hydration) | Erken palet betiğinin metni `"use client"` olmayan yeni bir modüle (`src/components/palette/boot-script.ts`) taşındı. `layout.tsx` artık oradan alıyor | Kök neden: sunucu bileşeni olan layout bu dizeyi `"use client"` modülünden alıyordu. Dize düz metin yerine istemci referansı olarak gönderiliyordu ve `<head>` hydration'ı JS parçalarının yüklenmesine bağlı kalıyordu. Test toleransı **değiştirilmedi**; hata kaynağında düzeltildi |
| 2 | Geçmiş dönem çubukları 3:1'in altında | `--chart-series-1-muted` nötr gri: açık `#898989`, koyu `#6d6d6d`. Bileşen kodu değişmedi | 3:1'e ulaşan mavi tonlar güncel çubuğa çok yaklaşıyordu (ΔE 5,5–10,3). Gri, doygunlukla ayrılıyor (12,4 / 18,0), renk körlüğünde de (8,3 / 16,1). Değer etiketi ve desen yollarının neden seçilmediği: GRAFIK_RENK_SISTEMI.md §9b |
| 3 | Öğrenci bağlam rengi markaya çok yakın | Böğürtlen: açık `#7e2161` / `#faecf4`, koyu `#bb88a6` / `#281a23` | Markaya ΔE 2,8 → 20,6 (açık), 2,3 → 13,4 (koyu); renk körlüğünde 0,9 → 17,0 ve 0,4 → 12,6. Marka, grafik renkleri ve diğer bağlamlar değişmedi (GRAFIK_RENK_SISTEMI.md §9a) |

**Testlere eklenenler:**
- `tests/hydration.cjs` (yeni).
- `tests/tokens.mjs`: geçmiş dönem 3:1, geçmiş ↔ 1. seri ayrımı, öğrenci bağlamı ↔ marka / bağlamlar / bilgi ayrımı.
- `tests/contrast.mjs`: geçmiş dönem 3:1.

**Görünümde fark edilebilecek değişiklikler:**
1. Öğrenci bağlam rengi artık indigo değil, böğürtlen. Görüldüğü yerler:
   - öğrenci panelinin üst çubuğu ve kenar çubuğundaki bağlam işareti,
   - bağlam seçici,
   - öğrenci avatarları (koç listesi, koç öğrenci ayrıntısı, veli özeti, koçun mesajları),
   - `Badge tone="student"`.
2. Sütun grafiklerindeki geçmiş dönem çubukları açık mavi yerine gri. Etkilenen ekranlar: veli özeti, kurum genel bakış, koç öğrenci ayrıntısı, `/tasarim`.

**Faz 1.2.1'de çözülmeyen, ölçümle kaydedilen noktalar:**
- Koyu temada öğrenci bağlam rengi diğer bağlamlardan daha az doygun (C 0,074).
- Koyu temada öğrenci bağlam rengi Türkçe ders rengine protan simülasyonunda yakın (3,0).
- Açık temada geçmiş çubuk ile güncel çubuk arasındaki açıklık farkı küçük; hiyerarşiyi doygunluk ve etiket taşıyor.
- Kurum bağlamı ve bilgi mavisi hâlâ markaya yakın.
- `chart-track` 1,37 / 1,45.
- Sütun grafiğinde `93%` biçimi (Türkçesi `%93`).

Ayrıntı: GRAFIK_RENK_SISTEMI.md §10 ve TASARIM_SISTEMI.md §13.

## 14. Faz 1.3 — doğrulama ve prototip testine hazırlık

Kapsam, Faz 1.3 hazırlık aşamasında belirlenen 8 iş paketi (İP) ve 10 kabul ölçütüdür (K1–K10). Ürün sahibinin 7 kararı aşağıdaki gibi uygulandı. Görsel dil, marka, veri serileri ve diğer token'lar değişmedi. Arka uç, kimlik doğrulama, ödeme, yapay zekâ ve veritabanı işi yapılmadı; eski uygulamaya dokunulmadı.

### 14.1 Ürün sahibinin kararları ve uygulanışı

| # | Karar | Uygulama |
|---|---|---|
| 1 | `chart-track` için Öneri A; günlük görev sayıları `4/6` biçiminde; mobilde taşma ve okunabilirlik denetlensin | İz zemini açık `#d6e7f3`, koyu `#263544`. Yeni `--chart-track-edge` (açık `#858594`, koyu `#70707e`) izin 1 px kenarı; kenar ↔ yüzey/yükseltilmiş/zemin ≥ 3,40. Gelecek günler kesik kenarla ayrılır (renk dışı işaret). Her günün altında `tamamlanan/planlanan` (ör. `4/6`), `tabular-nums` ve `tracking-tight`. 320/390 px'te taşma ve metin sığma testleri geçti. Ayrıntı: GRAFIK_RENK_SISTEMI.md §11a |
| 2 | `ColumnBars` yüzde biçimi `%93` | `format="percent"` → `formatPercent()` (`Intl.NumberFormat("tr-TR")`). Görünür etiket ve gizli tablo aynı kaynaktan. Dört çağıran yer güncellendi. Regresyon testi: `tests/percent.cjs` |
| 3 | Rapordaki 8 İP, 10 kabul ölçütü ve test planı temel | Durum tablosu iç test kaydındadır |
| 4 | WebKit, Firefox ve gerçek cihaz testleri önce Windows bilgisayarında | Testler `BROWSER=webkit|firefox` ile motor seçebilir; `tests/run-all.mjs` tek komutla koşar ve özet yazar. Adım adım rehber iç test kitindedir. Bu ortamda yalnızca Chromium koşuldu |
| 5 | Reşit olmayan katılımcıyla gerçek test yok; veli onayı ve aydınlatma metni hukuken doğrulanmadan katılımcı testi başlamaz | Kit, yalnızca 18 yaş ve üstü katılımcı tanımlar. Hukuki ön koşul kapısı **KAPALI**; aydınlatma/onay belgesi "HUKUKEN DOĞRULANMADI — KULLANMAYIN" damgalı taslak |
| 6 | Açık karar rozetleri yalnızca kurum içi test/yönetim ekranlarında | `OpenDecision` yol adına bakar: yalnızca `/koc`, `/kurum`, `/tasarim` ve alt sayfaları. Öğrenci, veli, herkese açık sayfalar ve kayıt/giriş/davet/başlangıç akışlarında hiç çizilmez (DOM'da da yok). Test: `tests/open-decisions.cjs` |
| 7 | Ana sayfanın yavaş 4G LCP'si 2,5 s'nin altına; yazı tipi stratejisi | §14.2 |

### 14.2 Yazı tipi yükleme stratejisi

| Konu | Önce (Faz 1.2.1) | Sonra (Faz 1.3) |
|---|---|---|
| Yükleme | `@fontsource-variable/inter` CSS'i; dosya ancak CSS ayrıştırılıp metin yerleştirildikten sonra keşfediliyordu | `next/font/local` (`src/app/fonts.ts`); aynı iki woff2 dosyası |
| Keşif | Geç: HTML → CSS → yerleşim → yazı tipi isteği | Erken: her sayfanın `<head>`'inde `<link rel="preload" as="font">` |
| Alt kümeler | latin + latin-ext (CSS içinde 7 alt küme tanımlı, 2'si iniyordu) | Yalnızca latin (48 KB: ç ö ü ı) ve latin-ext (85 KB: ğ ş İ). Kiril, Yunan, Vietnam tanımları kaldırıldı |
| Önbellek | `/_next/static/css` altında, CSS'e bağlı | `/_next/static/media/<özet>.p.woff2`, değişmez önbellek |
| Görünüm | `font-display: swap` | `font-display: swap` (değişmedi) |
| Yedek ölçü ayarı | Yok | Yok (`adjustFontFallback: false`). İki alt küme aynı yığında sırayla durur; ölçülen CLS ≤ 0,008 |

Neden bu yol: kök neden ağ değil **keşif gecikmesi**ydi (Faz 1.3 hazırlık ölçümü). Ön yükleme yazı tipi isteğini HTML ile aynı anda başlatır. Dosyalar `public/` altına kopyalanmadı; `next/font` içerik özetli ad ve ön yükleme bağlantısını kendisi üretiyor, böylece elle tutulan bir dosya listesi yok.

Ölçüm ve önce/sonra değerleri iç test kaydındadır.

### 14.3 Yalnızca test için tanılama paneli

Gerçek cihaz testlerinde uzaktan konsol her zaman kurulamıyor (özellikle Windows + iPhone). Bu yüzden adrese `?tani=1` eklenince sol altta küçük bir "Tanı" düğmesi açılır. Panel şunları gösterir:
- sayfa hataları, yakalanmamış söz (promise) hataları, `console.error` ve yüklenemeyen kaynaklar,
- LCP ve CLS,
- tarayıcı, görünüm alanı, DPR, tema, hareket azaltma, yazı tipi durumu, dokunmatik,
- kopyalanabilir rapor metni.

Kurallar:
- Parametre olmadan panel **hiç çizilmez**; `?tani=0` kapatır ve kayıtları siler.
- Veri yalnızca sekmenin `sessionStorage`'ında durur; hiçbir yere gönderilmez.
- Erken yakalama betiği `"use client"` olmayan bir modülde (`src/components/diagnostics/boot-script.ts`), Faz 1.2.1 hydration kuralına uygun.

Tanılama betiği 1 KB'tan uzun olduğu için React onu RSC yükünde ayrı bir **metin satırı** (`<id>:T…`) olarak gönderir; `<head>`'deki `__html` değeri bu yüzden `"$<id>"` görünür. Bu bir istemci modülü referansı değildir. `tests/hydration.cjs`'in statik denetimi buna göre kesinleştirildi: metin satırına giden referans geçer, istemci modülü referansı (`$L…` / `I[…]`) yine başarısız sayılır.

### 14.4 Etkileşim hızı (K8 — INP ≤ 200 ms)

Ölçüt: `/ogrenci`'de görev işaretleme ve `/ogrenci/plan`'da görev ekleme, 4× yavaş işlemcide betikli INP ≤ 200 ms. Faz başında bu etkileşimler 200–400 ms'ydi. Görünüm değişmeden şu dokuz değişiklik yapıldı (ölçümler iç test kaydındadır). 1–6 sayfanın yaptığı işi azaltır. 7–9 kalan işi dokunuşun ilk karesinden ayırır; bunlar olmadan ölçüt sınırdaydı (aynı kaynakla iki koşu geçti, üçüncüsü 8 durumun 3'ünde kaldı):

| # | Sorun (ölçülen) | Çözüm | Dosya |
|---|---|---|---|
| 1 | Her görev işaretlemede iki Recharts grafiği yeniden çiziliyordu | Grafik bileşenleri `memo` ile, veri içeriği aynıysa atlanır | `charts/same-props.ts`, `multi-trend.tsx`, `net-trend.tsx` |
| 2 | Görev ekleme formunu açmak bütün plan sayfasını yeniden oluşturuyordu | Formun açık/kapalı durumu formun kendi kabında (`TaskFormHost`); sayfa bir ref ile açar | `task-form.tsx`, `plan-view.tsx`, `today-view.tsx` |
| 3 | Pencere açılınca Radix `<body>`'ye `pointer-events: none` yazıyor, kaydırma kilidi bir CSS değişkeni koyuyordu; ikisi de kalıtıldığı için ~1.700 öğenin stili yeniden hesaplanıyordu | `<body>`'nin doğrudan çocuklarına satır içi `pointer-events: auto` (`ModalOpenMark`); kaydırma değişkeni `@property` ile kalıtılmaz. Arka plan yine tıklanamaz: tam ekran kaplama her açılışta işaretlenir | `ui/modal-open-mark.tsx`, `dialog.tsx`, `sheet.tsx`, `globals.css` |
| 4 | Bir görev işaretlenince ~380 bileşen yeniden oluşturuluyordu (çoğu menü ve görev satırlarındaki ipuçları) | `TaskRow`, `PlanCard`, `SideNavItem`, `UpcomingExamCard` `memo`; `useTaskToggle` kimliği sabit bir işlev döndürür. 380 → 174 bileşen | `task-row.tsx`, `plan-view.tsx`, `app-shell.tsx`, `today-view.tsx` |
| 5 | Görev formunun ve görev ayrıntısının gövdesi tıklamayla aynı karede oluşturuluyordu | `SheetContent deferBody`: çerçeve (başlık, Kapat, alt düğmeler) hemen çizilir, gövde bir sonraki karede (`useDeferredValue`). Panel baştan son yüksekliğinde açılır (telefonda 92dvh), zıplama yok. Odak zaten "Kapat"a gidiyordu; değişmedi | `ui/sheet.tsx`, `task-form.tsx`, `task-sheet.tsx` |
| 6 | "Ekle" ile kaydedince panel kapanırken form yeniden oluşturuluyordu | Kapanırken gövde son hâliyle donar (`memo` karşılaştırıcısı). Kaydetme 195 → 129 bileşen | `ui/sheet.tsx` |
| 7 | Bir dokunuş, deponun bütün abonelerini (öğrenci panosunda ~170 bileşen) aynı karede yeniden oluşturuyordu; 4× yavaş işlemcide bu tek başına 150–300 ms | Dokunuştan gelen depo güncellemeleri `startTransition` içinde: React işi parçalara böler, araya giren dokunuşlara yer açar. Kapsam: görev işaretleme, "Geri al", görev formunu kaydetme | `today-view.tsx`, `task-form.tsx` |
| 8 | 7 tek başına uygulansa basılan kutu da geç değişirdi | `CompleteToggle` basıldığı karede yeni durumu gösterir (`useOptimistic`); depo aynı sonuca varınca fark kalmaz. Hedef durum iyimser değerden değil depodaki görevden hesaplanır, bu yüzden çift dokunuş aynı sonuca varır | `task-row.tsx` |
| 9 | "Görev ekle" panelinin **ilk** açılışı sonrakilerin yaklaşık iki katı sürüyordu (soğuk kod yolu) ve tek başına 216 ms'ye çıkabiliyordu | Panel bir geçişle açılır (`TaskFormHost.open`). Kapanış geçiş değildir: "Ekle" veya "Vazgeç" ile panel aynı karede kapanır | `task-form.tsx` |

Kurallar (TASARIM_SISTEMI.md §15):
- `memo`'lu satırlara satır içinde yazılmış ok işlevi verilmez; işleyiciler kimliği sabit olmalıdır.
- `deferBody` yalnızca içeriği telefonda da paneli dolduran ağır formlarda kullanılır.
- `ModalOpenMark` yalnızca kaplaması olan Dialog/Sheet'te kullanılır; Select ve açılır menülerde kullanılmaz.
- Dokunuştan gelen ve çok bileşeni etkileyen depo güncellemesi `startTransition` içinde yapılır; basılan kontrol sonucu kendisi hemen gösterir.
- Geçişle açılan pencere tıklamayla aynı görevde ekrana gelmez. Testler öğeyi bekler (`waitFor`), tıklamadan hemen sonra saymaz.

**Geçişin gizleyebileceği şey ayrıca ölçülür.** Geçiş INP'yi düşürür, çünkü INP yalnızca dokunuştan sonraki ilk kareye bakar. Sayfanın geri kalanı (sayaçlar, ilerleme çubuğu, grafikler, yeni görev kartı) birkaç kare sonra gelir. Bu gecikmenin büyümesini INP göstermez. Bu yüzden `tests/inp.cjs` her etkileşimde "tam güncelleme" süresini de ölçer: dokunuştan, sayfadaki son ilgili DOM değişikliğine kadar geçen süre (`MutationObserver`). Sınır 1000 ms (`FULL_MAX`); güncelleme hiç gelmezse test başarısız olur. Ölçülen değerler iç test kaydındadır.

**Kullanıcının gördüğü fark.** İşaretlenen kutu eskisinden daha erken dolar; "3/6 görev" sayacı ve grafik bir an sonra güncellenir (4× yavaş işlemcide ortanca ~0,1 s, normal işlemcide fark edilmez). Panel açılışında görünür bir fark yoktur. Yeni özellik, metin ya da renk yoktur.

**Bu çalışmada bulunan eski hata — odak dönüşü (WCAG 2.4.3).** Radix, pencere kapanınca odağı yalnızca pencere `<Dialog.Trigger>` ile açıldıysa açan öğeye geri verir. Bu prototipteki pencerelerin çoğu programla açıldığı için odak Faz 1.0'dan beri `<body>`'ye düşüyordu. Bunu yeni `tests/modal.cjs` yakaladı. Düzeltme `ui/focus-return.ts`: açılışta odaktaki öğe saklanır, kapanışta ona dönülür. Panelden panele geçişte (görev ayrıntısı → Düzenle → form) odak sonunda görev satırına döner.

### 14.5 Bu fazda bilerek yapılmayanlar

- WebKit, Firefox, gerçek cihaz ve ekran okuyucu testleri bu ortamda **koşulmadı**; hazırlandı (iç test kiti).
- Kullanılabilirlik testi başlatılmadı. Hukuki ön koşul kapısı kapalı.
- Uygulamaya yeni özellik eklenmedi. Görünür arayüz değişiklikleri yalnızca kararlar 1, 2, 6 ve 7 ile sınırlı. §14.4'teki değişiklikler görünümü değiştirmez. İki davranış farkı vardır: pencere kapanınca odak açan öğeye döner (erişilebilirlik düzeltmesi) ve işaretlenen kutu sayfanın geri kalanından bir an önce güncellenir (§14.4, 7–8).
- Depo yapısı (tek Context) değiştirilmedi. Seçicili abonelik (`useSyncExternalStore`) daha çok bileşeni atlatırdı, ama 35 dosyada 66 çağrıyı etkiler ve `useSyncExternalStore` güncellemeleri geçişle bölünemez (eşzamanlı işlenir); bu yüzden §14.4'teki 7–9 ile birlikte kullanılamaz. K8 bu olmadan karşılandı. Gerçek arka uca geçerken yeniden değerlendirilmeli.

## 15. Denetim düzeltmeleri — gizlilik ve veri hakları (10 Aralık 2026)

Kapsam: denetim raporunda ürün sahibinin düzeltilmesini istediği dört maddenin (5.3, 6.1, 6.10, 5.6) **bu prototipteki** karşılıkları. Dördü de kişisel veriyle ilgilidir; 6.10 ayrıca doğrudan bir hesap güvenliği sorunudur: başkasının parolasını belirleyen ya da saklayan bir sistemde, o parolayı bilen ya da saklandığı kaydı okuyabilen herkes hesaba girebilir.

Arka uç, veritabanı, gerçek silme ya da dosya üretimi yoktur. Hukuki metin yazılmadı. Buradaki kararlar arayüz kararıdır; hukuk incelemesi ve ürün sahibinin onayıyla kesinleşir.

### 15.1 Dört maddenin bu prototipteki karşılığı

| Madde | Önce | Sonra |
|---|---|---|
| **5.3** Aydınlatma metnine her yerden ulaşım | Özet yalnızca kayıt formundaki "okudum" kutusunun penceresindeydi. Giriş ekranında, altbilgide ve hesap ayarlarında bağlantı yoktu | Herkese açık sayfa `/aydinlatma`; herkese açık bütün sayfaların altbilgisinde bağlantı; giriş formunun altında koşulsuz görünen düğme (pencere açar, yazılan e-posta kaybolmaz); dört rolün hesap sayfasında "Gizlilik ve veri" kartının ilk satırı |
| **6.1** Dış yazı tipi isteği | Sorun yok: Inter Faz 1.3'ten beri sitenin kendi sunucusundan geliyor (§14.2) | Kaynak değişmedi. Yeniden doğrulandı: `typed` testinde site dışına istek 0 |
| **6.10** Başkasının parolasını belirleme ya da saklama | Sorun yok: tasarımda kimse başkasının parolasını belirlemez; davet edilen kişi hesabını kendisi açar | Bu kural koç ve kurum davet ekranlarında açıkça yazıldı. Testler: davet ve üye ekranlarında parola alanı yok; parola alanları gizli yazılır; yazılan parola hiçbir isteğe, adrese ya da depolamaya girmez |
| **5.6** Tam silme ve saklama süreleri | Veri indirme ve hesap silme yalnızca öğrencideydi; neyin silineceği tek cümleydi. Kurumun, biten ilişkilerden kalan koç notlarını görebileceği ya da silebileceği bir ekran yoktu | Dört rolde veri indirme ve hesap silme; "silinecekler" ve "bir süre daha saklanacaklar" listeleri; iptal edilebilir talep. Kurum panelinde "Saklama ve silme" ekranı |

### 15.2 Arayüz kararları

| # | Karar | Neden |
|---|---|---|
| 1 | Aydınlatma özeti **role göre** seçilir, hitap biçimine göre değil: öğrenci kendi özetini, koç/kurum/veli yetişkin özetini görür. Giriş ekranı ve herkese açık sayfa ikisini birlikte gösterir | Koça "sen" denir ama koç yetişkindir; hitap ile içerik ayrı şeylerdir (§15.3, ilk satır) |
| 2 | Giriş ekranındaki bağlantı pencere açar, sayfa değiştirmez; dokunma hedefi en az 44 px | Yazılan e-posta kaybolmasın; bağlantı her durumda (hata dahil) görünür kalsın |
| 3 | Öğrencide veri indirme ve hesap silme **tek yerde** (Gizlilik ve veri sayfası); hesap sayfasındaki kart oraya bağlanır | Aynı yıkıcı işlem iki yerde durmasın |
| 4 | **Hiçbir süre söz olarak yazılmaz.** Bekleme ve saklama süreleri için "henüz belirlenmedi" denir; silme penceresindeki liste "taslaktır… hukuk incelemesinden sonra kesinleşecek" notuyla sunulur | SECURITY §12.1 tablosu "öneri" başlıklıdır; PRD J14'teki 30 günlük bekleme açık karardır. Ürün sahibi kuralı: hukuki gereklilik varsayılmaz |
| 5 | Listelerin kaynağı tasarım belgeleridir: sahiplik ve yaşam döngüsü matrisi, imha kuralı ve ilgili ürün gereksinimleri | Liste uydurulmadı; belgede olmayan satır eklenmedi |
| 6 | Hesap silme: "SİL" yazma + onay kutusu; talep "bekliyor" durumuna geçer ve aynı düğmeden iptal edilir. Düğme tek bir öğedir, yalnızca adı değişir | Kazara silmeyi önlemek; pencere kapanınca odak aynı düğmede kalsın (WCAG 2.4.3) |
| 7 | Kurumun **tek sahibi** hesabını silemez; pencere sahiplik devrine ya da kurumun kapatılmasına yönlendirir | FR-ORG-02: en az bir sahip zorunlu |
| 8 | Kişisel silme talebi kurumun denetim kaydına **yazılmaz** | Kişinin kendi hesabıyla ilgili kararı kurum yöneticilerine görünmemeli. Gerçek üründe nereye kaydedileceği açık (§15.4) |
| 9 | Saklama ekranında koç notlarının **içeriği gösterilmez**; yalnızca öğrenci, koç, bitiş tarihi ve not sayısı. Denetim kaydına da içerik yazılmaz | Silme kararı için içerik gerekmez; en az veri |
| 10 | Süresi dolmamış notlar da silinebilir, ama ayrı bir uyarıyla ("Saklama süresi henüz dolmadı"). Toplu silme yalnızca süresi dolanları kapsar | Erken silme kurumun hakkıdır; toplu işlem yanlışlıkla erken silmesin |
| 11 | Saklama süresi seçenekleri (90 gün, 180 gün, 1 yıl, 2 yıl) ve öteki kayıt türlerinin süreleri "Öneri" olarak işaretlidir; faturalarda "Öneri" rozeti yoktur | Fatura süresi öneri değil mevzuat konusudur; kaç yıl olduğunu mali müşavir ve hukukçu söyleyecek |
| 12 | Veri indirme ve hesap silme pencerelerinde yeniden kimlik doğrulama notu (prototipte adım atlanır) | SECURITY §2.4, FR-AUTH-07 |
| 13 | Silinen satırın düğmesi artık sayfada olmadığı için odak listenin başlığına gider | Odak `<body>`'ye düşmesin; ekran okuyucu kullanıcısı nerede olduğunu bilsin |

### 15.3 Bu çalışmada bulunan hatalar

Önceki fazlardan kalanlar:

| Hata | Ne zamandan beri | Düzeltme |
|---|---|---|
| Koç kaydında aydınlatma penceresi **öğrenci** özetini gösteriyordu ("doğum ayı/yılını işliyoruz", "18 yaşından küçüksen…") | Faz 1.0 | Özet role göre seçilir (`register.tsx`, `auth-shared.tsx`) |
| Kurum yöneticisinin kişisel hesap sayfası yoktu; profil menüsü yalnızca kurum ayarlarına gidiyordu. Parola, oturumlar ve veri hakları için yer yoktu | Faz 1.0 | `/kurum/hesap` ("Hesabım"); menü ve profil menüsü bağlantıları |
| Pencereyi açan öğe pencere kapanırken sayfadan kalkmışsa odak `<body>`'ye düşüyordu | Faz 1.3 (`focus-return.ts`) | Yedek hedef: `data-focus-fallback` ya da ana içerik |

Bu çalışmada yazılan kodda, bitmeden önce bulunup düzeltilenler:

| Hata | Nasıl bulundu | Düzeltme |
|---|---|---|
| "Hesabımı sil" ve "Süresi dolanları sil" düğmeleri kırmızı yerine normal metin renginde çiziliyordu (`cn()` sınıfları birleştirmez, sonraki sınıf kazanmaz) | Ekran görüntüsü incelemesi | `text-danger!` |
| Silme penceresinde onay alanı uzun listenin altında kalıyor, hata mesajı görünmeyebiliyordu | Ekran görüntüsü incelemesi | İki ayrı hata; ilk hatalı alana odak (kaydırır) |
| Kişisel silme talebi kurumun denetim kaydına yazılıyordu | Kod gözden geçirme | Yazım kaldırıldı; `privacy` testi G1–G2 |
| Faturalar satırında yanıltıcı "Öneri" rozeti | Kod gözden geçirme | Rozet yalnızca öneri olan sürelerde |
| Silme listelerinde abonelik iptali, onay kayıtlarının saklanması ve koçun kendi şablonları eksikti | Listeler tasarım belgelerindeki sahiplik matrisi ve ürün gereksinimleriyle satır satır karşılaştırıldı | Eklendi; `privacy` testi E1b–E1d |

### 15.4 Açık sorular

Ürün sahibi kararı:

1. Bekleme (geri alma) süresi kaç gün olacak? (PRD J14: 30 gün önerisi, açık karar.)
2. Erişimler hangi anda kapanacak: talep anında mı, bekleme süresi dolunca mı?
3. Talep iptal edilince biten ilişkiler ve paylaşımlar kendiliğinden geri gelecek mi?
4. Koç notlarının saklama süresi değişince, daha önce bitmiş ilişkilere uygulanacak mı? Platform üst sınırı ne olacak? (Q-09; öneri: ilişki bitişi + 2 yıl.)
5. Öğrenciyle paylaşılan koç notları kurum silince öğrencide kalacak mı? (Q-09, B-40.)
6. Sahiplik devri nasıl yapılacak: kim onaylar, bekleme süresi var mı? (FR-ORG-02 yalnızca "en az bir sahip" der.)
7. Kişisel silme taleplerinin kaydı nerede tutulacak ve kim görecek?
8. Veri indirme biçimi: prototipte JSON ve CSV seçilir (Faz 1.0'dan beri); PRD J14 "JSON + okunabilir PDF/HTML özet" der. Hangisi?
9. Yapay zekâ sohbetleri listede yok, çünkü asistan yalnızca önizleme (K5). Özellik açılırsa "silinecekler"e eklenmeli (veri modelindeki imha kuralı).

Hukuk görüşü gerektirenler:

10. Aydınlatma metninin gerçek içeriği; öğrenci ve yetişkin roller için ayrı metin gerekip gerekmediği.
11. "Bir süre daha saklanacaklar" listesinin hukuka uygunluğu: özellikle öğrenci hesabını sildikten sonra kurumun koç notlarını (ad çıkarılmış olarak) tutması, onay kayıtlarının ve işlem kayıtlarının saklanması.
12. Saklama süreleri: mesajlar (Q-11), denetim kaydı (S-Q3), davetler, faturalar (mali müşavir).
13. Reşit olmayan öğrencide velinin silme talebinde bulunması ve öğrencinin talebinde veliye bildirim (PRD J14/3).
14. Bekleme süresinin KVKK'daki 30 günlük yanıt süresiyle ilişkisi (PRD J14/4).

### 15.5 Bilerek yapılmayanlar

- Hukuki metin yazılmadı ya da değiştirilmedi. Aydınlatma özeti Faz 1.0'daki örnek cümlelerdir; yalnızca yeri değişti.
- Gerçek silme, dışa aktarma dosyası, zamanlanmış imha işi, e-posta bildirimi yok. Bütün işlemler yalnızca sekmenin belleğindeki örnek veriyi değiştirir.
- Sahiplik devri ve kurum kapatma akışları tasarlanmadı.
- Denetim raporundaki öteki maddeler bu çalışmanın dışında: prototip için onaylanmayanlar (1.3, 2.3, 4.5, 5.10) ve avukat görüşü bekleyenler (5.4, 5.5, 5.7, 5.8, 6.5).
- WebKit, Firefox, gerçek cihaz ve ekran okuyucu testleri bu ortamda koşulmadı.

## 16. Barındırma düzeltmesi — erken betiklerin yeri ve form alanı eşitlemesi (11 Aralık 2026)

Canlı önizlemede görülen React #418 hatasının düzeltmesi. Görünen arayüzde, metinlerde ve renklerde değişiklik yok; değişen, sayfanın açılış anındaki davranışıdır. Ölçümler, testler ve dosya listesi iç kayıtlardadır.

### 16.1 Kararlar

1. **Kök düzende `<head>` öğesi yok; erken betikler React ağacının dışında.** Üç erken betik (tema, `?palet=`, `?tani=1`) `src/app/early-scripts.tsx` ile sunucu HTML'inin `<head>` bölümüne eklenir (`useServerInsertedHTML`); React tarayıcıda bunları eşlemeye çalışmaz. Neden: barındırma hizmeti (Netlify) her sayfanın `<head>` bölümüne, ilk `<meta>` etiketinin arkasına bir satır sonu ve bir yorum ekliyor. React, `<head>` içinde kendi çizdiği sıralı çocukları (satır içi `<script>`) eşlerken araya giren metin düğümünde duruyor ve bütün sayfayı tarayıcıda yeniden kuruyor. Kök düzende `<head>` olmayınca orada eşlenecek sıralı çocuk kalmıyor; `<head>`'e ne eklenirse eklensin sonuç değişmiyor. **Kural:** bu betikleri kök düzene `<head>` çocuğu ya da `<body>` başına React öğesi olarak geri taşıma; `<head>`'e React'in sırayla eşleyeceği başka bir öğe de ekleme (başlık, `meta`, `link` etiketleri Next.js'in `metadata` yoluyla eklenir; onlar bu sorundan etkilenmez).
2. **Tema, gövde oluşmadan uygulanır.** Yeni tema ön betiği (`src/components/theme/boot-script.ts`) kayıtlı temayı `<head>` içinde okur ve `dark`/`light` sınıfını `<html>`'e yazar. Tema kitaplığının (`next-themes`) `<body>` başındaki kendi betiği yerinde duruyor ve aynı sonucu yeniden yazıyor; tema seçimi, kayıt anahtarı (`yks2-tema`) ve `?tema=` test parametresi eskisi gibi çalışıyor. Anahtar tek sabitten okunur; test, ön betikle kitaplığın aynı anahtarı kullandığını denetler.
3. **Sayfa hazır olmadan yazılan metin korunur.** Ortak `Input` ve `Textarea` bileşenleri ekrana ilk bağlandıklarında kutudaki metni bileşene verilen değerle karşılaştırır; farklıysa alanın kendi `onChange` işleyicisini o metinle bir kez çağırır. Alana yazılmaz; imleç, seçim ve klavyenin yazım durumu yerinde kalır. Bu, barındırma eklemesinden **bağımsız** ikinci bir kayıp yolunu kapatır (React hydration sırasında kutudaki metni bırakır ama bileşenin durumunu güncellemez; ilk yeniden çizimde kutu boşalır). Yan sonuç: tarayıcının sayfa hazır olmadan geri yüklediği ya da otomatik doldurduğu değerler de artık bileşenin durumuna geçer.
4. **Kalıcı denetim iki yerde.** `tests/hydration.cjs` (barındırma eklemesi, koyu tema kareleri, erken yazma akışları, statik yapı denetimleri) ve `scripts/onizleme.mjs` (paket üretilirken her sayfada üç erken betik).

### 16.2 Sözleşmeler (kod yazarken uyulacaklar)

- `Input`/`Textarea`'ya verilen `onChange` işleyicileri olaydan yalnızca `e.target.value` (ya da `e.currentTarget.value`) okumalıdır. Eşitleme çağrısında işleyiciye gerçek bir tarayıcı olayı değil, yalın bir olay nesnesi verilir. Bugünkü kullanımların (54 `Input`, 10 `Textarea`) hepsi böyledir.
- Değeri dışarıdan yönetilmeyen (yalnız `defaultValue` alan) alanlarda eşitleme yapılmaz; tarayıcı metni zaten korur.
- Bu iki bileşenin dışında, doğrudan `<input>` ya da `<textarea>` yazılan yerler eşitleme kapsamında değildir; yeni metin alanları ortak bileşenlerle yazılmalıdır.

### 16.3 Denenip bırakılanlar

| Seçenek | Neden bırakıldı |
|---|---|
| İki betiği `<body>` başına, tema betiğinden önce almak (§M.5'teki ilk aday) | #418 gidiyor, ama koyu temada açık renkli ilk kare **artıyor**: 88 koyu yüklemede 7 ve 5 (canlıdaki düzende 792 yüklemede 1) |
| İki betiği `<body>` içinde tema betiğinden sonra koymak | Açık renkli ilk kare yine var: 1/176, 4/176, 8/352 |
| Form alanına gerçek bir `input` olayı yollamak | Metin korunuyor ama imleç sona atlıyor (3 → 6) |

Seçilen düzende ölçülen: Netlify eklemesiyle #418 yok; koyu temada açık renkli kare 352 yüklemede 0 (eklemesiz) ve 352 yüklemede 0 (Netlify'ın gerçek 326 baytıyla).

### 16.4 Bilinen yan etkiler ve açık konular

- `/kayit/ogrenci/` ve `/kayit/veli/` sayfalarının içeriği artık “Yükleniyor” iskeleti olmadan doğrudan geliyor (sayfalar küçüldüğü için React böyle gönderiyor; içerik aynı). Bu yol testte ayrı bir akışla sınanıyor.
- Koruma `<head>` içindir. Bir barındırma hizmeti `<body>`'nin **başına**, React'in beklediği ilk öğeden önce metin eklerse aynı tür hata yeniden oluşabilir; Netlify bugün bunu yapmıyor. Kalıcı test yalnızca bilinen eklemeyi (ilk `<meta>` sonrası satır sonu + yorum) taklit eder.
- Yalnızca Chromium'da ölçüldü; Safari, Firefox ve gerçek telefon denenmedi.

## 17. Ana sayfa yenileme (12 Aralık 2026)

Kapsam: herkese açık ana sayfa (`/`), üst menü ve altbilgi. Plan, testler ve dosya listesi iç kayıtlardadır.

Ürün sahibi uygulama sırasında şu yönü verdi: mevcut tasarıma gereğinden fazla bağlı kalınmasın; gerekirse yerleşim, gezinme ve görsel hiyerarşi baştan kurulsun; ama her büyük değişikliğin arkasında bir kullanıcı ihtiyacı olsun, kullanılabilirlik, erişilebilirlik ve performans feda edilmesin. Bu yönle ana sayfada **yerleşim ve hiyerarşi** plandan ayrıldı (§17.2). **Renkler ve arayüz bileşenleri değişmedi.** Ürünün geneli için renk kimliği ve bileşenler ayrı bir öneri olarak hazırlanacak; onaysız uygulanmaz.

### 17.1 Kararlar

| # | Bölüm | Karar | Kimin hangi ihtiyacı |
|---|---|---|---|
| 1 | Giriş | Onaylı iki cümlelik başlık büyük boyutta, iki ayrı satırda. Tek birincil düğme (öğrenci) ve "Nasıl çalışır?"; koç ve kurum için metin bağlantıları. Sağda fotoğraf ve üstüne binen telefonda gerçek "Bugün" ekranı | Siteye gelenlerin çoğu öğrenci: ilk ekranda ne olduğunu ve nereden başlayacağını görmeli. Koç ve kurum da doğrudan yolunu bulur, ama öğrenciyle aynı ağırlıkta yarışmaz |
| 2 | Tanıtım | Her an tek mesaj: büyük adım başlığı ve kısa metin; yanında telefon. Sayfa kaydırıldıkça telefonun içindeki gerçek ekranlar akar. Beş numara hem konumu gösterir hem doğrudan o adıma götürür (optik formdaki yuvarlak gibi: etkin dolu, geçilenler açık ton, gelecekler boş halka) | Öğrenci ürünü kendi ekranlarıyla, sırasıyla görür. Otomatik ilerleme yok: hız kaydıranın elinde. Numaralar klavyeyle de kullanılır |
| 3 | Tanıtım, alt alta düzen | Hareket azaltma isteyenler, yüksekliği 560 px'ten kısa ekranlar ve JavaScript'in yüklenmediği durum: beş adım alt alta. Geniş ekranda üç sütunlu akış (iki ekranlı son adım iki sütun) | Kaydırmaya bağlı hareket istemeyen kişi aynı içeriği eksiksiz ve tek bakışta görür |
| 4 | Roller | Kartlar iki anlamlı sıraya dizilir: üstte öğrenci ve velisi (telefon, 7/5), altta koç ve kurum (bilgisayar, 6/6). Her kartın metni o rolün neyi **görmediğini** de söyler | Cihaz, rolün ürünü nerede kullandığını anlatır; öğrenci birincil kitle olduğu için en geniş kart onundur. Veli ve kurum için ilk soru "ne görebilirim"dir |
| 5 | Nasıl çalışır? | Soyut halka yerine gerçek bir haftanın zaman çizelgesi: Hafta başı → Hafta boyunca → Deneme günü → Hafta sonu → yeni hafta. Deneme gününde gerçek net grafiği. Prototipte olmayan iki adım "Planlanıyor" etiketli ve soluk | YKS hazırlığının gerçek ritmi haftadır. Çizelge sırayı açıkça gösterir, telefonda da aynı düzende okunur; halkada metin küçülüyor ve başlangıç noktası belirsiz kalıyordu |
| 6 | Güven | "Kim neyi görür, baştan belli": beş kural ve yanında denenebilen paylaşım örneği (dört anahtar; özet anında değişir, hiçbir şey kaydedilmez). Yapay zekâ notu altta | Reşit olmayan öğrenci ve velisi için en hassas soru budur. Söz yerine çalışan bir örnek gösterilir |
| 7 | Panellerde başka neler var? | Yalnızca prototipte açılıp denenebilen altı özellik; başlıklar ilgili ekrana bağlanır. Kart dizisi değil, iki sütunlu liste | Tanıtımda görünmeyen ama var olan işler (şablon, toplu mesaj, koltuk, denetim kaydı, veri hakları) koç ve kurum için önemlidir |
| 8 | Sınavlar | "Şimdilik yalnızca YKS": YKS vurgulu, KPSS, DGS ve LGS "Planlanıyor". Telefonda kısa satırlar | Başka sınava hazırlanan kişi boşuna hesap açmasın |
| 9 | SSS | Altı soru, tarayıcının kendi aç/kapa öğesiyle (JavaScript yok) | Kayıttan önceki sık soruların yanıtı tek yerde |
| 10 | Son çağrı | Üç rol düğmesi; veli için ayrı açıklama ve bağlantı ("siz" diye seslenilir, kayıt ekranındaki dille aynı) | Veli hesabı öğrencinin daveti ya da bağlantı koduyla açılır; bunu kayıttan önce bilmeli |
| 11 | Üst menü ve altbilgi | Menü: Uygulama, Nasıl çalışır, Güven, Sınavlar, SSS, Paketler. Altbilgi: Ürün, Kayıt, Prototip ve Yasal sütunları; fotoğrafların yapay zekâ ile üretildiği notu altbilgide | Menü sayfadaki bölümlerin sırasını izler. Fotoğraflardaki kişiler gerçek değildir; bu her sayfada yazmalı, görselin altında değil |

### 17.2 Plandan ayrılan yerler

| Plan | Uygulanan | Neden |
|---|---|---|
| Yeni token yok (§6) | İki yazı boyutu eklendi: `--text-display` (36–72 px) ve `--text-headline` (30–48 px), yalnızca ana sayfa | Ürün sahibinin yeni görsel hiyerarşi yönü. Panellerin yazı ölçeği değişmedi. Boyutlar ekran genişliğiyle büyür; rem payı büyük tutuldu ki tarayıcı yakınlaştırması da başlığı büyütsün |
| Döngü masaüstünde halka (§4.4) | Haftalık zaman çizelgesi | §17.1, 5. karar |
| Tanıtımda masaüstü: solda beş adımın listesi, sağda telefon (§4.2) | Beş numara ve tek büyük başlık | Görünür beş başlıklık liste etkin adımla yarışıyordu. Beş başlığın hepsi numaraların erişilebilir adında ve alt alta düzende durur |
| Rol sırası: Öğrenci, Koç, Kurum, Veli; geniş ekranda dört sütun (§4.3, §11) | Öğrenci, Veli, Koç, Kurum; 7/5 ve 6/6 | Aile tarafı ve profesyonel taraf ayrı sıralarda; dört eş kart birbirinin kopyası gibi görünüyordu |
| Roller 640 px'te iki sütun (§11) | 768 px'e kadar tek sütun | Kartın içindeki cihaz görüntüsü 640–767 px arasındaki yarım genişliğe sığmıyordu |
| Güven bölümünün başlığı reşit olmayan kullanıcılar üzerine bir iddiaydı | "Kim neyi görür, baştan belli" | İddia doğrulanmış bir veriye dayanmıyordu (proje kuralı 8) |
| SSS'de "Hangi sınavlar?" | Soru kaldırıldı | Hemen üstteki Sınavlar bölümü yanıtlıyor |
| — | Döngüdeki grafiğin kodu bölüme yaklaşınca yüklenir | Grafik kitaplığı ilk açılışta indirilmesin (LCP) |
| — | Telefon çerçevesinin köşe ve kenar ölçüleri yüzdeyle | Çerçeve 100 px de olsa 330 px de olsa aynı görünsün. Bu bir donanım çizimidir; arayüz token'ı değildir |

### 17.3 Sözleşmeler (kod yazarken uyulacaklar)

- Ana sayfadaki uygulama görüntüleri **her zaman gerçek panelden** çekilir (`npm run onizleme` son adımda yeniden çeker; `scripts/ekran-goruntuleri.mjs`). Panel ya da örnek veri değişince `shots.ts`'teki alt metinler elle güncellenir. Ad ve boyutların `ekranlar.json` ile aynı olduğunu `landing` testi denetler.
- Her cihaz çerçevesinde, döngü grafiğinde ve paylaşım örneğinde "Örnek veri" etiketi bulunur; kaldırılmaz.
- Görünmeyen temanın görselleri indirilmez: iki tema da sayfadadır, görünmeyen `display: none` ve `loading="lazy"`. Tanıtımın şeridi yalnızca etkin temanın ekranlarını yükler.
- `PhoneFrame` ve `LaptopFrame` kendini `relative` konumlandırır. Çağıran `absolute`, `fixed` ya da `sticky` verirse onunki kullanılır (`frameClass`). `cn()` çakışan sınıfları ayıklamaz; başka bir konum sınıfı eklenirse aynı denetim genişletilmeli.
- Tanıtımın ekran sayısı değişirse şeridin yüksekliği (`h-[600%]`, her ekran `h-1/6`) ve testteki adım/ekran eşlemesi (`STEP_OF_SCREEN`) birlikte değişir.
- Bir görsele `sizes` yazılırken bütün kırılma noktalarındaki gerçek genişlik hesaplanır; `landing` testi gereğinden büyük ya da büyütülmüş dosyayı yakalar.

### 17.4 Bu çalışmada bulunup düzeltilen hatalar

| Hata | Nasıl bulundu | Düzeltme |
|---|---|---|
| Giriş ve rol kartlarındaki telefon ve bilgisayar, fotoğrafın üstüne binmek yerine altına düşüyordu: çerçevenin kendi `relative` sınıfı çağıranın `absolute` sınıfını eziyordu | Ekran görüntüsü incelemesi | `frameClass` (§17.3) |
| Son çağrıdaki veli bağlantısı cümlenin içindeydi; 44 px'lik dokunma alanı satır aralığını bozuyordu | Ekran görüntüsü incelemesi | Bağlantı kendi satırında |
| Başlığın iki cümlesi arasında boşluk yoktu; ekran okuyucu ve kopyalama "belli.Yol" diye birleştiriyordu | `landing` testi | Görünmeyen boşluk |
| Tablette rol kartlarındaki bilgisayar görüntüsü gerekenin iki katı genişlikte iniyordu (`sizes` yanlış) | `landing` testi | `sizes` kırılma noktalarına göre |
| Sınav kutuları telefonda 1 + 2 + 1 dengesiz diziliyordu | Ekran görüntüsü incelemesi | Telefonda kısa satırlar |
| Alt alta düzende (hareket azaltma) geniş ekranda adımlar yarı boş satırlardı | Ekran görüntüsü incelemesi | Üç sütunlu akış |
| Telefonda "Panellerde başka neler var?" listesindeki beş başlık bağlantısı 19 px, altbilgideki "Veli" bağlantısı 24 px'ten dardı. Aralık istisnasıyla WCAG 2.5.8'i karşılıyorlardı ama dokunması zordu | Tam taramanın 24 px altı hedef listesi (`crawl`), ardından `targets` ölçümü | Başlık bağlantılarına dikey dolgu (satır kaymaz, alan 27 px); altbilgi bağlantılarına en az 24 px genişlik. Kalan iki küçük bağlantı cümle içinde ("Gizlilik ekranını incele", "Paketler"); satır içi istisnası |

### 17.5 Bilinen sınırlar ve açık konular

- Fotoğraflar temsilîdir (yapay zekâ ile üretildi, kişiler gerçek değildir); altbilgide yazar. Yayından önce gerçek fotoğraf mı kullanılacağı ürün sahibinin kararıdır.
- Kaydırmalı tanıtım ve görsel seçimi yalnızca Chromium öykünmesinde denendi. iPhone Safari'de adres çubuğunun açılıp kapanması (`svh`), gerçek dokunmatik kaydırma ve Firefox denenmedi.
- Giriş fotoğrafı iki tema için iki ayrı dosyadır; görünmeyeni indirilmesin diye ikisi de `loading="lazy"` taşır, görünen `fetchpriority="high"` ile öne alınır. Etkisi ölçüldü ve yetmedi: yavaş 4G'de `/` LCP p75 2.804 ms. Ana sayfa 2'de bildirimsel önyükleme eklendi (§18.3).
- Renk kimliği ve bileşenler değişmedi. Ürün geneli için daha iddialı bir tasarım yönü (renk, bileşenler, paneller) ayrıca önerilecek.

## 18. Ana sayfa 2 ve paketler sayfası (12 Aralık 2026)

Kapsam: herkese açık ana sayfa (`/`), paketler sayfası (`/fiyatlandirma`), üst menü ve altbilgi. Strateji, paket ve video planları, testler ve dosya listesi iç kayıtlardadır.

Görev: ürünü, koçluk hizmetini ve paketleri ilk kez gelen kişiye tek sayfada anlatmak; video alanı, üç paket ailesi ve telefonda karşılaştırma. Sabitler: tasarım sistemi (renk, Inter, Indigo, tokenlar), "Örnek veri" ve önizleme uyarıları, fiyat yok, prototipte olmayan özellik satılmaz, görüşme vaat edilmez. **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi.** AY'nin (§17) onaylı başlığı ve fotoğrafları korundu; AY planındaki "bölüm silinmez" kararı görevin açık talimatıyla değişti ("gereksiz olanları kaldır, daha iyi bir akış oluştur").

### 18.1 Kararlar

| # | Bölüm | Karar | Kimin hangi ihtiyacı |
|---|---|---|---|
| 1 | Sayfa akışı | Bölümler ziyaretçinin sorduğu sırayla: bu ne → nasıl çalışıyor → bana hangisi uygun → farkı ne → koçla bir hafta nasıl geçer → verime ne olur → ücret, iptal ve iade → başla. Dokuz bölüm sekize indi | İlk kez gelen kişi karar için gerekeni tek sayfada ve sırayla bulur. Aynı panelleri üç kez anlatan bölümler (tanıtım, roller, özellikler) birleşti |
| 2 | Giriş | Başlık ve fotoğraf korundu. Açıklama üç yolu adlandırır: tek başına, koçla, kurumla. İkinci düğme "Paketleri incele". İlk ekrandaki somut bilgi: "Şimdilik yalnızca YKS: TYT, AYT ve YDT." | Ziyaretçi ilk ekranda kendi yolunu görür. Başka sınava hazırlanan kişi boşuna ilerlemez |
| 3 | Nasıl çalışır (`#urun`) | Yedi bölümlük tanıtım; sıra ve adlar video senaryosuyla aynı. **Video yokken** her bölüm prototipin gerçek ekranlarıyla gösterilir ve sayfa videonun henüz çekilmediğini yazar: oynat düğmesi, süre ya da kapak yok. **Video eklenince** (`public/tanitim/video/video.json`, kod değişmez) aynı yerde kapak, "Tanıtımı oynat" düğmesi ve Türkçe altyazı; daireler videoda o bölümün başına atlar. Hiçbir şey kendiliğinden ilerlemez; kaydırmaya bağlı hareket yok | Ürün, varmış gibi gösterilen bir video yerine gerçek ekranlarla anlatılır. Ziyaretçi hızını kendi belirler; hareket azaltma isteyen için ayrı bir düzen gerekmez |
| 4 | Paketler (`#paketler`) | Üç aile: Öğrenci Platformu, Kişisel Koçluk, Kurumsal Çözüm. Ziyaretçi durumunu seçer ("Tek başıma çalışacağım" vb.); altında tek karar paneli: kimin için, ne kazanır, neler dahil, neler planlanıyor, kim öder, ödeme dönemi (öneri), fiyat durumu. Kart dizisi değil | Koç arayan öğrenci de yolunu bulur (eski sayfada "Koçlu: ayrı satılmaz" diye geçiyordu). "Kim öder" ve "ne kadar" soruları kararın yanında cevaplanır |
| 5 | Karşılaştırma (`#karsilastirma`) | Ana sayfada en çok sorulan satırlar, tamamı paketler sayfasında. 768 px ve üstünde tablo, başlık satırı kaydırırken üstte. Telefonda iki sütun; sütun başlıkları seçim kutusudur. Satır adı o özelliğin örnek verili ekranına gider | Telefonda üç sütunu sıkıştırmak yerine ziyaretçi karşılaştıracağı iki aileyi seçer. Her "var" iddiası ekranıyla doğrulanabilir |
| 6 | Koçluk süreci (`#kocluk`) | Haftanın dört anı × koç ve öğrenci: kim ne yapar (telefonda aşama aşama liste). Sonunda bu sürümde **olmayanlar**: görüşme planlama, ödeme (koç eşleştirme §19 ile listeden çıktı) | Koçla çalışmayı düşünen aile neyin olacağını ve neyin olmayacağını baştan bilir. Görüşme sayısı vaat edilmez |
| 7 | Güven (`#guven`) | AY'deki gibi: beş kural ve denenebilir paylaşım örneği | — |
| 8 | SSS (`#sss`) | İki grup: "Kullanım ve gizlilik" (7 soru) ve "Ödeme ve üyelik" (9 soru). Kararlaşmamış konu "henüz belirlenmedi" ya da "öneriliyor" diye yazılır; hukuki bir hak (cayma, iade süresi) varsayılmaz; karar kodu yok | Satın almadan önceki sorular (kim öder, iptal, iade, abonelik bitince veri) cevapsız kalmaz, ama belirsiz olan kesinmiş gibi de yazılmaz |
| 9 | Başla (`#basla`) | Üç rol düğmesi ve veli bağlantısı. İletişim durumu açıkça: bu önizlemede e-posta, telefon ya da form yok | "Kime yazarım" sorusu cevapsız kalmaz; uydurma adres ya da numara yazılmaz |
| 10 | Paketler sayfası | Ana sayfadaki paket bölümünün tamamı: seçici, karşılaştırmanın bütün satırları, ödeme dönemi önerileri (telefonda liste, geniş ekranda tablo), ödeme soruları. Ana sayfayla aynı veri | Karar vermek isteyen her satırı görür; iki sayfa birbirini tutar |
| 11 | Menü ve altbilgi | Menü: Nasıl çalışır, Paketler, Karşılaştırma, Güven, SSS. Altbilgi "Ürün": Nasıl çalışır, Paketler, Paketler ve karşılaştırma, Koçluk süreci, Güven, SSS. Kayıt, Prototip ve Yasal sütunları aynı | Her bağlantı var olan bir bölüme gider; kaldırılan bölümlere bağlantı kalmadı |

### 18.2 Önceki kararlardan ayrılan yerler

| Önceki karar | Uygulanan | Neden |
|---|---|---|
| §17.1 #2–3: kaydırdıkça ilerleyen tanıtım; hareket azaltmada alt alta düzen | Bölüm seçici; her düzende aynı davranış | Video gelince aynı daireler bölüm atlama düğmesi olur. Kaydırmaya bağlı sahne masaüstünde 4.257 px yer tutuyordu |
| §17.1 #4: dört rol kartı | Kaldırıldı; koç ve kurum panelleri tanıtımın 5. ve 7. bölümünde, rollerin satın alma karşılığı paketlerde | Rol kartı "ne alırım, kim öder" sorusunu cevaplamıyordu |
| §17.1 #5: haftanın zaman çizelgesi ve net grafiği | Koçluk süreci tablosu (aşama × kişi) | Döngü yalnızca öğrencinin gözündendi; koçun payı ve bu sürümde olmayanlar yazmıyordu. Net grafiği tanıtımın 4. bölümünde gerçek ekranla görünür |
| §17.1 #7–8: özellikler listesi ve sınavlar bölümü | Karşılaştırma satırları; sınav bilgisi girişte, karşılaştırmada ve SSS'de | Liste paketle ilişkisizdi; sınavlar tek satırlık bir bölümdü |
| §17.2: `--text-display` ve `--text-headline` yalnızca ana sayfada | Paketler sayfası da kullanır | Aynı ziyaretçi akışının devamıdır. Panellerde kullanılmaz; yeni token değildir |
| §17.5: giriş fotoğrafı yalnızca `fetchpriority="high"` ile öne alınır | Ayrıca `<head>`'de bildirimsel önyükleme (§18.3) | 19. koşuda LCP p75 2.804 ms'ydi (hedef 2.500) |
| Kök "Yükleniyor" iskeleti (`src/app/loading.tsx`, Faz 1.0). Önceki bir ölçüm React'in 12.800 baytlık eşiğini bulmuş, ama iskeletle gönderilen sayfaları olağan saymıştı | Silindi | §18.4, 1. satır |

### 18.3 Sözleşmeler (kod yazarken uyulacaklar)

- **Paket verisi tek kaynaktır** (`src/components/public/packages/data.ts`). Bir özellik ancak prototipte çalışan bir ekranı varsa "var" yazılır ve satırı o ekrana bağlanır; planlanan özellik "Planlanıyor" diye durur ve kapsama sayılmaz. Bir panelde özellik kaldırılır ya da adı değişirse bu dosya ve `faq-data.tsx` birlikte güncellenir.
- **Fiyat yazılmaz.** Fiyat alanında "Henüz belirlenmedi" yazar; ödeme dönemleri "Öneri" etiketlidir. İndirim, üstü çizili fiyat, "en popüler" rozeti, geri sayım yok. Açık karar kodları (BM-Q…) yalnızca iç strateji belgesinde durur; herkese açık sayfada `OpenDecision` rozeti çizilmez (Faz 1.3 sahip kararı).
- **Video dosyası yoksa video yok sayılır.** `video.json` yalnızca `/tanitim/video/` altındaki dosyaları, MP4 ya da WebM türünü, yedi bölümü (0'dan başlar, artar, süreyi aşmaz) kabul eder. Biri tutmazsa sayfa yarım bir oynatıcı göstermez, ekranlarla devam eder. Bölüm sayısı değişirse senaryo, `product-tour.tsx`'teki `CHAPTERS` ve `landing` testi birlikte değişir.
- **Giriş fotoğrafının önyüklemesi** (`hero-photo.ts`, `photo.tsx`):
  - `<head>`'de stil dosyasından önce dört `<link rel="preload" as="image">` vardır: iki kadraj × iki sistem teması. Her birinin `media` koşulu, `<picture>`'ın seçeceği dosyayla aynıdır, yani yalnızca biri eşleşir.
  - Kadrajın `media`'sı, `sizes`'ı ya da genişlik listesi değişirse `preloadMedia` da birlikte güncellenir. Liste tek yerde (`HERO_FRAMES`), `landing` testi HTML'deki dört bağlantıyı birebir denetler.
  - Kullanıcı sistemden farklı bir tema seçtiyse doğru dosyayı tema ön betiği ister (`HERO_PRELOAD_SCRIPT`). Bu yedektir; erken betiklerin sayısı (3) ve sırası değişmez.
- **`sizes` hesaplanır, tahmin edilmez.** Tanıtım çerçeveleri ve koçluk fotoğrafı için formüller kodun yanında yazılıdır (`object-cover` kutularda genişlik, kutunun oranına göre büyür). `landing` testi 14 ekran boyutunda ve 3× yoğunlukta gereğinden büyük ya da büyütülmüş dosyayı yakalar.
- **Sayfanın tamamını saran Suspense sınırı eklenmez:** kök ya da sayfa düzeyinde `loading.tsx` yok. Yükleme durumu gereken bileşen kendi küçük sınırını taşır (bugün yalnızca `useSearchParams` kullananlar). Neden: §18.4.
- **Yapışkan başlığın altında kalabilecek bağlantılar** (`scroll-mt`) yapışkan öğenin yüksekliği kadar pay alır (WCAG 2.4.11). Karşılaştırmada telefonda 4,5 rem, geniş ekranda 3 rem.
- **Kullanılmayan dosyalar** silinene kadar `shots.ts`, `scripts/ekran-goruntuleri.mjs` ve `ekranlar.json` iki fazla ekranı listelemeye devam eder. Silinirse üçü birlikte güncellenir.

### 18.4 Bu çalışmada bulunup düzeltilen hatalar

| Hata | Nasıl bulundu | Düzeltme |
|---|---|---|
| Kök `loading.tsx` bütün sayfayı bir Suspense sınırına alıyordu. React, sınırın içi 12,8 KB'ı geçince içeriği HTML'nin sonunda gizli bir `<div>`'e koyup sonradan betikle yerine taşıyor. Statik çıktıdaki 257 sayfanın 252'si böyleydi: ilk boyamada "Yükleniyor" iskeleti görünüyordu; JavaScript yoksa içerik hiç görünmüyordu; `/#sss` gibi adreslere atlama kararsızdı; en büyük öğe HTML'nin tamamı inmeden boyanamıyordu | Yavaş ağ ölçümünde FCP ile LCP arasındaki farkın nedeni araştırılırken HTML incelendi (`<template id="B:0">`, `$RC`) | Dosya silindi. Son statik derlemede 257 sayfanın hiçbirinde gizli parça yok (önce 252); `/`'de başlık, 243.742 baytlık HTML'nin 13.861. baytında. Ölçüm iç test kaydındadır |
| Giriş fotoğrafının önyüklemesi tema betiğiyle ekleniyordu. `<head>`'deki satır içi betik stil dosyası inene kadar çalışmadığı için fotoğraf yavaş 4G'de ≈ 1,5 s'de istenebiliyordu | İstek şelalesi ölçümü (yavaş 4G, 4× işlemci) | Bildirimsel önyükleme (§18.3). Fotoğraf isteği ≈ 0,6 s'de başlıyor; yerel ölçümde `/` LCP medyanı 2.796 → 1.912 ms (n = 5). Tam koşu sonucu iç test kaydındadır |
| Tanıtımdaki cihaz çerçevelerinin `sizes` değerleri gerçek genişliğe uymuyordu: bazı boyutlarda gereğinden büyük, bazılarında büyütülmüş dosya iniyordu | `landing` testi | Her kırılma noktası için sahne ve çerçeve genişliğinden hesaplanan `sizes` |
| Koçluk fotoğrafı büyütülüyordu: 3:2 fotoğraf 4:5 kutuyu kapladığı için gereken genişlik kutunun 1,875 katı | `landing` testi | `sizes` buna göre |
| Karşılaştırmada geri sekmeyle (Shift+Tab) odaklanan satır bağlantısı yapışkan başlığın altında kalıyordu (WCAG 2.4.11) | `landing` testinin yapışkan başlık denetimi | `scroll-mt` (§18.3) |
| 320 px'te yedi bölüm dairesi tek satıra sığmıyordu | Ekran görüntüsü incelemesi | 375 px'in altında daire 36 px; dokunma alanı yine en az 36 × 44 px |

### 18.5 Bilinen sınırlar ve açık konular

- **Sistemden farklı tema seçen kullanıcı iki giriş fotoğrafı indirir:** sistem temasınınki bildirimsel bağlantıdan, seçtiği temanınki betikten. Ek indirme telefonda (3×) ≈ 31–35 KB, masaüstünde ≈ 14–15 KB. Varsayılan tema "sistem" olduğu için çoğu ziyaretçi bundan etkilenmez.
- **Kök iskeletin bedeli:** önceden yüklenmemiş başka bir bölüme (örneğin ana sayfadan `/ogrenci`'ye) yavaş ağda geçerken artık iskelet görünmez; yeni sayfa gelene kadar eski sayfa ekranda kalır. Panel içindeki geçişler iskeleti zaten göstermiyordu. Bağlantılar görünür olunca önceden yüklenir.
- **Video çekilmedi.** Kapak, oynat düğmesi, altyazı ve bölüm atlama yalnızca sentetik test dosyalarıyla (`tests/fixtures/tanitim-video/`) sınandı; gerçek dosya boyutu ve kodlaması eklenince ölçülmeli.
- **Ticari kararlar açık:** fiyatlar, Kişisel Koçluk'u kimin sattığı ve koçluk ücretinin nasıl ödendiği, ödeme dönemleri, deneme süresi, iptal ve iade metni. Sayfa bunları "henüz belirlenmedi" ya da "öneri" diye yazar.
- **Kullanılmayan bileşen ve görseller** silinmedi; ürün sahibinin kararını bekliyor.
- Yalnızca Chromium'da ve yerel sunucuda denendi; Safari, Firefox, gerçek telefon ve ekran okuyucu denenmedi.

## 19. Otomatik koç ataması (12 Aralık 2026)

Ürün sahibi kararı: kendisi kaydolan öğrenci isterse ona bir koç atanır; koç, öğrenci alıp almadığını kendisi seçer. Ödeme bu çalışmanın dışındadır (prototipte ödeme yok). **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi;** mevcut `RadioCards`, `SwitchField`, `Banner`, `Badge` ve `Card` kullanıldı.

| Yer | Ne değişti | Kimin hangi ihtiyacı |
|---|---|---|
| Kurulum, son adım (`/baslangic`) | "Koç kodu" adımı "Koçla çalışma" oldu: "Bana koç atansın", "Koç kodum var", "Şimdilik tek başıma" (varsayılan). Atama sonrası "Koçun atandı" ekranı: koçun adı ve durumu, başta açık paylaşımlar, "Koçlarım’ı aç" ve "Bugün ekranına git" (iki düğme de 44 px: telefonda birincil eylem ölçüsü) | Koçu olmayan öğrenci kurulumda yolunu bulur; koç istemeyen hiçbir şey yapmadan geçer |
| Koçlarım (`/ogrenci/koclarim`) | Etkin koç yoksa "Bana koç atansın" düğmesi (44 px). Atanan koçun kartında "Koç isteğinle sistem atadı"; onay bekliyorsa "Veli onayı bekliyor" | Koçu sonradan isteyen öğrenci için ikinci kapı |
| Koç davetleri (`/koc/davetler`) | "Öğrenci arıyorum" anahtarı (örnek koçta açık). Kapatınca yeni atama gelmez; mevcut öğrenciler etkilenmez | Koç, yeni öğrenci alıp almadığını kendisi yönetir |
| Koç ana ekranı (`/koc`) | "Yeni öğrenci atandı" uyarısı: kim, neden atandı, veli onayı durumu; "Öğrenciyi aç" ve "Kapat". Başlık kurumdan gelen ve bireysel öğrencileri ayrı sayar: "25 öğrenci (24 Kavşak Eğitim, 1 bireysel)" | Koç yeni öğrencisini ilk ekranda görür; hangi öğrencinin kurum koltuğunda olduğunu bilir |
| Öğrenci ayrıntısı (`/koc/ogrenciler/…`) | "Sistem atadı" etiketi; onay bekleyen ilişkinin uyarısı, ilişkinin davetle mi atamayla mı kurulduğuna göre yazılır | Koç ilişkinin nasıl kurulduğunu bilir |
| SSS, paketler, ana sayfa | "Platform koç bulmaz" cümleleri kalktı, yerine atama anlatıldı. Kişisel Koçluk'un "Bu sürümde yok" listesinden "Koç eşleştirme" çıktı; koç kapsamına "Öğrenci arıyorum" eklendi | Sayfa ürünün bugünkü davranışını anlatır |

- **Seçim kuralı (prototip):** "Öğrenci arıyorum" açık koçlar arasından etkin öğrencisi en az olan; eşitlikte ada göre. Kural `src/data/matching.ts`'tedir ve açık karardır (§8 "Eşleştirme"). Koçların öğrenci sayıları arayüzde gösterilmez.
- **18 yaşından küçük öğrenci:** atama ilişkiyi "veli onayı bekliyor" durumunda kurar ve veliye onay isteği düşer. Onaylanana kadar koç plan, ilerleme ve deneme verisini görmez; davetle kurulan ilişkiyle aynı kural.
- **Başta açık paylaşımlar:** temel profil, plan ve görevler, görev ilerlemesi, deneme sonuçları, mesajlaşma. Gün sonu notları, önceki denemeler ve koçun öğrenci adına deneme girmesi kapalı. Öğrenci bunları Koçlarım ve Gizlilik sayfalarından değiştirir.
- **Ödeme ve kurum:** atanan ilişki bireysel (`student_pays`) kaydedilir; kurumun koltuğunu kullanmaz, kurumun öğrenci listesine ve denetim kaydına girmez. Ücretin kime ve nasıl ödeneceği açık.
- **Örnek veri (sentetik):** koç panelinde bir öğrenci (Sude Ersoy) bugün atanmış ve veli onayı bekliyor; koç listesi 24'ten 25'e çıktı, ölçek örneği yine 100. Öğrenci akışı sentetik bağımsız koç Volkan Tezcan'ı atar. Koça ya da veliye bildirim gitmez; atama tarayıcı belleğinde yapılır, sayfa yenilenince sıfırlanır.
- **Ana sayfa görüntüsü:** koç paneli ekranı önizleme derlemesiyle yeniden çekilir (`npm run onizleme`); açıklaması 25 öğrenciyi ve atama uyarısını yazar (`shots.ts`).

### 19.1 Koç değiştirme (12 Aralık 2026)

Ürün sahibi kararı: koçunu beğenmeyen öğrenci, nedenini belirterek koçunu değiştirebilir. **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi;** mevcut `Dialog`, `RadioCards`, `Textarea`, `Field` ve `Banner` kullanıldı.

| Yer | Ne değişti | Kimin hangi ihtiyacı |
|---|---|---|
| Koçlarım, etkin koç kartı | "Koçumu değiştir" eylemi, "İlişkiyi bitir"in yanında. Kurum isteği bekliyorsa kartta "Koç değişikliği istedin" uyarısı ve "İsteği geri çek" | Koçundan memnun olmayan öğrenci ilişkiyi bitirip baştan aramadan yeni koça geçer |
| "Koçunu değiştir" penceresi | Neden zorunlu, tek seçim: "Planlar bana uymuyor", "İletişimimiz iyi gitmiyor", "Mesajlarıma geç dönüyor", "Zorlandığım derslerde destek alamıyorum", "Başka bir neden". "Başka bir neden"de kısa açıklama zorunlu, diğerlerinde not isteğe bağlı (en çok 300 karakter). "Ne olacak?" listesi ilişki türüne göre yazılır | Öğrenci basmadan önce sonucu bilir; neden, eşleştirmeyi iyileştirmek için kaydedilir |
| Koçlarım, geçmiş ilişkiler | Koç değiştirerek biten ilişkide "Koçunu değiştirdin. Nedenin: …" | Öğrenci kendi kaydını görür |
| Veli onayları | 18 yaşından küçük öğrencide yeni koçluk için onay isteği: "… koçunu değiştirdi; … atandı". Biten ilişkinin bekleyen onayı listeden kalkar (aynı kural artık "İlişkiyi bitir" için de geçerli) | Veli yeni koçu onaylar; anlamını yitirmiş bir isteği onaylamaya çalışmaz |
| SSS ve ana sayfa | "Koçumu değiştirirsem ne olur?" sorusu "Koçumu beğenmezsem değiştirebilir miyim?" oldu; koçluk bölümüne bir cümle eklendi | Ziyaretçi değiştirme hakkını baştan bilir |

- **Bağımsız ya da sistemin atadığı koç:** eski ilişki hemen biter (erişim kapanır, sohbet salt okunur olur, veriler öğrencide kalır); "Öğrenci arıyorum" açık koçlardan yenisi aynı kuralla atanır. Öğrencinin daha önce çalıştığı koçlar seçilmez; aynı kural Koçlarım'daki "Bana koç atansın" için de geçerli. Uygun koç kalmazsa pencere bunu söyler ve atama yapmaz.
- **Kurum aracılığıyla çalışan öğrenci:** koçu kurum atadığı ve ücreti kurum ödediği için değişiklik kuruma istek olarak gider; yeni koçu kurum seçer, o zamana kadar ilişki sürer. Kurumdan ayrılıp bağımsız koçla çalışmak isteyen öğrenci önce ilişkiyi bitirir. Prototipte istek kuruma ulaşmaz; kurum panelinde istek listesi yok (kurumun mevcut "koçu değiştir" penceresi ayrıca çalışır).
- **Nedeni kim görür (prototip önerisi):** koç görmez. Kurum ilişkisinde kurum yöneticileri görür; bağımsız koçta yalnızca platform kaydında kalır. Veliye neden gösterilmez, yalnızca koçun değiştiği yazılır.
- **Açık kararlar:** koça adsız ve toplu bir geri bildirim verilip verilmeyeceği (öğrencinin nedeni koça adıyla hiç gösterilmez); değiştirme sıklığına sınır (prototipte yok); nedenlerin eşleştirme kuralında kullanılıp kullanılmayacağı; kurum panelinde istek listesi ve kurumun yanıt süresi; ücretli bir dönemin ortasında değişiklikte ücretin ne olacağı.
- **Örnek veri (sentetik):** başlangıçta hiçbir değişiklik kaydı yok. Kurulumda koç isteyen öğrenciye Volkan Tezcan atanır; onun kartında "Koçumu değiştir" denince Selin Demir atanır ve veli onayı bekler. Selin Demir'in bekleyen daveti o zaman gizlenir. Kayıtlar tarayıcı belleğindedir; bildirim gitmez.

## 20. Dosyadan program, Tablo görünümü ve Excel'e aktarma (13 Aralık 2026)

Ürün sahibi kararı: koç ders programını Excel'de hazırlayabilmeli, Excel/CSV/PDF dosyasını yükleyince program öğrencinin planına geçmeli. **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi;** mevcut `Dialog`, `RadioCards`, `Banner`, `Badge`, `Segmented`, `Select`, `Input`, `IconButton` ve `SubjectChip` kullanıldı.

| Yer | Ne değişti | Kimin hangi ihtiyacı |
|---|---|---|
| Öğrenci ayrıntısı → Plan, araç çubuğu | İki satır: üstte hafta ve "Günler / Tablo" seçimi ile birincil "Görev ekle"; altta "Şablondan uygula", "Önceki haftayı kopyala", "Dosyadan yükle", "Excel’e aktar". Eskiden tek satırdı; iki düğme eklenince 1440 px'te "Görev ekle" tek başına alta düşüyordu | Koç haftayı dolduran bütün yolları tek yerde görür; birincil eylem yerinde kalır |
| "Dosyadan program yükle" penceresi | Dosya seç ya da bırak; dosya nasıl olmalı (dört madde); "Dosya bu cihazda okunur; hiçbir yere gönderilmez."; "Boş şablonu indir". Okunduktan sonra özet: kaç görev okundu, kaçında seçim gerekiyor, kaç satır atlandı (nedenleriyle, açılır liste), varsayılan sürelerin notu, gün gün satırlar. Hafta doluysa "Dosyadakilerle değiştir" (varsayılan) / "Yanına ekle". Eylemler: "Başka dosya seç", "Taslak olarak ekle", "N görevi ata" | Excel'de çalışan koç programı yeniden yazmaz; atamadan önce neyin geleceğini ve neyin silineceğini bilir |
| Okunamayan dosyalar | Her durum ne olduğunu ve ne yapılacağını söyler: eski .xls ("Farklı Kaydet → .xlsx"), taranmış PDF ("metin yok; Excel'e yaz ya da Tablo'da gir"), parolalı PDF, 5 MB üstü, boş şablon, başlık bulunamadı | Hata bir çıkış yolu gösterir |
| Belirsiz satırlar | Anlaşılamayan ders, gün ya da sayı tahminle doldurulmaz: satır taslak kalır, "Seçim gerekiyor" rozeti ve uyarı simgesiyle nedeni yazılır ("Ders anlaşılmadı: “Felsefe”"). Düzeltilmeden "Öğrenciye ata" bu satırları atamaz; afiş sayısını söyler | Yanlış ödev öğrenciye gitmez |
| Tablo görünümü | Masaüstünde sütunlar (Gün, Ders, Tür, Konu, Soru, Süre, Durum); telefonda iki satırlık özet. Taslak satır yerinde düzenlenir (telefonda iki sütunlu form), "Satır ekle" son satırın gün ve dersini önerir; kaydedince odak "Satır ekle"ye döner. Atanmış görevler burada düzenlenmez (mevcut kural: içeriği yalnızca taslakta değişir) | Excel'e alışık koç, programı satır satır girer |
| Görev penceresi (taslak) | Dosyadan gelen taslakta "Dosyadan okunamayanlar" uyarısı; kaydedince uyarı kalkar | Koç neyi düzelteceğini bilir |
| Excel'e aktar | Seçili haftanın koç görevleri `haftalik-program-<öğrenci>-<hafta>.xlsx` olur; öğrencinin kendi görevleri aktarılmaz. Boş haftada "Bu haftada aktarılacak koç görevi yok" uyarısı | Koç programı arşivler, düzenler, geri yükler |

- **Aynı eylem aynı ad:** yükleme penceresindeki "N görevi ata", mevcut atama penceresinin başlığıyla aynıdır; ikisi de "Plan atandı" bildirimi verir.
- **Telefon:** "Dosya seç" ve "N görevi ata" 44 px (`h-control-lg`); pencere düğmeleri tam genişlik ve alt alta. Yatay taşma yok (390 px). Mevcut "Görev ekle" düğmesinin boyutu değiştirilmedi (inceleme bulgusu: telefonda birincil eylem küçük boyda, 44 px değil; onayla düzeltilebilir).
- **Odak:** dosya okunurken ve okunduktan sonra odak pencerenin içinde kalır; hata `role="alert"`, özet `role="status"` ile duyurulur. Tablo satırında Enter yalnızca metin kutusunda kaydeder; seçim kutusunda listeyi açar.
- **Karar (ürün sahibi, 15 Aralık 2026):** dosya seçmek atama yapmaz. Okunan program önizlenir, koç kontrol edip düzeltir, tek onay düğmesiyle ("N görevi ata") atar. Onaysız otomatik atama eklenmez.
- **Açık kararlar:** birden çok öğrenciye aynı dosya; fotoğraf yükleme; gerçek sürümde dosyanın sunucuda saklanıp saklanmayacağı (KVKK).
- **Örnek veri (sentetik):** test dosyaları `tests/fixtures/odev/` altındadır ve betikle üretilir; gerçek öğrenci, yayın ya da kurum bilgisi içermez. Şablonun yardım sayfası da bunu yazar. Atamalar tarayıcı belleğindedir, sayfa yenilenince sıfırlanır; öğrenciye bildirim gitmez.


## 21. Ödev yükleme penceresi: önizleme düzeni (16 Aralık 2026)

Ürün sahibi kararı (16 Aralık 2026): önerilen düzen uygulanır. "Dosyadakilerle değiştir" varsayılan kalır; kaldırılacak eski görev sayısı onay düğmesinin üstünde açıkça yazar; satır süzgecinin varsayılanı "Tümü"dür. **Okuma ve atama mantığı değişmedi.** Dosya seçmek yine hiçbir görevi atamaz; koç önizlemeyi görür, düzeltir, tek onay düğmesiyle atar (§20). **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi;** mevcut `Dialog`, `Banner`, `Badge`, `Button`, `Segmented`, `RadioCards` (var olan `columns` özelliği) ve `Select` kullanıldı. Değişen dosyalar: `src/components/coach/program-file.tsx`, `tests/odev.cjs`.

**Bu kişi bu ekrana ne için geliyor?** Koç, dosyadaki programın doğru okunduğunu görmek, sorunlu satırları düzeltmek ve programı tek onayla öğrenciye atamak için gelir. Eski düzende telefonda (390 px) ilk görev satırı ilk ekranda görünmüyordu: `eksik-veri.xlsx` ile satır 711 px'te başlıyordu, kaydırılabilir alan 568 px'te bitiyordu. Onay düğmesinin sonucu (kaç görev gider, kaç görev kaldırılır) seçenek kartlarının içinde kalıyordu.

| Yer | Önce | Sonra | Neden |
|---|---|---|---|
| Pencere açıklaması (dosya okununca) | Dosya biçimlerini anlatan uzun metin | "Elif Aksoy için. Gün adı yazılı görevler 14 Ara haftasına yerleşir." Tarih satır sonunda bölünmez. Dosya seçme ekranında uzun metin aynen durur | Okunduktan sonra biçim listesi gereksiz; hafta bilgisi gerekli |
| Dosya satırı | Dosya adı ve sayım solda, "Başka dosya seç" sağda. Telefonda sayım iki satıra kırılıyordu | "Başka dosya seç" dosya adının yanında; sayım satırı tam genişlikte | Telefonda bir satır kazanılır |
| Uyarılar | Seçim gereken satırlar ve dosya uyarıları ayrı afişlerde | Tek "Kontrol etmen gerekenler" afişi; ilk madde "Seçim gereken satırları “Düzelt” ile tamamla. Düzeltilmeyenler taslak olarak eklenir; öğrenciye gitmez.", ardından dosyanın uyarıları | Aynı türden bilgi tek yerde |
| Dosyadakilerle değiştir / Yanına ekle | Alt alta iki kart; kaldırılacak sayı kartın açıklamasında | Telefonda da yan yana. "Dosyadakilerle değiştir": "Bekleyen koç görevleri ve taslaklar kaldırılır; öğrencinin işaretledikleri kalır." "Yanına ekle": "Hiçbir görev kaldırılmaz." Sayı alt bölüme taşındı | İlk görev satırı ilk ekrana girer; sayı düğmenin yanında okunur |
| Satır süzgeci | Yok | "Tümü (N)" ve "Seçim gereken (M)" (`Segmented`, adı "Gösterilen satırlar"). Varsayılan "Tümü". Yalnızca seçim gereken satır varken görünür | Uzun dosyada sorunlu satırlara hızlı ulaşılır; varsayılan bütün programı gösterir |
| Seçim gereken satır | Uyarı simgesi ve kalem | Satır adının yanında "Seçim gerekiyor" rozeti (`Badge`, uyarı tonu) ve metinli "Düzelt" düğmesi. Sorunsuz satırlarda kalem ("… düzenle") kalır | Ne yapılacağı düğmede yazar |
| Alt bölüm | Yalnızca düğmeler | Düğmelerin üstünde sonuç cümlesi: "“4 görevi ata” öğrenciye 4 görev gönderir. 4 satır seçim beklediği için taslak olarak kalır." Değiştir seçiliyse kalın "Bu haftalardaki 9 eski koç görevi kaldırılır."; Yanına ekle seçiliyse "Hiçbir görev kaldırılmaz." İki düğme de `aria-describedby` ile bu cümleye bağlı | Onaydan önce sonuç açık; kaldırılacak sayı onay düğmesinin hemen üstünde |
| Atanacak görev yoksa | — | Düğme "Görev ata" olur ve kapalıdır; cümle "Atanmaya hazır görev yok." der | Sıfır sayılı düğme metni olmaz |
| Sütun eşleşmesi | Belirsiz sütun varken satırların altında | Belirsizlik varken satırların üstünde ve açık. Koç seçim yapınca yerinde kalır; odak seçim kutusunda kalır | Seçimden sonra düzen kaymaz, odak kaybolmaz |
| Telefon düğmeleri | Alt alta | "Taslak olarak ekle" ve "N görevi ata" yan yana, ikisi de 44 px (`h-control-lg`) | Alt bölüm kısalır; birincil eylem 44 px kalır |

**Ölçüm (statik çıktı, ilk açılış, kaydırma yok; "sığar" = satırın ilk 40 px'i kaydırılabilir alanın içinde):**

| Genişlik | Dosya | İlk satırın üstü | Kaydırılabilir alanın altı | Sığar mı |
|---|---|---|---|---|
| 390 | `eksik-veri.xlsx` (12 satır, uyarılı) | 711 → **499** | 568 | Hayır → **Evet** |
| 390 | `program-gunler.xlsx` | 373 → **277** | 588 | Evet → Evet |
| 390 | `program-satir.csv`, dolu hafta (değiştir seçenekleri görünür) | **517** | 566 | **Evet** |
| 1440 | Aynı üç dosya | 387 / 254 / 414 | 674 / 694 / 672 | Evet |

Pencere başlığı 390 px'te 148 → 103 px, alt bölüm 166 → 130–152 px. Açık ve koyu temada düzen aynı; yatay taşma yok. `tests/odev.cjs` bu ölçümü üç durumda denetler (K2a, F2b, J2a).

- **Erişilebilirlik:** süzgeç bir radyo grubudur ("Gösterilen satırlar"); rozet metinlidir, renk tek başına anlam taşımaz; "Düzelt" düğmesinin erişilebilir adı satırın adını içerir ("Bilgi felsefesi: düzelt"); sonuç cümlesi onay düğmelerinin açıklamasıdır. axe (WCAG 2.2 AA) açık ve koyu temada ihlal bulmadı (`tests/odev.cjs` X bölümü).
- **Hareket:** yeni animasyon yok.
- **Performans:** satır listesi ayrı bir bileşende 40'ar satır olarak çizilir. Sütun seçimi değişince yalnızca satır listesi yenilenir; üstteki seçim kutuları yerinde kalır. Belirsiz sütunu "Kullanma" yapınca ana iş parçacığındaki en uzun görev 390 px'te 517 ms idi; son derlemede `odev` testinde 442 ms, ayrı ölçümde 180–238 ms (4× CPU yavaşlatma, sınır 500 ms). Kabul aşamasında 109 tekrarlı ölçüm: en uzun görev çoğunlukla seçimin uygulanmasında değil, açılır listenin açılışında oluşur (belgenin tamamında bir stil hesabı). Testin kendi koşulunda (390 px, ısınmış) son derlemede 25 koşunun 4'ü 500 ms'yi geçti; sınır her zaman tutmuyor. Bölünmez boşluk neden değil. Kod değişmedi; açılır liste bileşenini ya da önizlemenin çizimini değiştirmek onay ister.
- **Sayı ile birimi aynı satırda (16 Aralık, kabul aşaması):** telefonda sayım satırında ve sonuç cümlesinde sayı satır sonunda, birimi sonraki satırda kalıyordu ("…, 3 / satır atlandı", "8 / satır seçim beklediği…"). Ölçüm (eski derleme): 320, 375, 390, 430 ve 1440 px; 13 dosya × 2 hafta. Sayım satırında 375, 390 ve 430 px'te, sonuç cümlesinde 1440 px'te bile görüldü. Sayı okunurken birimiyle birlikte okunmadığı için düzeltildi: `program-file.tsx`'te sayı ile birimi arasına bölünmez boşluk (sayım satırı, sonuç cümlesi, "eski koç görevi kaldırılır" satırı, "satır atlandı" başlığı, süre birimi satırı ve bildirim metni). Metin, düzen, renk ve bileşen değişmedi. `tests/odev-kabul.cjs` bunu her profilde denetler.

## 22. Yetki, gizlilik ve kurum düzeltmeleri (24 Aralık 2026)

Önceki denetimde çıkan öncelikli hataların düzeltmesi. **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi;** mevcut `Dialog`, `Field`, `Select`, `RadioCards`, `Banner`, `Textarea` ve `EmptyState` kullanıldı. **Yayın yapılmadı.**

Prototipte sunucu yoktur: bu kurallar ekranların doğru davranmasını sağlar, gerçek koruma değildir. Gerçek üründe aynı kurallar sunucuda uygulanır.

### 22.1 Kim, neyi görür?

Kuralların hepsi tek tablodadır: `src/state/access.ts`. Ekranlar ve durum deposu "görebilir mi?" sorusunu yalnızca oradan sorar; paylaşım ayarını kendisi okuyan kod ESLint'te hata verir. Tabloda yazmayan her şey yasaktır.

| Kişi | Koşul | Görebildiği ve yapabildiği |
|---|---|---|
| Öğrenci | — | Kendi verisinin hepsi. Biten koçluğun yazışmasını okur, yeni mesaj yazamaz |
| Koç | Koçluk sürüyor | Yalnızca öğrencinin açık tuttuğu bilgiler |
| Koç | Veli onayı ya da koltuk bekleniyor | Yalnızca öğrencinin adı ve neden beklediği. Profil, plan, ilerleme, deneme ve mesajlar kapalı |
| Koç | Koçluk bitti | Hepsi hemen kapanır; eski mesajlar da. Öğrencinin sayfası açılmaz |
| Veli, kurum yöneticisi | — | Öğrencinin tek tek kayıtlarına bu yoldan ulaşamaz; kendi ekranları özet gösterir |

### 22.2 Ekranlarda ne değişti

| Yer | Ne değişti | Neden |
|---|---|---|
| Koç → Mesajlar | Okuma izni olmayan sohbet listede kalır ama önizleme, saat ve okunmamış sayısı yazmaz. Açılınca nedeni görünür: "Koçluk henüz başlamadı", mesajlaşma kapalı ya da veli onayı bekliyor | Koç, izni olmayan mesajın başını listede okuyabiliyordu |
| Koç → Öğrenciler, veli onayı bekleyen öğrenci | Kartta, önizlemede, tabloda, aramada, sıralamada, duyuruda ve öğrenci sayfasında yalnızca adı ve neden beklediği yazar. Öğrencinin seçtiği paylaşımlar listelenir, yanında ne zaman geçerli olacağı yazar | Sınıf, alan, hedef ve “18 yaş altı” bilgisi onaydan önce okunabiliyordu |
| Koç → Mesajlar, sohbet | Koçun yanıtı her zaman en sonda durur ve sohbet okunmuş kalır | Bazı örnek sohbetlerde son mesajın saati prototipin sabit saatinden ileridir. Koç bunlara yanıt yazınca sayfa boşta bile çalışıyor, başka ekrana geçilemiyordu |
| Koç → öğrenci özeti, planı, listesi, dosyadan yükleme ve Excel | "Görev ilerlemesi" kapalıysa durum, sonuç, süre, görev notu ve son etkinlik hiçbir yerde görünmez; listedeki “Dikkat” sütunu da “Kapalı” yazar. Plan sekmesinde tek cümle: "İlerleme paylaşımı kapalı: görevlerin durumunu göremezsin, öğrencinin kayıt girdiği görevler kilitlidir." | Kapatılan bilgi başka ekranlardan okunabiliyordu |
| Öğrenci → Gizlilik ve veri, kapatma penceresi | Görev ilerlemesi kapatılırken şu da yazar: "İşaretlediğin ya da not yazdığın görevler onda yalnızca “kilitli” görünür; ne girdiğini göremez." | Öğrenci koçta neyin kalacağını önceden bilir |
| Öğrenci → Gizlilik ve veri, “Koçun deneme girmesi” | Kendi metinleri var: “artık senin adına deneme giremez”. Bekleyen istek geri çekilince “İstek geri çekildi” yazar | Bu ayar bilgi paylaşımı değil, izindir; “bu bilgiyi artık göremez” demek yanlıştı |
| Öğrenci → Koçlarım, Gizlilik ve veri, onay bekleyen koçluk | “Koçluk başlayınca görebilecekleri” ve “… tarihinde istendi” yazar. Koçluk, velinin onayladığı gün başlar | “Koçun görebildikleri” ve “… tarihinden beri” yazıyordu; koçluk daha başlamamıştı |
| Davet sayfası ve ana sayfa | Veli onayına kadar koçun yalnızca öğrencinin adını (davette: ve onay beklediğini) gördüğü yazar | “Hiçbir şey göremez” yazıyordu; koç adı görüyordu |
| Öğrenci → Denemeler | “Geri al” denemeyi listede eski yerine koyar | Geri alınan deneme aynı gündekilerin sırasını değiştiriyordu |
| Veli → Onaylar | Koçluk isteği reddedilirken sonucu yazar: “Reddederseniz bu koçluk başlamaz”. O koçluğa bağlı öteki istekler de kalkar. Öğrencinin geri çektiği istek geçmişte “Öğrenci geri çekti” diye durur | Pencere “koçluk ilişkisi değişmez” diyordu; geri çekilen istek “Reddettiniz” görünüyordu |
| Koç → öğrenci → deneme ayrıntısı | “Kaynak: Öğrenci girdi” ya da “Koç girdi” | Koça da “Sen girdin” yazıyordu |
| Koç asistanı (tasarım önizlemesi) | Örnek metin belirli bir öğrenciyi anlatmaz; sayıların örnek olduğu yazar | Örnek öğrencinin adı ve sayıları, paylaşım kapalıyken de görünüyordu |
| Sohbetler, koç notları, davetler, kurumdaki “Son etkinlik” | Gerçek zamana göre sıralanır | Saatler yazı olarak karşılaştırılıyordu; farklı biçimde yazılmış iki saatin sırası karışabiliyordu |
| Öğrenci → Bugün | Koç notu kartında her zaman en yeni paylaşılan not durur | Sıra, notun tarihine değil listeye eklendiği yere bağlıydı |
| Koç → öğrenci → Denemeler | "Önceki denemeler" kapalıysa koçluk başlamadan önceki denemeler görünmez, koç o günlere deneme giremez | Ayar vardı, etkisi yoktu |
| Koç → öğrenci → Notlar | Her notta "Düzelt": metin ve kimin göreceği değişir | Yanlış yazılan ya da yanlışlıkla paylaşılan not düzeltilebilir |
| Kurum → Üyeler ve roller | Öğrencisi olan koçun rolünü değiştirirken ya da koçu çıkarırken yeni koç aynı pencerede seçilir: "Devret ve rolü kaydet", "Devret ve çıkar". Koçun yanıt bekleyen öğrenci davetleri de yeni koça geçer ve eski koçun listesinden kalkar | Öğrenciler koçsuz kalıyordu |
| Kurum → Denetim kaydı | Yalnızca bu kurumun olayları; öğrencinin bağımsız koçuyla yaptığı değişiklikler görünmez. Paylaşım adları okunur ("Görev ilerlemesi") | Bir öğrencinin kurum dışındaki koçluğu kurumun kaydına yazılıyordu |
| Kurum → Genel bakış, telefon | “Son olaylar” kartındaki uzun metin sayfayı yana taşırmaz | Paylaşım adları okunur yazılınca metin uzadı ve kart ekrandan taştı; tam taramada yakalandı |
| Kurum → Genel bakış, Öğrenciler | Kaç koç için öğrenci sınırı belirlendiği, iki aşamalı doğrulaması eksik üyenin kendi rolü ve listede hangi bilgilerin göründüğü doğru yazar | Sınır girilmişken “belirlenmedi”, yöneticiye “koç rolüne giriş yapamaz” yazıyordu; sınıf ve alan listede olduğu hâlde açıklamada yoktu |
| Kurum → Raporlar | Küçük grubun yanında, onu çıkarma işlemiyle ele verecek grup da gizlenir. İkisi aynı metni taşır: "Gizlendi: bu grup ya da bağlantılı bir grup çok küçük" | Gizli grubun sayısı toplamdan bulunabiliyordu |
| Kayıt | "Kullanım koşulları" bağlantılı ve okunabilir (örnek metin, `/kullanim-kosullari`). Aydınlatma metni ile koşulların sürümü ve onay zamanı kayda geçer; hesap sayfasında görünür. Koşulların kutusu öğrenci, koç, kurum ve veli kaydında vardır | Kutu, okunamayan bir metne onay istiyordu |
| Kayıt, 14 yaşından küçük | "Şimdilik hesap açamazsın" ekranı: seçilen tarih saklanmaz, geri dönüp düzeltilebilir | Eski ekran çocuğu veli kaydına gönderiyordu; veli kaydı da çocuğun davetini istediği için yol tıkanıyordu |
| Hesap sayfaları | İki aşamalı doğrulama koç hesabında da "Açık (zorunlu)" yazar; adı her yerde "iki aşamalı" | Koçun hesap sayfası "kurumunuz zorunlu tutabilir" diyordu, giriş ekranı ise koçtan her zaman istiyordu |
| Hata ekranı | Neyin durduğunu, neyin silinmiş olabileceğini ve sayfayı yenilememek gerektiğini söyler | Eski metin "sayfayı yenile" diyordu; prototipte yenilemek bütün değişiklikleri siler |
| Kurum → CSV indirme | Hücreler Excel'de formül olarak çalışmaz; içinde noktalı virgül ya da satır sonu olan metin sütunları bozmaz | Başkasının yazdığı bir ad, dosyayı açan kişinin Excel'inde formül olarak çalışabilirdi |

### 22.3 Ürün sahibinin onayını bekleyen seçimler

- **Kapalı ilerlemede görev kilidi:** öğrencinin kayıt girdiği görev koçta "kilitli" görünür. Böylece koç o görevde bir kayıt olduğunu anlar, ama ne olduğunu göremez. Diğer yol, koçun düzenlemesine izin verip öğrencinin kaydını riske atmaktı.
- **Eski koç ve mesajlar:** koçluk bitince koç eski mesajları okuyamaz. Kesin kural açık karardır; daha kapalı olan seçildi.
- **Koçu askıya alma:** acil bir önlem olduğu için devir beklemez; öğrenciler “Devir bekleyenler” listesine düşer ve orada koçsuz durur. Rol değiştirme ve çıkarma ise devir olmadan yapılamaz.
- **Veli onayı bekleyen öğrenci:** koç adını ve “Veli onayı bekleniyor” yazısını görür; bu yazı öğrencinin 18 yaşından küçük olduğunu dolaylı olarak söyler.
- **Kurum raporunda gizleme yöntemi:** en az 5 öğrenci ve "görünen sayılardan küçük grup hesaplanamaz" kuralı. Yöntem yalnızca aynı anda görünen sayıları kapsar; raporun iki ayrı günkü hâlini karşılaştırmaya karşı koruma sağlamaz. Kurum aşamasından önce kesinleşmeli.
- **Not etiketi:** özel notun adı "Özel", açıklaması "Öğrenci görmez." Kurum yöneticisinin özel notları görüp görmeyeceği hâlâ açık karar (Q-09).

### 22.4 Derleme ve başlıklar

- **Ekip sayfaları:** `YAYIN=1` ile derlenince `/tasarim` sayfaları, onlara giden bağlantılar, altbilgideki "Prototip" sütunu ve "Açık karar" rozetleri yapıya girmez. Bu sayfalar `page.ekip.tsx` adını taşır. `npm run yayin:denetim` bunu ayrı bir kopyada derleyip denetler. Diğer derlemelerde her şey eskisi gibi görünür.
- **Statik önizlemenin başlıkları:** kamera, mikrofon ve konum kapalı (`Permissions-Policy`). İçerik güvenliği politikası (CSP) yalnızca raporlama kipinde ve satır içi betiğe izin verir; sayfaların erken betikleri satır içidir. Sıkı hâli sunucuyla birlikte gelir.

### 22.5 Bilinen sınırlar

- Kayıttaki "Ürün haberleri e-postayla gelsin" kutusu ayarlardan kapatılabileceğini yazar; hesap sayfasında böyle bir ayar henüz yok.
- Öğrenci formunda hedefler için “koçun da görür” yazar; koç ekranları örnek öğrencinin hedefini kendi verisinden okuduğu için değişiklik oraya yansımaz.
- Koç devri, öğrencinin kendi ekranındaki koç adını değiştirmez; kurum ve öğrenci örnek verisi ayrıdır.
- Şunlar denetim kaydına henüz yazılmaz: askıya alma, koltuk değişikliği, davetin yenilenmesi ve iptali, şablonlar, CSV indirme ve koç değişikliği isteği.
- Kullanım koşulları ve aydınlatma metni örnektir; gerçek kayıt, avukatın onayladığı metinler gelmeden açılmaz.
- Yalnızca Chromium'da denendi; gerçek iPhone Safari'de denenmedi.

## 23. Öğrencinin haftası, tamamlanma yüzdesi ve branş denemesi (24 Aralık 2026)

Ürün sahibinin dört kararı ve koçun atama hatasının düzeltmesi. **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi;** mevcut `Segmented`, `Banner`, `Checkbox`, `Card`, `ProgressBar` ve `EmptyState` kullanıldı. **Yayın yapılmadı.**

Prototipte sunucu yoktur: bu kurallar ekranların doğru davranmasını sağlar, gerçek koruma değildir. Gerçek üründe aynı kurallar sunucuda uygulanır ve "bugün" sunucudan, Türkiye saatiyle gelir.

### 23.1 Kurallar

| Konu | Kural | Nerede |
|---|---|---|
| Öğrencinin haftası | Öğrenci kendi görevini yalnızca içinde bulunduğu haftada (pazartesi–pazar) ekler, düzenler ve siler. Koçu olmayan öğrencide de aynıdır. Durum, sonuç, süre ve not her haftada girilir ve geri alınır; koçluğu biten koçun görevleri bunun dışındadır (§24) | `src/state/task-guard.ts` |
| Tamamlanma yüzdesi | (tamamlanan + kısmen × 0,5) ÷ günü gelen görev. Günü gelen: geçmiş günlerin bütün görevleri ve bugün işaretlenenler. Bugün bekleyen görev henüz sayılmaz; atlanan görev 0 puanla sayılır | `weekProgress`, `src/state/selectors.ts` |
| Günü gelen görev yoksa | %0 yerine "—" yazılır ve koçun ortalamasına katılmaz. "Kapalı" yalnızca paylaşım kapalıyken yazar | aynı işlev |
| Koçun ataması | "Öğrenciye ata" yalnızca ekrandaki haftanın taslaklarını atar. Seçim bekleyen ve günü geçmiş taslak atanmaz | `weekDrafts`, `src/state/task-guard.ts` |
| Branş denemesi | Tek dersin denemesidir. Genel netlere, ortalamaya, grafiklere, hedefe ve "Net düşüşü" işaretine girmez; kendi dersinde ayrı özetlenir. Kapsamı yazmayan kayıt tam denemedir | `src/data/exam-defs.ts`, `examsOf` |
| Tek ders girilen deneme | "Tam deneme" seçiliyken yalnızca bir ders doluysa branş denemesi olarak kaydedilir; genel ortalamaya yanlışlıkla girmez. 0 yazılan ders dolu sayılmaz. Öteki dersleri gerçekten boş bırakan, formdaki kutuyla tam deneme olduğunu söyler | `src/components/domain/exam-form.tsx`; `onlySubject`, `src/data/exam-defs.ts` |
| Türünü değiştirme | Kayıt silinmeden, tek dokunuşla iki yönde de çevrilir ve geri alınır; girilen sayılar değişmez. Birden çok dersi dolu deneme branşa çevrilemez, öteki dersin sonucu kaybolurdu; hiç sonucu olmayan tam deneme de çevrilemez, hangi dersin denemesi olduğu belli değildir. Öğrenci kendi bütün kayıtlarını çevirir; koç, denemeleri görme ve girme izni varken yalnızca koçun girdiği ve kendisinin görebildiği kayıtları | `asBranch`, `asFull`, `exam/coverage`; yetki `canConvertExam`, `src/state/access.ts` |

Ekran ve durum deposu aynı işlevi kullanır: ekranın gösterdiği ile deponun kabul ettiği ayrışmaz.

### 23.2 Ekranlarda ne değişti

| Yer | Ne değişti | Neden |
|---|---|---|
| Öğrenci → Plan, özet satırı | Çubuk "6/30 görev"in yanında haftanın tamamını gösterir; yüzde ayrı yazılır: "Bugüne kadar %93" | Aynı hafta burada %22, öteki dört ekranda %93 görünüyordu |
| Öğrenci → Plan, başka hafta | "Görev ekle" düğmeleri görünmez. Görev varsa tek satır açıklama; boş gelecek haftada "Kendi görevlerini hafta başlayınca ekleyebilirsin" yazar | Her haftaya görev eklenebiliyordu |
| Öğrenci → görev ayrıntısı | Başka haftadaki kendi görevinde "Düzenle" ve "Görevi sil" yoktur, nedeni yazar. İşaret, sonuç, süre ve not açıktır | Pazar akşamı işaretlemeyi unutan öğrenci kaydını kaybetmesin |
| Koç → öğrenci özeti | "6/7 görev, 1’i kısmen" | 6/7, yanındaki %93 ile çelişkili görünüyordu |
| Koç → öğrenci → Plan, "Öğrenciye ata" | Pencere haftayı yazar ("7 Aralık – 13 Aralık haftası"); atanmayan taslakları da sayar: başka haftadakiler, günü geçenler, seçim bekleyenler | Pencere 3 görev derken öteki haftanın taslaklarıyla 5 görev atanıyordu |
| Öğrenci ve koç → Deneme ekle | TYT ve AYT'de "Tam deneme / Branş denemesi" seçimi. Branşta ders seçilir ve yalnızca onun satırı doldurulur. Seçimin altındaki satır kaydın genel netlere girip girmeyeceğini yazar; "Tam deneme" seçiliyken yalnızca bir ders doluysa branş denemesi olarak kaydedileceğini söyler. Satır değişince ekran okuyucuya bildirilir | Tek dersle girilen deneme son neti 83,75'ten 31,25'e düşürüyordu |
| Aynı form, tam denemede tek ders doluysa | "Branş denemesi olarak kaydedilir" notu ve "Bu bir tam deneme, öteki dersler boş" kutusu. Not kaydı bekletmez: "Kaydet" tek basışta kaydeder, ardından bildirim türü yazar ve "Çevir" düğmesini gösterir | Yanlışlıkla tam sayılan tek ders bütün ortalamayı bozar; yanlışlıkla branş sayılan ise tek dokunuşla düzelir. Telefonda formdaki not son dersin altında kalabiliyor; bildirim onu her durumda gösterir |
| Öğrenci ve koç → deneme ayrıntısı | Türü ("TYT tam deneme", "TYT branş denemesi") ve tek dersliyse genel netlere girip girmediği yazar. "Branş denemesine çevir" ya da "Tam denemeye çevir" düğmesi vardır | Yanlış türdeki kaydı düzeltmek için silip yeniden girmek gerekiyordu |
| Telefonda deneme formu ve ayrıntısı | Alt düğmeler 44 px yüksekliğinde (36 px idi); telefon yan tutulunca ve tablette de öyle. Fareyle kullanılan ekranda değişmedi | Dokunma hedefi |
| Bütün bildirimlerin düğmesi ("Çevir", "Geri al", "Görevi aç") | Telefonda dokunma alanı 44 px yüksekliğinde (32 px idi); telefon yan tutulunca ve tablette de öyle. Bildirimin boyu, yazının ve çarpının yeri değişmedi. Fareyle kullanılan geniş ekranda 32 px kaldı | Dokunma hedefi |
| Öğrenci ve koç → Denemeler | Altta "Branş denemeleri": ders başına son net, en yüksek, son 3 ortalama, deneme sayısı ve kayıtlar. Kayıt yoksa bölüm görünmez | Ayrı değerlendirilsin kararı |
| Boş durumlar ve açıklamalar | "Henüz tam deneme yok", "Son tam deneme", "Son 5 tam deneme" | Bu alanlar branşı saymaz |

### 23.3 Bilerek seçilenler

- **Bugün bekleyen görev bölene girmez.** Girseydi yüzde her sabah düşer, öğrenci gün bitmeden eksik görünürdü.
- **Kısmen yalnızca yüzdede yarım sayılır.** "6/30 görev" ve gün sayıları tamamlanan görevi sayar; kısmen bunlara girmez.
- **Koçu olmayan öğrenci de gelecek haftayı önceden hazırlayamaz.** Bağımsız öğrenciye tam yetki veren eski açık kararın (J8) yerine geçer.
- **Eski tek dersli kayıt kendiliğinden branşa çevrilmez.** Hangi kaydın branş olduğunu yalnızca öğrenci bilir; kaydın ayrıntısı durumu yazar ve tek dokunuşla çevirir.
- **Var olan kayıt silinmez ve kendiliğinden dönüştürülmez.** Kapsam isteğe bağlı bir alandır; türü yalnızca kullanıcı değiştirir. Hafta kuralı var olan görevi kaldırmaz.
- **Koç, girdiği denemeyi silemez ama türünü düzeltebilir.** Çevirme hiçbir sayıyı değiştirmez ve geri alınır.
- **"Çevir"e çift dokunmak çevirmeyi geri almaz.** Telefonda "Geri al", "Çevir"in yerinde açılır; çevirmeden sonraki yarım saniyede gelen basış sayılmaz ve bildirim açık kalır.

### 23.4 Bilinen sınırlar

- Branş, formdaki bölümler kadar ayrılır. TYT'de dört bölüm vardır; "yalnızca TYT fizik" ayrı kaydedilemez.
- Öğrenci geçmiş haftadaki kendi görevini silemez; notunu boşaltabilir.
- Öğrenci bu haftanın geçmiş gününde yapmadığı kendi görevini silebilir ve yüzdesi yükselir. Eskiden de böyleydi.
- "Önceki haftayı kopyala" öğrencinin kendi görevlerini de kopyalar; değişmedi.
- Kaydedilen denemenin sayıları düzenlenemez; yanlış girilen net için kayıt silinip yeniden eklenir. Eskiden de böyleydi; tür bunun dışındadır.
- Kayıtta girenin rolü tutulur ("Koç girdi"), hangi koç olduğu tutulmaz. Önceki denemeleri görme izni olan yeni koç, önceki koçun girdiği tek dersli kaydın türünü de değiştirebilir.
- Telefonda bir bildirim elle kapatılınca sonraki bildirimler kendiliğinden kapanmıyor, elle kapatmak gerekiyor. Eskiden de böyleydi.
- Bildirimin çarpısı telefonda da 32 px'tir; değişmedi.
- Geçen haftada görev, günü geçmiş taslak ve günü gelmemiş hafta örnek veride yoktur. Kuralları birim testleri, ekranları `plan-deneme` denetler; tarayıcı testi bunun için sabit günü değiştirir.
- Testler: `tests/birim/` altında `haftalik-yuzde`, `taslak-atama`, `ogrenci-haftasi`, `brans-denemesi`; tarayıcıda `node tests/plan-deneme.cjs` ve `node tests/bildirim.cjs` (390 ve 1440 px). Yalnızca Chromium'da denendi; gerçek iPhone Safari'de denenmedi.

## 24. Koçluğun geçmişi ve bitişi (25 Aralık 2026)

Koç geçmiş haftaları okur, koçluğu bitirebilir; biten koçluğun kayıtları kilitli ve okunur kalır. **Yeni renk, yazı tipi, token ya da bileşen varyantı eklenmedi;** mevcut `Section`, `Dialog`, `RadioCards`, `Field`, `Checkbox`, `Banner`, `Sheet` ve `EmptyState` kullanıldı. **Yayın yapılmadı.**

Prototipte sunucu yoktur: bu kurallar ekranların doğru davranmasını sağlar, gerçek koruma değildir. Gerçek üründe aynı kurallar sunucuda uygulanır; bitiş zamanı ve "bugün" sunucudan gelir.

### 24.1 Kurallar

| Konu | Kural | Nerede |
|---|---|---|
| Görevin koçluğu | Koçun atadığı her görev ve yazdığı her not, yazıldığı koçluğun kimliğini taşır. Koç yalnızca bu koçluğun görevlerini ve öğrencinin, koçluk başladığından beri kendine eklediklerini görür; aynı koçla yeniden başlamak yeni bir koçluktur | `coachingOf`, `src/state/access.ts`; `coachTasks`, `src/state/selectors.ts` |
| Koçun geçmiş haftaları | Koçluğun başladığı haftaya kadar açılır ve yalnızca okunur: görev eklenmez, düzenlenmez, kaldırılmaz, atanmaz. Durum, sonuç, süre ve not "Görev ilerlemesi" paylaşımı açıkken görünür | `coachCanPlan`, `src/state/task-guard.ts` |
| Koçluğu bitirme | Öğrenci ve koç bitirebilir; "Koçumu değiştir" eski koçluğu aynı yoldan bitirir. Koç bir neden seçer; "Başka bir neden" kısa açıklama ister. Geri alınmaz; yeniden çalışmak yeni davet ister | `endInputErrors`, `src/state/relationship-end.ts`; `endCoaching`, `src/state/reducer.ts` |
| Biten koçluğun görevleri | Hepsi kilitlenir: geçmiş haftalar, bu hafta ve sonrası. Öğrenci okur; durumu, sonucu, süreyi ve notu değiştiremez, "Geri al" da değiştirmez. Hiçbir kayıt silinmez. Öğrencinin kendi görevleri kilitlenmez | `taskLocked`, `src/state/access.ts` |
| Haftalık sayılar | Bitiş gününe ve sonrasına kalan bekleyen koç görevi sayılmaz: öğrenci onu artık yapamaz. İşaretlenen her görev, girilen her sonuç ve önceki günlerin görevleri sayılmaya devam eder | `countedTasks`, `src/state/selectors.ts` |
| Geçmiş haftanın yüzdesi | Haftanın görevleri kayıtlıysa onlardan hesaplanır: sonradan işaretlenen görev öğrencide, koçta ve velide aynı yüzdeyi verir. Görevi bulunmayan haftada örnek yüzde kalır | `pastWeeks`, `src/state/selectors.ts` |
| Başlamadan biten koçluk | Onay ya da koltuk beklerken vazgeçilen ve velinin onaylamadığı koçluk "Başlamadı" diye yazılır; hiçbir görevin ya da notun koçluğu sayılmaz | `neverStarted`, `src/state/relationship-end.ts`; `coachingOf`, `src/state/access.ts` |
| Neden ve not | Yalnızca öğrenci okur. Veli ve kurum görmez, denetim kaydına yazılmaz | `endedRelationship`, `src/state/relationship-end.ts` |
| Kurum | Öğrencinin satırı "Sona erdi" olur, bir koltuk boşalır, denetim kaydına kimin bitirdiği yazılır. Biten satır başka koça devredilmez | `endCoaching`, `src/state/reducer.ts` |

### 24.2 Ekranlarda ne değişti

| Yer | Ne değişti | Neden |
|---|---|---|
| Koç → öğrenci → Plan | "Önceki hafta" ve "Sonraki hafta" okları. Geçmiş haftada ekleme, düzenleme ve atama düğmeleri yoktur, nedeni yazar; "Excel’e aktar" kalır. Koçluğun başladığı haftada ok durur ve başlangıç tarihini söyler | Koç yalnızca bu haftayı ve sonrakini görebiliyordu |
| Aynı yer, "Excel’e aktar" | Bildirim, öğrencinin kendi eklediği kaç görevin dosyada olmadığını söyler | Dosyaya yalnızca koçun görevleri girer; sayı ekrandakinden az görünüyordu |
| Aynı yer, geçmiş hafta | Üstte tamamlama, çalışma süresi ve çözülen soru; görevin altında "Net 12,50; 1 sa çalıştı; not var". Görev açılınca doğru, yanlış, boş ve not | Öğrencinin planındaki kayıtla aynı |
| Koç → öğrenci → Kapsam | Sekmenin sonunda "Koçluğu bitir". Pencere ne olacağını tek tek yazar, neden ve onay kutusu ister, dışarı basınca kapanmaz; atanmamış taslak varsa sayısını söyler | Koçluğu yalnızca öğrenci bitirebiliyordu |
| Öğrenci → Bugün | Koç bitirdiyse kapatılana kadar duran duyuru: kim bitirdi, nedeni, notu, görevlerin kilitlendiği | Öğrenci bunu koçu kaybolunca değil, ilk açtığı ekranda öğrenir |
| Öğrenci → Plan ve Bugün | Biten koçluğun görevi kilit simgesiyle durur, işaretlenemez. Açılınca girilen kayıt okunur; alan ve "Kaydet" yoktur. Kaç görevin sayılmadığı yazar | Yanlışlıkla değişmesin, kaybolmuş sanılmasın |
| Öğrenci → Bugün, koçun mesajı | Kart, süren koçluklardan okunmamış mesajı olanı gösterir | İki koçla çalışan öğrenci ilk koçunun mesajını göremiyordu |
| Öğrenci → Plan, görev ayrıntısı, hedef, profil | Süren koçluk yoksa metinler "koçun görür" demez; plan başlığı "eski koçun" der | Koçu olmayan öğrenciye yanlış bilgi veriyordu |
| Öğrenci → Koçlarım, başlamamış koçluk | Pencere koçluğun henüz başlamadığını yazar, görev kilidinden söz etmez; satırda "Başlamadı" kalır | Süren bir koçluk bitiyormuş gibi anlatılıyordu |
| Öğrenci → Koçlarım | Biten koçluğun satırında tarihleri, kimin bitirdiği, nedeni ve notu. Düğmenin adı "Koçluğu bitir" ("İlişkiyi bitir" idi); pencere görevlerin kilitleneceğini söyler | Aynı işin adı iki panelde aynı |
| Kurum → Öğrenciler, Faturalama, Denetim kaydı | "Sona erdi" satırı, boşalan koltuk ve "İlişki koç tarafından bitirildi" ya da "İlişki öğrenci tarafından bitirildi" olayı | Kurum, biten koçluğu sürüyor sanıyordu |
| Kurum → Genel bakış, İlişkiler, Davetler, Faturalama | Koltuk boşaldığında kaçının boş olduğu ve bekleyen öğrencinin koltuk eklenince etkinleştiği yazar. Satırdaki başlangıç günü koçluğun günüdür | Uyarı koltuk boşalınca kayboluyor, öğrenci beklemeye devam ediyordu |

### 24.3 Bilerek seçilenler

- **Kilit bitiş anında başlar ve bütün haftaları kapsar.** Öğrenci o koçun bu haftaki görevini de işaretleyemez; aynı işi yapmak isterse kendi görevini ekler.
- **Neden listesi kısa ve tarafsızdır.** Öğrenci okur ve reşit olmayabilir; pencere nota sağlık, aile ya da ödeme bilgisi yazılmamasını hatırlatır.
- **Öğrencinin kendi bitirdiği koçluk ona duyurulmaz;** Koçlarım'da "Koçluğu sen sona erdirdin" yazar.
- **Biten koçluğun taslakları** öğrenciye gitmez ve silinmez.
- **Koçun mesaj listesinde** öğrencinin adı ve "İlişki sona erdi" kalır; yazışma kapalıdır.
- **Aynı koçla yeniden başlanırsa** yazışma kaldığı yerden sürer; önceki görevler, notlar ve denemeler koça kapalı kalır.

### 24.4 Bilinen sınırlar

- Kurum öğrenciyi başka koça devredince, koçu askıya alınca, çıkarınca ya da rolünü değiştirince eski koçun erişimi henüz kapanmaz; yeni koça da açılmaz. Kurum paneli gerçek kullanıcıya açılmadan düzeltilmesi gerekir.
- Boşalan koltuk, koltuk bekleyen öğrenciyi kendiliğinden etkinleştirmez; ekran bunu söyler.
- Öğrenci bitirince koça bildirim gitmez.
- Koç bir görevi kaldırır ve bildirim ekrandayken koçluğu bitirirse, bildirimdeki "Geri al" bir şey yapmaz.
- Veli → Onaylar, biten koçluğun onayında da "Rızayı geri çek" düğmesini gösterir.
- Koçluk kimliği yazılmamış eski görev, kendi gününe kadar en son başlayan koçluğa sayılır.
- Örnek veride yalnızca geçen hafta (30 Kasım – 6 Aralık) doludur; daha eski haftalar boştur.
- Testler: `tests/birim/` altında `kocluk-kaydi`, `kocluk-bitisi`, `gecmis-haftalar`, `kilitli-gorevler`; tarayıcıda `node tests/kocluk.cjs` (390 ve 1440 px). Yalnızca Chromium'da denendi; gerçek iPhone Safari'de denenmedi.
