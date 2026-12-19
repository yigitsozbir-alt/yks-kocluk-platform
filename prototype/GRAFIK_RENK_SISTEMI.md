# Grafik renk sistemi — Faz 1.2 · Faz 1.2.1 · Faz 1.3 güncellemesi

> Ürün sahibi kararı (Faz 1.2): **grafik renkleri marka renginden bağımsız** olacak.
> Değerler `src/styles/tokens.css` dosyasının "7. Veri görselleştirme" bölümünde tutulur. Kod tarafında:
> - Recharts ve SVG bileşenleri `src/lib/chart-tokens.ts` dosyasındaki `CHART` ve `seriesStyle(i)` ile,
> - HTML/CSS çubukları `bg-chart-*` sınıflarıyla kullanır.
>
> Genel tasarım sistemi için bkz. [`TASARIM_SISTEMI.md`](./TASARIM_SISTEMI.md).
>
> **Faz 1.2.1 değişiklikleri:**
> - Geçmiş dönem çubuğu (`--chart-series-1-muted`) nötr griye çevrildi. Yüzeye karşı ≥ 3:1 (§9b).
> - Öğrenci bağlam rengi markadan ayrıldı (§9a). Bu bir grafik rengi değildir; aynı ölçüm yöntemiyle seçildiği için burada belgelendi.
> - Veri serileri (1–5, Diğer), ızgara, eksen ve `chart-track` **değişmedi**.
>
> **Faz 1.3 değişiklikleri (§11):**
> - Haftalık çubukların planlanan payı **bilgi taşır** (yüksekliği planlanan görev sayısıdır). Faz 1.2'deki "dekoratif zemin" sınıflandırması yanlıştı ve düzeltildi.
> - Yeni `--chart-track-edge` kenarı üç yüzeye ≥ 3:1; `--chart-track` (açık) dolguyla ≥ 3:1 olacak biçimde açıldı. Gelecek günler kesik kenarla ayrılır.
> - Haftalık çubukların altında görünür sayı: `tamamlanan/planlanan` (ör. `4/6`).
> - `ColumnBars` yüzdeyi Türkçe yazımla gösterir: `%93`.

## 1. Neden ayrı bir sistem

Faz 1.1'de grafik serileri marka renginden türetiliyordu:
- 1. seri doğrudan markaydı (`#4c51d6`).
- 2.–4. seriler bazı ders renklerine çok yakındı. Örneğin 3. seri (camgöbeği) Kimya rengine yakın düşüyordu.

Bunun sonucu: bir net grafiğinde "Türkçe" çizgisi marka renginde görünüyordu; Matematik ise grafikte başka, ders etiketinde başka bir renkteydi. Faz 1.2'de renkler dört ayrı gruba ayrıldı:

| Grup | Ne anlatır | Token | Örnek kullanım |
|---|---|---|---|
| **Veri serisi** | "Bu çizgi/çubuk hangi seri" (kimlik) | `--chart-series-1..5`, `--chart-neutral` | Bölüm net eğilimleri, haftalık tamamlama |
| **Durum** | İyi / dikkat / kötü | `--chart-positive`, `--chart-caution`, `--chart-negative` (→ `--feedback-*-solid`) | Yalnızca değerin anlamı iyi/kötü olduğunda |
| **Ders** | Hangi ders | `--subject-*` | Ders rozetleri. **Grafikte seri rengi olarak kullanılmaz** |
| **Marka** | Eylem, seçim, odak | `--action-primary` | **Grafikte kullanılmaz** (yalnızca grafik çevresindeki düğme ve sekmeler) |

## 2. Seriler

Seriler sabit sırayla atanır; bu sıra renk körlüğü güvenliğinin bir parçasıdır.
- Renkler döngüye girmez. Altıncı bir seri yeni bir renk almaz: "Diğer" (`chart-neutral`) altında toplanır ya da grafik küçük çoklu grafiklere bölünür.
- Bir süzgeç seri sayısını değiştirdiğinde kalan seriler yeniden boyanmaz. Renk sıraya değil varlığa bağlıdır.

| Sıra | Ton | Açık | Koyu | OKLCH (açık) | OKLCH (koyu) | İşaretçi | Çizgi deseni | Yüzeye kontrast (açık / koyu) |
|---|---|---|---|---|---|---|---|---|
| 1 | Mavi | `#0c8bbb` | `#219ed5` | L 0,60 · C 0,120 · h 232° | L 0,66 · C 0,130 · h 234° | ● daire | düz | 3,87 / 5,99 |
| 2 | Pas | `#853f13` | `#c35a25` | L 0,45 · C 0,110 · h 48° | L 0,59 · C 0,149 · h 44° | ■ kare | `6 3` | 7,73 / 4,16 |
| 3 | Deniz yeşili | `#159881` | `#3aaf95` | L 0,61 · C 0,110 · h 176° | L 0,68 · C 0,111 · h 175° | ▲ üçgen | `2 3` | 3,60 / 6,71 |
| 4 | Mürdüm | `#a50685` | `#c04290` | L 0,49 · C 0,210 · h 340° | L 0,58 · C 0,180 · h 346° | ◆ eşkenar dörtgen | `8 3 2 3` | 7,08 / 3,83 |
| 5 | Hardal | `#987e0c` | `#b39b30` | L 0,60 · C 0,120 · h 94° | L 0,69 · C 0,125 · h 96° | ● daire | `1 3` | 3,94 / 6,62 |
| Diğer | Nötr gri | `#70747f` | `#8a8e9c` | L 0,56 · C 0,018 | L 0,65 · C 0,021 | ■ kare | `10 4` | 4,67 / 5,57 |

Karşılaştırma için marka rengi: `#4c51d6`, h 275° (koyu: `#5a5fe8`). En yakın seri olan 1. seri bile marka tonundan 43° uzaktadır. OKLab uzaklığı 16,3 (açık) / 13,8 (koyu).

**Yardımcı tonlar:**

| Token | Sınıf | Açık | Koyu | Kullanım |
|---|---|---|---|---|
| `--chart-series-1-muted` | `bg-chart-muted` | `#898989` | `#6d6d6d` | Aynı serinin geçmiş dönemleri (sütun grafiği; son dönem `bg-chart-1`). Faz 1.2.1: nötr gri. Yüzeye 3,50 / 3,51, en düşük 3,27:1 (§9b). Faz 1.2'de `#87b9d6` / `#2c5a77`, 2,11 / 2,46 |
| `--chart-track` | `bg-chart-track` | `#d6e7f3` | `#263544` | Haftalık çubukta planlanan payın **iç zemini** (dekoratif; sınırı kenar taşır). Dolgu `chart-1` ile 3,06 / 4,13:1. Faz 1.3: açık değer `#cedfeb` → `#d6e7f3` (dolguyla 2,83 → 3,06) |
| `--chart-track-edge` | `border-chart-track-edge` | `#858594` | `#70707e` | Faz 1.3. Planlanan payın **kenarı** (yükseklik = planlanan görev). Yüzey / yükseltilmiş / zemin: açık 3,63 · 3,63 · 3,40; koyu 3,73 · 3,47 · 3,98:1. Planlanmamış gün çizgisi de bu renktir |
| `--chart-grid` | (Recharts `CHART.grid`) | `#e6e6ed` | `#272730` | Yatay ızgara çizgileri |
| `--chart-axis` | (`AXIS_TICK`) | `#646473` | `#9494a2` | Eksen yazısı; yüzeye karşı 5,81 / 6,08 |

## 3. Yöntem ve ölçümler

Renkler hesaplanarak seçildi ve doğrulandı; göz kararıyla seçilmedi. Denetim `node tests/tokens.mjs` ile yapılır.

**Hesap yöntemi:**
- Renk farkı (ΔE) OKLab uzaklığının 100 katıdır.
- Renk körlüğü simülasyonu: Machado ve diğ. 2009, şiddet 1,0, doğrusal RGB üzerinde.
- Faz 1.1 raporundaki ΔE00 (CIEDE2000) değerleri bu ölçekle doğrudan karşılaştırılamaz.

**Ölçütler:**

| Denetim | Eşik | Açık | Koyu |
|---|---|---|---|
| Açıklık bandı (OKLCH L) | açık 0,43–0,78 · koyu 0,48–0,70 | 0,45–0,61 ✓ | 0,58–0,69 ✓ |
| Doygunluk tabanı (C) | ≥ 0,10 | en az 0,110 ✓ | en az 0,111 ✓ |
| Komşu seriler, normal görme | ≥ 15 | 25,3 ✓ | 25,4 ✓ |
| Komşu seriler, protan | ≥ 8 | 24,8 ✓ | 20,8 ✓ |
| Komşu seriler, deutan | ≥ 8 | 12,7 ✓ | 10,1 ✓ |
| Komşu seriler, tritan | ≥ 8 | 17,0 ✓ | 16,6 ✓ |
| Yüzeye kontrast (metin dışı öğe) | ≥ 3:1 | en az 3,60 ✓ | en az 3,83 ✓ |
| Geçmiş dönem çubuğu: yüzey, yükseltilmiş yüzey, zemin (Faz 1.2.1) | ≥ 3:1 | 3,50 / 3,50 / 3,27 ✓ | 3,51 / 3,27 / 3,75 ✓ |
| Geçmiş dönem ↔ 1. seri, normal / renk körlüğünde en kötü (Faz 1.2.1) | ≥ 10 / ≥ 8 | 12,4 / 8,3 (protan) ✓ | 18,0 / 16,1 (deutan) ✓ |
| Tüm çiftler, normal / renk körlüğü (bilgi) | — | 10,9 / 10,3 | 12,1 / 9,8 |
| Seri ↔ marka (en yakın) | ≥ 12 | 16,3 ✓ | 13,8 ✓ |
| Seri ↔ ders (en yakın) | ≥ 3, aynı renk yasak | 6,4 (seri 2 ↔ Tarih) ✓ | 7,9 (seri 3 ↔ Kimya) ✓ |
| Seri ↔ durum dolgusu (en yakın) | ≥ 5 | 6,4 (seri 5 ↔ uyarı) ✓ | 5,3 (seri 5 ↔ uyarı) ✓ |

"Komşu" sıralı seriler demektir (1–2, 2–3, 3–4, 4–5). Grafiklerimiz çizgi grafiğidir; seriler lejantta ve grafikte bu sırayla durur.

**Tüm çiftler** satırı bilgi amaçlıdır. 1. ve 3. gibi komşu olmayan çiftlerde normal görme farkı 15'in altına iner. Bu yüzden çok serili grafiklerde **renk tek başına kullanılmaz** (§4).

## 4. Renk tek başına anlam taşımaz

Her çok serili grafikte serinin kimliği en az üç yoldan verilir:

1. **Renk**: yukarıdaki sıra.
2. **İşaretçi biçimi**: daire, kare, üçgen, eşkenar dörtgen. Her veri noktasında çizilir ve 1,5 px yüzey halkasıyla çakışan çizgilerden ayrılır.
3. **Çizgi deseni**: düz, kesik, noktalı, kesik-nokta. Lejantta da aynı desen gösterilir.

Bunlara ek olarak:
- **Lejant** grafiğin üstünde durur; her girişte desen, işaretçi ve seri adı vardır (`SeriesLegend`).
- **İpucu** üzerine gelince açılır; serinin işaretçisini, adını ve değerini gösterir. Değer metin renginde yazılır, seri renginde yazılmaz.
- **Metin karşılığı**: her grafiğin `aria-label` özeti vardır. Değerler yanındaki tabloda ya da ekran okuyucu tablosunda (`<figcaption>` içinde `<table>`) da verilir.

Tek serili grafiklerde lejant yoktur. Bunlar: net eğilimi, satır içi eğilim ve sütun grafiği. Bu grafiklerde son değer etiketlenir.

## 5. Grafiklerin envanteri

| Bileşen | Tür | Renk | Nerede |
|---|---|---|---|
| `MultiTrendChart` | Çok serili çizgi (Recharts) | `seriesStyle(0..3)` + işaretçi + desen | Öğrenci hedef takibi (TYT/AYT bölüm netleri), `/tasarim`, palet örneği |
| `NetTrendChart` | Tek serili çizgi (Recharts) | `CHART.series[0]` | Denemeler, veli özeti, açılış sayfası örneği |
| `Sparkline` | Satır içi eğilim (SVG) | `CHART.series[0]` | Koç öğrenci tablosu, denemeler (bölüm kartları), `/tasarim` |
| `WeekBars` | Planlanan / tamamlanan çubuk | Kenar `border-chart-track-edge` + iç zemin `bg-chart-track`, dolgu `bg-chart-1`; gelecek günler kesik kenar, iç zemin yok; altında görünür `tamamlanan/planlanan` sayısı (Faz 1.3) | Öğrenci Bugün, koç öğrenci kartı ve ayrıntısı, veli özeti |
| `ColumnBars` | Dönem sütunları | Son dönem `bg-chart-1`, geçmiş `bg-chart-muted`; yüzde değerleri `format="percent"` ile `%93` (Faz 1.3) | Veli özeti, kurum genel bakış, `/tasarim` |
| Öğrenci ayrıntısı geçmiş çubukları | Dönem sütunları (satır içi) | `bg-chart-1` / `bg-chart-muted` | `/koc/ogrenciler/[id]` |
| Kurum koç yükü çubukları | Yatay çubuk | `bg-chart-1`; askıdaki koç `bg-chart-neutral` (ayrıca "Askıda" rozeti) | `/kurum` |
| `ProgressBar tone="data"` | Karşılaştırmalı oran | `bg-chart-1` | `/kurum/raporlar` |
| Açılış sayfası örnek çubuğu | Örnek | `bg-chart-1` | `/` |

**Kişisel ilerleme göstergeleri** grafik değil, arayüz durumu sayılır ve **marka rengini** kullanmaya devam eder:
- haftalık ilerleme halkası,
- görev tamamlama çubuğu,
- kayıt adımı göstergesi.

Kural şudur:
- "Bu benim ilerlemem / şu anki adımım" → marka (`ProgressBar` varsayılanı).
- "Bu değerleri karşılaştır" → veri (`tone="data"` ya da `bg-chart-*`).
- "Bu iyi / kötü" → durum (`tone="success"` …).

## 6. Durum renkleri grafikte

- Durum renkleri yalnızca değerin kendisi iyi ya da kötü anlamı taşıdığında kullanılır. Örnekler: hedefin üstü ya da altı, gecikme.
- Durum rengi hiçbir zaman "4. seri" olarak kullanılmaz.
- Her zaman simge ve metinle birlikte kullanılır (ör. yükseliş simgesi + "+2,5" + `text-success`).
- `CHART.positive` / `caution` / `negative` takma adları `--feedback-*-solid` değerlerine bağlıdır. Durum rengi değişirse grafik de değişir.

## 7. Koyu tema

Koyu tema renkleri açık temanın ters çevrilmişi değildir; aynı ton ailelerinden koyu yüzeye (`#15151b`) göre ayrıca seçildi ve ayrıca doğrulandı. Açıklık bandı farklıdır: 0,48–0,70. Yardımcı tonlar da (`muted`, `track`, `grid`) koyu yüzeye göre yeniden seçildi.

## 8. Yeni bir grafik eklerken

1. Biçimi seç. Tek değer için grafik değil, sayı kutucuğu kullan. İki farklı ölçeği tek grafikte çift eksenle gösterme; iki grafik kullan.
2. Rengi işine göre seç:
   - kimlik → `seriesStyle(i)`,
   - büyüklük → tek renk (`chart-1`) ve açık/koyu tonları,
   - iyi/kötü → `CHART.positive` / `caution` / `negative`.
3. Marka (`--action-primary`) ve ders (`--subject-*`) renklerini kullanma.
4. İki ve daha fazla seri varsa lejant, işaretçi ve desen ekle. Bir metin özeti (`aria-label`) ve bir değer tablosu ekle.
5. `node tests/tokens.mjs` çalıştır. Kaynakta ham renk ya da eski `--chart-N` değişkeni varsa denetim başarısız olur.

## 9. Faz 1.2.1 düzeltmeleri

### 9a. Öğrenci bağlam rengi (Faz 1.2.1)

**Sorun:** Öğrenci bağlam rengi marka indigosunun neredeyse aynısıydı:
- açık temada `#3a5bd9`, birincil eylem rengine ΔE 2,8;
- koyu temada `#8ea5ff`, odak halkasına ΔE 2,3, bağlantı rengine 4,3.

Renk körlüğünde fark 0,4–0,9'a düşüyordu. Yani "öğrenci paneli" işareti bir bağlantı ya da seçili durumla karıştırılabiliyordu.

**Karar:** Böğürtlen rengi (OKLCH ton ≈ 343°). Hem marka indigosundan (≈ 275°) hem kurum morundan (≈ 295°) uzaklaşır. Durum renklerine en yakın uzaklık hata metnine: açık 15,5, koyu 12,7.

| Token | Açık | Koyu | OKLCH (açık) | OKLCH (koyu) |
|---|---|---|---|---|
| `--context-student` | `#7e2161` (eski `#3a5bd9`) | `#bb88a6` (eski `#8ea5ff`) | L 0,42 · C 0,145 · h 343° | L 0,69 · C 0,074 · h 343° |
| `--context-student-bg` | `#faecf4` (eski `#edf1fe`) | `#281a23` (eski `#171d36`) | — | — |

**Seçim yöntemi:**
- Ton ≈ 343° sabit tutuldu, OKLCH ızgarası tarandı. Koyu tema için aralık L 0,66–0,80, C 0,06–0,16.
- Önce kontrastı yetmeyen adaylar elendi: yüzey, zemin, `bg-subtle`, `bg-hover` ve kendi zemini üzerinde < 5:1 olanlar. 4,5 eşiğine pay bırakıldı.
- Kalan adaylardan **en kötü ayrışması en iyi** olan seçildi. Bakılan gruplar: marka (birincil, hover, bağlantı, odak, ince ton yazısı), diğer bağlamlar (renk körlüğü dahil), bilgi, durum, ders ve veri serileri.

Koyu temada daha doygun adaylar 4. seriye (mürdüm `#c04290`) ve Türkçe ders rengine (`#f283b5`) yaklaşıyordu. Bu yüzden seçilen renk görece sakin (C 0,074). Bu bir uzlaşmadır: §10.

**Ölçümler** (ΔE = OKLab × 100; CVD = Machado 2009, şiddet 1,0; `node tests/tokens.mjs`):

| Karşılaştırma | Açık: eski → yeni | Koyu: eski → yeni |
|---|---|---|
| `action-primary` | 2,8 → 21,9 | 19,4 → 22,5 |
| `action-primary-hover` / `-active` | 6,2 / 9,0 → 20,0 / 19,0 | 23,2 / 25,9 → 24,9 / 26,7 |
| `text-link` | 6,1 → 20,6 | 4,3 → 13,8 |
| `focus-ring` | 2,8 → 21,9 | 2,3 → 13,4 |
| Marka, renk körlüğünde en kötü (birincil, bağlantı, odak) | 0,9 → **17,0** | 0,4 → **12,6** |
| Koç bağlamı, normal / CVD en kötü | 21,8 / 4,8 → 25,7 / 10,0 | 19,0 / 8,1 → 21,3 / 9,2 |
| Kurum bağlamı | 9,6 / 2,6 → 17,4 / 16,7 | 6,7 / 1,6 → 12,7 / 9,2 |
| Veli bağlamı | 30,7 / 22,7 → 19,5 / 11,3 | 25,6 / 21,2 → 17,2 / 11,5 |
| Bilgi metni (`feedback-info`) | 4,8 → 22,3 | 3,5 → 15,5 |
| Yüzeye kontrast (metin) | 5,71 → 9,22 | 7,77 → 6,22 |
| Kendi zemininde kontrast (rozet) | 5,06 → 8,07 | 7,09 → 5,69 |

`tests/tokens.mjs` eşikleri (§7 bölümü):
- markaya ≥ 12 ve renk körlüğünde ≥ 8,
- diğer bağlamlara ≥ 10 ve renk körlüğünde ≥ 8,
- bilgiye ≥ 10.

Eski değerlerle aynı test 4 denetimde başarısız oluyor (günlük: `tokens-yeni-test-eski-degerler.log`).

**Gruplar arası yakınlıklar (bilgi; test eşiği yok):**
- Açık: 4. seri (mürdüm) ΔE 9,7 (CVD 6,6), Türkçe ders rengi 13,9 (CVD 9,7).
- Koyu: Türkçe ders rengi 9,6, protanda 3,0; 4. seri 15,1.

Bağlam işareti hep panel adıyla, ders rengi hep ders adıyla görünür. Bağlam işareti grafikte kullanılmaz. Yine de koyu temada Türkçe ile protan yakınlığı açık konu olarak not edildi (§10).

**Değişmeyenler:**
- marka (A — Premium Indigo),
- veri serileri,
- koç, kurum ve veli bağlam renkleri,
- durum ve ders renkleri.

### 9b. Geçmiş dönem çubukları (Faz 1.2.1)

**Sorun:** Sütun grafiğinde (veli özeti, kurum genel bakış, koç öğrenci ayrıntısı, `/tasarim`) geçmiş dönem çubukları yüzeye karşı 2,11:1 (açık) ve 2,46:1 (koyu) idi. Bu, WCAG 2.2 1.4.11'in (metin dışı öğe) 3:1 eşiğinin altında.

**Değerlendirilen yollar:**

| Yol | Sonuç |
|---|---|
| Aynı mavinin açık tonu, 3:1'e kadar koyulaştırılmış | Elendi. 3:1'e ulaşan mavi tonlar (C 0,03–0,09; L ≈ 0,645) 1. seriye çok yaklaşıyor: ΔE 5,5–10,3, renk körlüğünde 2,6–6,6. Çünkü 1. serinin kendisi beyaza 3,87:1. Geçmiş ile güncel çubuk ayırt edilemez hale geliyor |
| Her geçmiş çubuğa değer etiketi | Tek başına yetmez: 1.4.11 çubuğun kendisi için de geçerli. 390 px genişlikte 6–8 etiket sıkışır ("her noktaya sayı" karşı-deseni). Koç öğrenci ayrıntısında zaten her çubukta değer var; değişmedi |
| Desen / tarama | 24 px'lik çubuklarda gürültü ekler. Desen çizgilerinin de 3:1 olması gerekir. Gerekmedi |
| **Nötr gri token** (seçilen) | Çubuk yüzeye ≥ 3:1. Güncel dönemden **doygunlukla** ayrılır (gri ↔ mavi). Bu ayrım renk körlüğünde de korunur |

**Değer:** açık `#898989`, koyu `#6d6d6d`.

| Ölçüt | Açık | Koyu |
|---|---|---|
| Yüzey (`bg-surface`) | 3,50:1 | 3,51:1 |
| Yükseltilmiş yüzey | 3,50:1 | 3,27:1 |
| Zemin (`bg-canvas`) | 3,27:1 | 3,75:1 |
| 1. seriye ΔE (normal / CVD en kötü) | 12,4 / 8,3 | 18,0 / 16,1 |
| OKLCH L: geçmiş / güncel | 0,63 / 0,60 | 0,54 / 0,66 |

**Görsel hiyerarşi korunuyor:**
- Güncel dönem: mavi `bg-chart-1`, üstünde değer etiketi, eksen etiketi kalın ve `text-fg`.
- Geçmiş dönemler: gri, etiketsiz, eksen etiketi `text-fg-muted`.
- Koyu temada geçmiş çubuk belirgin biçimde daha koyu, yani daha geride.
- **Açık temada açıklık farkı küçük** (L 0,63 / 0,60). Beyaz yüzeyde 3:1 şartı, güncel çubuktan belirgin açık bir gri bırakmıyor. Hiyerarşiyi doygunluk ve etiket taşıyor.

**Ekran okuyucu tabloları değişmedi:**
- `ColumnBars` → `<figcaption class="sr-only">` içinde `<table>`.
- Koç ayrıntısı → her çubukta `sr-only` metin.

Bileşen kodu değişmedi; yalnızca token değeri değişti.

`tests/tokens.mjs` ve `tests/contrast.mjs` artık bu token'ı üç yüzeye karşı 3:1 için denetler. `tests/tokens.mjs` ayrıca 1. seriden ayrışmayı (≥ 10 / CVD ≥ 8) ve daha geride kalmayı denetler.

## 10. Açık konular

- **Koyu temada 5. seri ile uyarı dolgusu birbirine yakın** (ΔE 5,3; hardal ve turuncu).
  - Bugün hiçbir grafikte ikisi birlikte kullanılmıyor.
  - Kullanılırsa uyarı simgeyle ayrılır.
  - Gerekirse 5. seri yeşil-sarıya kaydırılabilir.
- **Altıncı seri** gerekirse (ör. AYT sayısal 4 bölüm + "Diğer"), "Diğer" nötr gri ve 6. desenle gösterilir. Daha fazlası için grafik bölünmelidir.
- ~~**Planlanan pay zemini** (`chart-track`) 1,37 / 1,45:1, "dekoratif zemin" sayıldı.~~ **Faz 1.3'te kapandı (§11).** Gerekçe yanlıştı: planlanan payın yüksekliği bilgi taşıyordu ve değer grafikte görünür biçimde yazılı değildi (yalnızca ekran okuyucu tablosunda).
- ~~**Sütun grafiği değer biçimi** `93%`.~~ **Faz 1.3'te kapandı:** `%93` (§11).
- **Öğrenci bağlamı, koyu tema (Faz 1.2.1):**
  - Diğer bağlamlardan daha az doygun: C 0,074; koç 0,118, kurum 0,148, veli 0,125.
  - Türkçe ders rengine protan simülasyonunda yakın: 3,0.

  İkisi de §9a'daki uzlaşmanın sonucudur.
- **Geçmiş dönem, açık tema (Faz 1.2.1):** güncel çubuktan açıklık farkı küçük (§9b).

## 11. Faz 1.3 düzeltmeleri

### 11a. Haftalık çubuklar (`WeekBars`) — Öneri A

**Sınıflandırma düzeltmesi.** Faz 1.2'de planlanan payın zemini (`chart-track`) "dekoratif" sayılmış, gerekçe olarak "değer yazılı" denmişti. Faz 1.3 hazırlık denetimi bunun yanlış olduğunu gösterdi:
- çubuğun **yüksekliği planlanan görev sayısını** gösteriyordu, yani zemin bir veri nesnesiydi;
- sayılar grafikte görünür değildi; yalnızca ekran okuyucuya açık tabloda vardı.

WCAG 1.4.11 açısından bilgi taşıyan bir grafik nesnesi, bitişik renklere karşı ≥ 3:1 olmalıydı; eski değer yüzeye 1,37 / 1,45:1 idi.

**Uygulanan çözüm (ürün sahibi kararı 1, Öneri A):**

| Öğe | Açık | Koyu | Ölçüt |
|---|---|---|---|
| Planlanan payın kenarı `--chart-track-edge` (1 px) | `#858594` | `#70707e` | Yüzey, yükseltilmiş yüzey ve zemine ≥ 3:1 (en düşük 3,40 / 3,47) |
| İç zemin `--chart-track` | `#d6e7f3` | `#263544` | Dekoratif (sınırı kenar taşır); tamamlanan dolgu `chart-1` ile ≥ 3:1 (3,06 / 4,13) |
| Gelecek gün | kesik kenar, iç zemin yok | aynı | Renk dışı işaret (çizgi biçimi) |
| Planlanmamış gün | 2 px yatay çizgi, kenar rengi | aynı | — |
| Görünür değer | `4/6` (tamamlanan/planlanan), bugünün sayısı kalın | aynı | Metin token'ları (`text-fg`, `text-fg-secondary`, `text-fg-muted`), seri rengi değil |

- Sayılar `aria-hidden`; ekran okuyucu aynı bilgiyi değişmeyen `figcaption` tablosundan okur (Gün · Planlanan görev · Tamamlanan görev).
- 320 px telefonda iki haneli değer (`12/14`) 31 px hücreye sığar (`tracking-tight`).
- Denetim: `tests/tokens.mjs` iki yeni çift (`chart-track-edge` ↔ üç yüzey, `chart-series-1` ↔ `chart-track`); `tests/tracks.cjs` sayfada çizilmiş çubukların kenarını ve dolgu/iç zemin oranını ölçer.

### 11b. Yüzde biçimi

`ColumnBars` yeni `format="percent"` özelliğiyle değeri `formatPercent()` (`Intl.NumberFormat("tr-TR", { style: "percent" })`) üzerinden yazar: `%93`. Görünür etiket ve ekran okuyucu tablosu aynı biçimi kullanır. Dört çağıran yer (`unit="%"`) bu özelliğe geçirildi. Denetim: `tests/percent.cjs` 58 adres × 2 genişlik × 2 tema, metin ve erişilebilirlik özniteliklerinde `93%` biçimini arar.

### 11c. Diğer ilerleme izleri (kabul ölçütü K2)

Yanında görünür değer olmayan bir ilerleme izi kalmadı. Aşağıdaki izlerin değeri hemen yanında metinle yazılıdır; bu yüzden izin kendisi dekoratiftir (bilgi renkle değil metinle verilir):

| Bileşen / yer | Görünür değer |
|---|---|
| `ProgressBar` — başlangıç sihirbazı | "Adım N / M" |
| `ProgressBar` — koç ana ekranı öğrenci kartı ve tablosu | "Bu hafta %X" |
| `ProgressBar` — kurum genel bakış koltukları | kullanılan / toplam |
| `ProgressBar` — raporlar, koçlar (yük / kapasite), hedef kartı (net) | yanında sayı |
| `ProgressBar` — plan görünümü (`w-32`) | `%X` |
| `ProgressBar showLabel` — faturalama, davetler, `/tasarim`, palet örneği | etiket içinde |
| Açılış sayfası örnek listesi | `%X` |
| Kurum koç başına çubuk | öğrenci sayısı |
| Öğrenci "Bugün" ders satırları | süre metni |
| Denemeler bölüm çubukları | net / soru |
| Plan gün başlığı ve gün seçici | tamamlanan / toplam |
| `ProgressRing` (açılış, Bugün, `/tasarim`) | halkanın ortasında değer |

`tests/tracks.cjs` bu kuralı sezgisel olarak denetler: 3:1'in altındaki her ince iz için yakınında (en çok 4 üst öğe) görünür bir sayı arar; bulamazsa başarısız sayar.

