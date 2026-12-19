# Tasarım sistemi — Faz 1.2 (donduruldu) · Faz 1.2.1 düzeltmeleri

> **Durum:** Ürün sahibinin Faz 1.2 kararlarıyla donduruldu.
> 1. Ana palet **A — Premium Indigo**.
> 2. Grafik renkleri markadan bağımsız.
> 3. Açık ve koyu tema destekleniyor.
> 4. Next.js 15, React 19, TypeScript ve Tailwind v4 korunuyor.
>
> Görsel dil Faz 1.0/1.1 ile aynıdır: yapılan iş yeniden tasarım değil, değerlerin tek yerde toplanması ve sorunların düzeltilmesidir.
>
> **Faz 1.2.1 (yalnızca üç kalite düzeltmesi):**
> 1. Geçmiş dönem grafik çubukları (`--chart-series-1-muted`) 3:1'e çıkarıldı (§13; [`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md) §2 ve §9).
> 2. Öğrenci bağlam rengi markadan ayrıldı (§4).
> 3. Aralıklı React #418 hydration hatasının kök nedeni giderildi. Kaynak `<head>` içindeki palet betiğiydi; renk sistemiyle ilgisi yok (§14).
>
> Marka (A — Premium Indigo), veri serileri, ders, durum ve diğer bağlam renkleri değişmedi.

Canlı örnekler `/tasarim` sayfasındadır: renkler, tipografi, ölçüler, bileşenler ve grafikler.
Grafik renkleri ayrıca [`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md) belgesinde anlatılır.

## 1. Dosyalar

| Dosya | İçerik |
|---|---|
| `src/styles/tokens.css` | **Renklerin tek kaynağı.** `:root` açık temayı, `.dark` koyu temayı tanımlar; iki blokta da aynı 84 anahtar vardır. Duyarlı boşluk ve odak halkası ölçüleri de buradadır. |
| `src/app/globals.css` | Tailwind v4 eşlemesi. `@theme` tipografi, köşe, kontrol yüksekliği ve pencere genişliği ölçeklerini tanımlar. `@theme inline` token'ları sınıflara bağlar. Ayrıca temel stiller ve hareket kuralları buradadır. Tailwind'in hazır renk paleti kapalıdır (`--color-*: initial`), bu yüzden token dışı bir renk sınıfı (ör. `bg-blue-500`) üretilemez. |
| `src/styles/palette-archive.css` | Faz 1.1 karar kaydı: B ve C paletleri. Yalnızca `?palet=b\|c` önizlemesinde ve `/tasarim/renkler` sayfasında devreye girer. Varsayılanı etkilemez. |
| `src/lib/typography.ts` | Tipografi rolleri (`TYPE.pageTitle`, `TYPE.cardTitle` …). |
| `src/lib/chart-tokens.ts` | Recharts/SVG için grafik renkleri ve seri stilleri (`CHART`, `seriesStyle(i)`). |
| `tests/tokens.mjs` | Token denetimi. Ayrıntısı §12'de. |
| `tests/contrast.mjs` | Kısa kontrast denetimi (210 çift; Faz 1.2.1'de geçmiş dönem çubuğu eklendi). |
| `tests/hydration.cjs` | Faz 1.2.1: production derlemesinde hydration denetimi (§14). |

Bir rengi değiştirmek için yalnızca `tokens.css` düzenlenir. Ardından `node tests/tokens.mjs` ve `node tests/contrast.mjs` çalıştırılır. Bileşen kodunda ham renk yoktur; bunu `tests/tokens.mjs` denetler.

## 2. Renk grupları

Gruplar birbirinden bağımsızdır; birinin değeri değişince diğerleri değişmez.

| # | Grup | Değişken | Tailwind sınıfı | Ne için |
|---|---|---|---|---|
| 1 | Nötr | `--bg-*`, `--text-*`, `--border-*` | `bg-canvas`, `bg-surface`, `bg-raised`, `bg-subtle`, `bg-hover`, `text-fg`, `text-fg-secondary`, `text-fg-muted`, `text-link`, `border-line-subtle`, `border-line`, `border-line-strong` | Zemin, yüzey, metin ve kenar |
| 2 | Marka | `--action-primary*`, `--focus-ring` | `bg-primary`, `hover:bg-primary-hover`, `active:bg-primary-active`, `text-on-primary`, `bg-primary-subtle`, `text-on-primary-subtle`, `border-primary-subtle-line`; odak halkası temel stilde, ayrıca `outline-focus`, `border-focus` | Birincil eylem, seçili durum, bugün, odak |
| 3 | Eylem | `--action-secondary*`, `--action-danger*` | `bg-secondary*`, `text-on-secondary`, `bg-danger-action*`, `text-on-danger` | İkincil ve geri alınamaz eylemler |
| 4 | Durum | `--feedback-{success,warning,danger,info}{,-bg,-line,-solid}`, `--feedback-solid-fg` | `text-success`, `bg-success-bg`, `border-success-line`, `bg-success-solid`, `text-on-solid` … | Başarı, uyarı, hata, bilgi. Her zaman simge ve metinle birlikte kullanılır |
| 5 | Bağlam | `--context-{student,coach,org,guardian}{,-bg}` | `text-ctx-student`, `bg-ctx-student-bg` … | Hangi panelde olunduğunu gösteren küçük işaret. Ana arayüz rengi değildir |
| 6 | Ders | `--subject-*` | `bg-subj-mat` … ya da `subjectStyle()` → `--sc` ile `subject-tint` ve `subject-ink` | Yalnızca ders kimliği. Her zaman simge ve ders adıyla birlikte |
| 7 | Veri | `--chart-*` | `bg-chart-1..5`, `bg-chart-neutral`, `bg-chart-muted`, `bg-chart-track`, `border-chart-track-edge` (Faz 1.3); Recharts'ta `CHART.*` | Grafikler. Ayrıntısı [`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md) |
| 8 | Yükselti | `--shadow-*`, `--bg-overlay`, `--bg-chrome*` | `shadow-card`, `shadow-popover` …, `bg-overlay`, `bg-chrome`, `bg-chrome-surface` | Gölge, modal arkası, yapışkan çubuklar |

## 3. Marka — A · Premium Indigo

İstenen token'lar ve karşılıkları aşağıdaki tabloda. Kontrast oranları WCAG 2.2'ye göre hesaplandı: metin için eşik 4,5:1, metin dışı öğe için 3:1.

| Token (istenen ad) | Değişken | Sınıf | Açık | Koyu | Kontrast (açık / koyu) |
|---|---|---|---|---|---|
| Primary | `--action-primary` | `bg-primary` | `#4c51d6` | `#5a5fe8` | Beyaz metin 6,08 / 4,96; yüzeye karşı 6,08 / 3,67 |
| Primary hover | `--action-primary-hover` | `hover:bg-primary-hover` | `#3f44c2` | `#4e53d9` | Beyaz metin 7,45 / 5,89 |
| Primary active | `--action-primary-active` | `active:bg-primary-active` | `#383db4` | `#464bcc` | Beyaz metin 8,42 / 6,69 |
| Primary subtle | `--action-primary-subtle` (+ `-fg`, `-line`) | `bg-primary-subtle`, `text-on-primary-subtle`, `border-primary-subtle-line` | `#ecedfc` · `#3d43c6` · `#c5c8f3` | `#1f2139` · `#a9adff` · `#33376f` | Metin 6,42 / 7,57 |
| Background | `--bg-canvas` | `bg-canvas` | `#f7f7f9` | `#0d0d12` | — |
| Surface | `--bg-surface` | `bg-surface` | `#ffffff` | `#15151b` | — |
| Surface elevated | `--bg-surface-raised` | `bg-raised` | `#ffffff` (ayrım gölgeyle) | `#1c1c23` | — |
| Border | `--border-subtle` / `--border-default` / `--border-strong` | `border-line-subtle` / `border-line` / `border-line-strong` | `#e6e6ed` / `#d6d6df` / `#858594` | `#23232b` / `#30303a` / `#70707e` | Güçlü kenar (form alanı) 3,63 / 3,73 |
| Text primary | `--text-primary` | `text-fg` | `#17171f` | `#ececf2` | 17,82 / 15,45 |
| Text secondary | `--text-secondary` | `text-fg-secondary` | `#474756` | `#b9b9c6` | 9,12 / 9,37 |
| Text muted | `--text-muted` | `text-fg-muted` | `#646473` | `#9494a2` | 5,81 / 6,08 |
| Focus ring | `--focus-ring` | (temel stil `:focus-visible`) | `#4c51d6` | `#a0a4ff` | 6,08 / 8,01 |

**Ek token'lar:**
- Bağlantı: `--text-link` (`#3d43c6` / `#a9adff`; 7,46 / 8,75).
- İkincil eylem: `#ececf2` / `#25252d`, ayrıca hover ve active durumları.
- Tehlikeli eylem: `#c4291f` / `#d9392e`; beyaz metin 5,70 / 4,59.

**Faz 1.1'deki A paletinden farklar:**
- `primary-active`, `primary-subtle`, `primary-subtle-fg`, `primary-subtle-line` ve `secondary-active` token'ları eklendi. Önceden bunların yerine bileşen içinde `color-mix(var(--action-primary) …)` yazılıyordu; 14 farklı oran vardı.
- Grafik serileri marka renginden ayrıldı ([`GRAFIK_RENK_SISTEMI.md`](./GRAFIK_RENK_SISTEMI.md)).
- Matematik ve Geometri ders renkleri değiştirildi (§5).

**Kullanım kuralları:**
- **Marka rengi yalnızca** birincil eylem, seçili/etkin durum, "bugün" vurgusu, bağlantı ve odak halkası için kullanılır.
- Veri, ders, durum ve bağlam renkleri marka rengini **kullanmaz**.
- Seçili satır, seçili kart ve bugün hücresi için `bg-primary-subtle` kullanılır; çerçeve gerekiyorsa `ring-primary-subtle-line`.
- Birincil rozet `bg-primary-subtle text-on-primary-subtle` sınıflarıyla yazılır.

## 4. Durum ve bağlam

Durum renkleri Faz 1.0/1.1 ile aynıdır.

- Koyu temada `-solid` dolgu üzerindeki simge rengi (`--feedback-solid-fg`, sınıfı `text-on-solid`) beyazdan koyu mürekkebe çevrildi. Örneğin tamamlanan görevin onay işareti: beyaz `#2fae6e` üzerinde 2,84:1'di, şimdi 6,83:1. Açık temada beyaz kalır (4,53:1).
- Durum rengi hiçbir zaman tek başına anlam taşımaz; her zaman simge ve metinle birlikte kullanılır.
- **Öğrenci bağlam rengi (Faz 1.2.1):** indigo yerine böğürtlen rengi. Diğer bağlam renkleri (koç, kurum, veli) değişmedi.

| Token | Açık (eski → yeni) | Koyu (eski → yeni) |
|---|---|---|
| `--context-student` | `#3a5bd9` → `#7e2161` | `#8ea5ff` → `#bb88a6` |
| `--context-student-bg` | `#edf1fe` → `#faecf4` | `#171d36` → `#281a23` |

Ölçümler (ΔE = OKLab × 100; CVD = Machado 2009, şiddet 1,0):

| Ölçüt | Açık eski → yeni | Koyu eski → yeni | Eşik (`tests/tokens.mjs`) |
|---|---|---|---|
| Markaya en yakın uzaklık (`action-primary`, `text-link`, `focus-ring`) | 2,8 → **20,6** | 2,3 → **13,4** | ≥ 12 |
| Aynı, renk körlüğünde en kötü | 0,9 → **17,0** | 0,4 → **12,6** | ≥ 8 |
| Hover/active dahil markaya en yakın | 2,8 → 19,0 (`primary-active`) | 2,3 → 13,4 | — (bilgi) |
| Diğer bağlamlara en yakın | 9,6 → 17,4 (kurum) | 6,7 → 12,7 (kurum) | ≥ 10 |
| Diğer bağlamlara, renk körlüğünde en kötü | 2,6 → 10,0 (koç, deutan) | 1,6 → 9,2 (koç, deutan) | ≥ 8 |
| Bilgi mavisine (`feedback-info`) | 4,8 → 22,3 | 3,5 → 15,5 | ≥ 10 |
| Kendi zemininde metin kontrastı | 5,06 → 8,07 | 7,09 → 5,69 | ≥ 4,5 |
| Yüzeye kontrast | 5,71 → 9,22 | 7,77 → 6,22 | ≥ 4,5 |

Ayrıntılı gerekçe ve elenen adaylar: [`GRAFIK_RENK_SISTEMI.md` §9a](./GRAFIK_RENK_SISTEMI.md#9a-öğrenci-bağlam-rengi-faz-121).

## 5. Ders renkleri

Ders renkleri yalnızca ders kimliği içindir; grafik serisi, durum veya marka anlamında kullanılmaz. Her ders işaretinde simge ve ad da vardır (`src/components/domain/subject.tsx`).

| Ders | Açık | Koyu | Not |
|---|---|---|---|
| Matematik | `#0369a1` | `#62b4ee` | **Faz 1.2'de değişti** (eskisi `#2f5fd0` / `#84a6ff`). Markaya ΔE 4,2 → 11,9 (açık) |
| Geometri | `#9b2fa8` | `#da8cf0` | **Faz 1.2'de değişti** (eskisi `#6b4ad6` / `#ae96ff`). Markaya ΔE 4,8 → 16,3 (açık) |
| Fizik | `#a64d00` | `#ff9d52` | Değişmedi |
| Kimya | `#08746a` | `#43c9b8` | Değişmedi |
| Biyoloji | `#2f7d32` | `#82cd73` | Değişmedi |
| Türkçe / Edebiyat | `#be2d6f` | `#f283b5` | Değişmedi |
| Tarih | `#a33f26` | `#f2917a` | Değişmedi |
| Coğrafya | `#6b6800` | `#cdc55c` | Değişmedi |
| Diğer / genel | `#5f6170` | `#a3a5b4` | Değişmedi |

ΔE değerleri OKLab uzaklığının 100 katıdır. Faz 1.1 raporundaki ΔE00 ile aynı ölçek değildir.

Bütün ders renkleri üç yüzeye karşı (yüzey, zemin, açık zemin) ≥ 4,5:1 sağlar. Açık temada en düşük değer 5,12 (Biyoloji), koyu temada 7,44'tür.

Ders rozetlerinin zemin ve yazı rengi `--sc` değişkeninden türetilir:
- `subject-tint` sınıfı rengin %12'sini zemin olarak kullanır.
- `subject-ink` sınıfı rengin %75'ini metin rengiyle karıştırır.

Bu karışımın kontrastını da `tests/tokens.mjs` OKLab üzerinden hesaplayıp denetler.

## 6. Tipografi

Yazı tipi Inter'dir (değişken ağırlık 100–900, `@fontsource-variable/inter` 5.3.1, SIL OFL 1.1). Faz 1.3'ten beri `next/font/local` ile yüklenir (`src/app/fonts.ts`): yalnızca Türkçe için gereken iki alt küme (latin ve latin-ext; ğ, ş, İ ikincisinde) kendi sunucumuzdan, içerik özetli adla ve her sayfada `<link rel="preload">` ile istenir. `--font-sans` bu iki ailenin CSS değişkenlerinden oluşur. Gerekçe: yavaş bağlantıda açılış sayfasının LCP'si (Faz 1.3 ölçümü). Tailwind'in standart adımlarına (`text-xs` 12 · `sm` 14 · `base` 16 · `lg` 18 · `xl` 20 · `2xl` 24 · `3xl` 30 · `4xl` 36 · `5xl` 48) ara adımlar eklendi. Önceden sayfalarda 403 tane keyfi değer (`text-[13px]` vb.) vardı; hepsi bu adımlara çevrildi ve artık keyfi değer kalmadı.

| Sınıf | Boyut | Kullanım |
|---|---|---|
| `text-micro` | 10 px | Avatar baş harfi, sayaç rozeti; yalnızca kısa etiket |
| `text-caption` | 11 px | Grafik ekseni, küçük rozet |
| `text-meta` | 13 px | Açıklama, ipucu, tablo hücresi, ikincil bilgi |
| `text-body` | 15 px | Okuma metni, kart başlığı |
| `text-lead` | 17 px | Açılış sayfası giriş paragrafı |
| `text-title` | 28 px | Kimlik doğrulama ve karşılama başlığı (sm ve üstü) |
| `text-hero` | 33,6 px | Açılış sayfası ana başlığı (telefon) |

Ara adımlar yalnızca boyut verir; satır yüksekliği ya üst öğeden gelir ya da `leading-*` ile belirlenir. Ortak bileşenler rolleri `TYPE` nesnesinden alır (`src/lib/typography.ts`):

| Rol | Sınıflar | Nerede |
|---|---|---|
| `pageTitle` | `text-xl sm:text-2xl font-semibold tracking-tight` | `PageHeader` |
| `authTitle` | `text-2xl sm:text-title font-semibold tracking-tight` | Giriş, kayıt, kurulum |
| `cardTitle` | `text-body font-semibold leading-snug` | `CardHeader`, `Section` |
| `dialogTitle` | `text-base font-semibold` | Modal ve çekmece |
| `description` | `text-meta leading-snug text-fg-muted` | Kart ve sayfa açıklaması |
| `bodySecondary` | `text-sm leading-relaxed text-fg-secondary` | Modal/çekmece açıklaması, boş durum |
| `label` | `text-sm font-medium` | Form etiketi |
| `hint` | `text-meta leading-snug text-fg-muted` | İpucu ve hata metni |

Sayılar `num` sınıfıyla yazılır (sabit genişlikli rakamlar).

## 7. Boşluk

Boşluklar Tailwind'in 4 px tabanlı ölçeğini izler (`gap-2` = 8 px, `p-4` = 16 px …). Ekran genişliğine göre değişen üç boşluk token'ı var:

| Sınıf | Telefon | ≥ 640 px | ≥ 1024 px | Kullanım |
|---|---|---|---|---|
| `px-page-x` | 16 | 24 | 32 | Panel içerik alanının yan boşluğu (`AppShell`) |
| `px-card` / `pb-card` | 16 | 20 | 20 | Kart içi boşluk (`CardHeader`, `CardBody`, `CardFooter`) |
| `px-dialog` / `pt-dialog` | 20 | 20 | 20 | Modal ve çekmece iç boşluğu |

İçerik genişlikleri:
- `max-w-page` (1240 px): panel içerik alanı.
- `max-w-site` (1200 px): herkese açık sayfalar.

## 8. Köşe yarıçapı ve gölge

| Rol | Sınıf | Değer |
|---|---|---|
| Grafik çubuğu | `rounded-bar` | 4 px |
| Onay kutusu | `rounded-checkbox` | 5 px |
| Kontrol (düğme, alan, menü öğesi) | `rounded-control` | 8 px |
| Açılır pencere, menü, seçim listesi, grafik ipucu | `rounded-popover` | 12 px |
| Kart, modal, bildirim | `rounded-card` | 16 px |
| Çekmece | `rounded-sheet` | 20 px |

Ham ölçek (`rounded-xs` 4 … `rounded-2xl` 20) sayfaya özgü öğeler için kullanılmaya devam eder: hap şeklindeki rozetler (`rounded-full`), plan gün hücreleri, mesaj balonları ve açılış sayfası kartları.

| Rol | Sınıf | Ham karşılık |
|---|---|---|
| Kart, dış çizgili düğme | `shadow-card` | `shadow-xs` |
| Bölümlü seçici ve sekmede seçili öğe | `shadow-selected` | `shadow-sm` |
| Grafik ipucu | `shadow-tooltip` | `shadow-md` |
| Menü, açılır pencere, bildirim | `shadow-popover` | `shadow-lg` |
| Modal, çekmece | `shadow-dialog` | `shadow-lg` |

Koyu temada gölgeler daha koyudur. Yükseltilmiş yüzey ayrıca bir ton açıktır (`bg-raised` `#1c1c23`).

## 9. Kontroller

| Sınıf | Yükseklik | Kullanım |
|---|---|---|
| `h-control-xs` | 28 px | Sıkı bölümlü seçici (`Segmented size="sm"`) |
| `h-control-sm` | 32 px | Küçük düğme, tablo içi eylem, küçük seçim kutusu, küçük sekme |
| `h-control-md` | 36 px | Varsayılan düğme ve simge düğmesi |
| `h-control-field` | 40 px | Giriş alanı, seçim kutusu, sekme listesi |
| `h-control-lg` | 44 px | Büyük düğme, telefonda birincil eylem (dokunma hedefi) |

Düğme boyutları (`src/components/ui/button.tsx`):

| Boyut | Sınıflar |
|---|---|
| `sm` | `h-control-sm px-2.5 text-meta rounded-control` |
| `md` | `h-control-md px-3.5 text-sm rounded-control` |
| `lg` | `h-control-lg px-5 text-body rounded-lg` |

Her düğme boyutu ayrıca `min-h-control-*` taşır. Böylece esnek bir kapta (`flex-1` + dikey sütun) yükseklik içeriğe çökmez. Faz 1.1'de koç ve kurum kayıt formundaki "Hesabı oluştur" düğmesi telefonda bu yüzden 20 px'e iniyordu. Simge düğmeleri `size-control-*` kullanır. Giriş alanları `h-control-field rounded-control` kullanır ve kenarları `border-line-strong` ile çizilir; bu kenar yüzeye karşı ≥ 3:1'dir.

## 10. Kart, modal ve çekmece standartları

**Kart** (`src/components/ui/card.tsx`):
- Kartın kendisi: `rounded-card border border-line-subtle bg-surface shadow-card`.
- Başlık (`CardHeader`): `px-card pt-4 pb-2`; başlık `TYPE.cardTitle`, açıklama `TYPE.description`.
- Gövde (`CardBody`): `px-card pb-card`.
- Alt kısım (`CardFooter`): `px-card py-3`, üstünde ince çizgi.
- Kart bileşeni kullanmadan aynı görünümü kopyalayan 47 yer ve kenarlıklı 14 panel `rounded-card` / `shadow-card` sınıflarına çevrildi.

**Modal** (`Dialog`):
- Genişlik: `max-w-dialog-sm` (384), `max-w-dialog-md` (512), `max-w-dialog-lg` (672).
- Görünüm: `rounded-card shadow-dialog`, iç boşluk `px-dialog pt-dialog`, başlık `TYPE.dialogTitle`, açıklama `TYPE.bodySecondary`.
- Kapat düğmesi `size-control-sm`.
- Arka plan `bg-overlay`: açık temada %45, koyu temada %65 siyah.

**Çekmece** (`Sheet`):
- Telefonda alttan açılır; köşeleri `rounded-t-sheet`.
- ≥ 768 px'te sağdan açılır; genişliği `md:w-sheet` (460 px), köşeleri `md:rounded-l-sheet`.
- Görünüm `shadow-dialog`, iç boşluk `px-dialog`.

**Açılır öğeler:**
- Menü, açılır pencere ve seçim listesi: `rounded-popover shadow-popover`.
- İpucu: `shadow-tooltip`.
- Bildirim: `rounded-card shadow-popover`.

## 11. Odak, üzerine gelme ve basılı durumlar

| Durum | Kural |
|---|---|
| Odak | Bütün odaklanabilir öğelerde `:focus-visible` → 2 px `--focus-ring` çizgisi, 2 px boşlukla (`--focus-ring-width`, `--focus-ring-offset`). Form alanları kendi halkasını çizer, boşluk 0'dır. Yapışkan başlık ve alt çubuk odaklanan öğeyi örtmez (`scroll-padding`, WCAG 2.4.11). |
| Üzerine gelme | Birincil `hover:bg-primary-hover`. İkincil `hover:bg-secondary-hover`. Dış çizgili ve hayalet düğmeler ile satırlar `hover:bg-subtle`. Tehlikeli eylem `hover:bg-danger-action-hover`. |
| Basılı | Birincil `active:bg-primary-active`. İkincil ve hayalet `active:bg-secondary-active`. Dış çizgili `active:bg-hover`. Tehlikeli eylem `active:bg-danger-action-active`. |
| Seçili | Seçili satır, kart ve bugün hücresi `bg-primary-subtle`. Bölümlü seçicide seçili öğe `bg-surface shadow-selected`. |
| Devre dışı | `disabled:opacity-50` ve `pointer-events-none`; renk değişmez. |
| Hareket | 120 / 200 / 320 ms; `prefers-reduced-motion` açıkken hareket kapanır. |

## 12. Denetim

`node tests/tokens.mjs` şunları denetler; biri bozulursa çıkış kodu 1 olur:

1. `tokens.css` açık ve koyu bloğunun, ayrıca arşivdeki B ve C paletlerinin aynı anahtarları tanımlaması.
2. Kaynakta (`src/**/*.tsx|ts`):
   - ham `#hex`, `rgb()` veya `hsl()` renk,
   - marka rengiyle `color-mix`,
   - eski grafik değişkeni (`--chart-N`),
   - keyfi yazı boyutu (`text-[…]`).

   İzin verilenler: Google logosu, palet karar kaydı verisi, `layout.tsx`'teki tarayıcı tema rengi.
3. `layout.tsx` `themeColor` değerinin `--bg-canvas` ile aynı olması.
4. WCAG kontrastı: 126 çift; ders rozetinin karışım rengi ve (Faz 1.2.1) geçmiş dönem çubuğunun üç yüzeye karşı 3:1'i de dahil.
5. Veri serileri: parlaklık bandı, doygunluk, komşu seriler arasında normal görmede ve renk körlüğünde ayrım.
6. Bağımsızlık:
   - seri ↔ marka ≥ 12,
   - seri ↔ ders ≥ 3,
   - seri ↔ durum ≥ 5,
   - ders ↔ marka ≥ 10,
   - ders ↔ bağlantı ≥ 8.
7. Faz 1.2.1:
   - Geçmiş dönem çubuğu ↔ 1. seri: ΔE ≥ 10, renk körlüğünde ≥ 8. Ayrıca geçmiş çubuk 1. seriden daha silik olmalı.
   - Öğrenci bağlamı ↔ marka (`action-primary`, `text-link`, `focus-ring`): ΔE ≥ 12, renk körlüğünde ≥ 8.
   - Öğrenci bağlamı ↔ koç/kurum/veli bağlamı: ΔE ≥ 10, renk körlüğünde ≥ 8.
   - Öğrenci bağlamı ↔ bilgi mavisi: ΔE ≥ 10.

`--md` seçeneği sonuçları tablo olarak verir.

## 13. Açık tasarım konuları

Ölçümlerle belgelenmiş ama değiştirilmemiş konular aşağıda. Karar ürün sahibinindir.

**Faz 1.3'te kapatılan iki konu** (eski satırlar tablodan çıkarıldı):

| Konu | Önceki durum | Faz 1.3 sonucu |
|---|---|---|
| Planlanan pay zemini (`chart-track`) | 1,37 / 1,45; "dekoratif zemin, değer yazılı" sayılmıştı. Bu yanlıştı: yükseklik planlanan görev sayısını gösteriyordu ve değer görünür değildi | Öneri A: `--chart-track-edge` kenarı üç yüzeye ≥ 3:1 (en düşük 3,40 / 3,47); iç zemin dekoratif, dolguyla ≥ 3:1; gelecek gün kesik kenar; altında görünür `4/6` (`GRAFIK_RENK_SISTEMI.md` §11a) |
| Sütun grafiğinde `93%` | Türkçe yazıma aykırı | `ColumnBars format="percent"` → `%93`; `tests/percent.cjs` 58 adreste denetler (§11b) |

**Faz 1.2.1'de kapatılan iki konu** (eski satırlar tablodan çıkarıldı):

| Konu | Faz 1.2 ölçümü | Faz 1.2.1 sonucu |
|---|---|---|
| Öğrenci bağlam rengi markaya çok yakın | ΔE 2,8 (açık) / 4,3 bağlantıya, 2,3 odak halkasına (koyu) | Böğürtlen rengi. Markaya 20,6 / 13,4; renk körlüğünde 17,0 / 12,6 (§4) |
| Geçmiş dönem çubukları (`chart-muted`) yüzeye karşı 3:1'in altında | 2,11 (açık) / 2,46 (koyu) | Nötr gri `#898989` / `#6d6d6d`. Yüzey 3,50 / 3,51; en düşük 3,27 (açık zemin, koyu yükseltilmiş yüzey) (`GRAFIK_RENK_SISTEMI.md` §2, §9) |

| Konu | Ölçüm | Neden değiştirilmedi | Öneri |
|---|---|---|---|
| Kurum bağlam rengi markaya yakın | 7,1 / 5,6 | Bağlam renkleri ürün kararıydı (Faz 1.0) ve yalnızca küçük işaretlerde kullanılıyor. Faz 1.2.1 kapsamı yalnızca öğrenci bağlamıydı | Kurum bağlamını ayrıca kaydırmak ya da bağlam işaretini renksiz (simge + ad) yapmak |
| Bilgi (info) mavisi markaya yakın | Dolgu 7,3 / 9,5; metin 6,3 / 4,7 | Bilgi kutuları her zaman simge ve başlıkla geliyor; durum renkleri değiştirilmedi | Bilgiyi camgöbeğine kaydırmak (ayrı karar) |
| Fizik ve Tarih ders renkleri birbirine yakın | ΔE 4,4 (Faz 1.0'dan beri) | Ders renkleri yalnızca Matematik/Geometri–marka çakışması için değiştirildi | Ders adı her zaman yazılı olduğu için düşük öncelik |
| Sayfaya özgü ham ölçek kullanımları | Açılış sayfası `rounded-2xl` kartlar, plan gün hücreleri, mesaj balonları, `Switch` başparmağı `bg-white`, bildirim genişliği `w-[380px]`, bugün kenarı `border-primary/50` | Görsel dili değiştirmemek için bilerek bırakıldı | İhtiyaç olursa rol token'ı eklenebilir |

## 14. Erken palet betiği ve hydration (Faz 1.2.1)

Kök layout `<head>` içinde küçük bir satır içi betik çalıştırır. Bu betik `?palet=a|b|c` önizlemesinde `data-palette` özniteliğini ilk boyamadan önce koyar. Betiğin metni `src/components/palette/boot-script.ts` dosyasındadır.

**Kural:** Bu dosya bilerek `"use client"` içermez.

Faz 1.2'de aynı dize, `"use client"` olan `preview.tsx` dosyasından alınıyordu. Bu yüzden sunucu bileşeni olan layout, düz metin yerine bir **istemci referansı** alıyordu. Sonuç:
- `<head>` içeriği layout'un JS parçalarına bağlı hale geldi.
- Parçalar hydration başladıktan sonra geldiğinde React `<head>` içinde bekledi, ardından yapısal uyuşmazlık (#418) verip tüm sayfayı istemcide yeniden çizdi.

Kök neden: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §13. Denetim: `tests/hydration.cjs`.

Faz 1.3'te aynı kurala uyan ikinci bir `<head>` betiği eklendi: `src/components/diagnostics/boot-script.ts` (`?tani=1` gerçek cihaz tanılama kaydı; parametre yoksa hiçbir şey yapmaz). `tests/hydration.cjs`'in statik denetimi ikisini de kapsar.

**Genel kural:** Sunucu bileşeni, `"use client"` modülünden yalnızca bileşen alır. Sabit, dize ya da yardımcı fonksiyon gerekiyorsa bunlar istemci işareti olmayan ayrı bir modülde tutulur. `tests/hydration.cjs` bunu derlenmiş HTML'de denetler: büyük harfli adla dışa aktarılan istemci referansları ve `<head>` betiğinde istemci modülü referansı. 1 KB'tan uzun betik metinleri React tarafından ayrı bir metin satırı (`"$<id>"` → `<id>:T…`) olarak gönderilir; bu düz metindir ve denetim bunu ayırt eder (Faz 1.3).

## 15. Pencereler ve etkileşim hızı (Faz 1.3)

Görsel değişiklik yoktur; bunlar bileşen kullanım kurallarıdır. Gerekçe ve ölçümler: [`TASARIM_KARARLARI.md`](./TASARIM_KARARLARI.md) §14.4.

| Konu | Kural |
|---|---|
| Odak dönüşü | `DialogContent` ve `SheetContent` kapanınca odağı açan öğeye verir (`ui/focus-return.ts`), pencere `Trigger` ile açılmasa da. Yeni pencere yazarken ayrıca bir şey yapmak gerekmez |
| Kaplama ve `<body>` | `DialogContent` ve `SheetContent` içinde `ModalOpenMark` bulunur. Kaplaması olmayan katmanlarda (Select, açılır menü, ipucu) kullanılmaz |
| Kaydırma kilidi değişkeni | `--removed-body-scroll-bar-size` `globals.css`'te `@property` ile **kalıtılmaz** kaydedildi. Bu değişkeni `<body>` dışındaki bir öğede okumayın |
| Ağır panel gövdesi | `SheetContent deferBody open={open}`: gövde bir sonraki karede çizilir, kapanırken donar; panel telefonda baştan 92dvh. Yalnızca içeriği paneli dolduran ağır formlarda (bugün: görev formu, görev ayrıntısı) |
| Listelerde satırlar | Görev satırı ve pano kartı `memo`'ludur. İşleyiciler kimliği sabit işlevlerdir: `onToggle(task)`, `onOpen(id)`. Satır içinde `() => …` yazmayın |
| Grafikler | Recharts bileşenleri `memo(…, sameChartProps)` ile sarılır; prop'ları veridir, işlev prop'u verilmez |
| Dokunuştan depo güncellemesi | Çok bileşeni etkileyen `dispatch` bir dokunuştan geliyorsa `startTransition` içinde çağrılır (görev işaretleme, "Geri al", görev formunu kaydetme). Bildirim (toast) da aynı geçişin içindedir: "Görevi aç" ancak görev depoya girince anlamlıdır |
| Basılan kontrol | Geçişle güncellenen bir kontrol sonucu kendisi hemen göstermelidir: `CompleteToggle` `useOptimistic` kullanır. Hedef durumu iyimser değerden değil prop'tan hesaplayın; yoksa hızlı çift dokunuş iki kez çevirir |
| Pencere açma ve kapama | Ağır panel geçişle açılır (`TaskFormHost.open`). Kapama geçiş **değildir**: `onOpenChange(false)` doğrudan çağrılır, panel aynı karede kapanır |
| Testlerde bekleme | Geçişle açılan ya da güncellenen arayüz tıklamayla aynı görevde hazır değildir. `locator.count()` ile hemen saymayın; `waitFor`, `expect` ya da `toHaveCount` ile bekleyin |
| Ölçüm | `tests/inp.cjs` (4× işlemci, 3 koşunun p75'i ≤ 200 ms; ayrıca "tam güncelleme" ≤ 1000 ms, yani geçişin ertelediği sayfa güncellemesi de ölçülür) ve `tests/modal.cjs` (davranış) |
