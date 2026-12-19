# Proje tasarım kuralları (yeni site)

Bu dosya `.claude/rules/` altında durur. Claude Code onu her oturumun başında proje yönergesi olarak yükler.

Kapsam: `prototype/` altındaki yeni site. Eski uygulama (kökteki `public/index.html`, `eski/`, `firestore.rules`) bu kuralların ve `frontend-design` skill'inin kapsamı dışındadır; ona dokunulmaz.

## 1. Kurallar

1. Mevcut tasarım sistemi tek doğruluk kaynağıdır.
2. Aşağıdakiler izinsiz değiştirilemez:
   - mevcut renkler, Inter tipografisi ve Indigo vurgu rengi;
   - spacing, radius, shadow ve bileşen tokenları.

   Yeni renk, yazı tipi, token veya bileşen varyantı eklemek de onay ister.
3. Mor/pembe ağırlıklı gradyan, neon, gereksiz animasyon ve genel "AI SaaS" görünümü yasaktır. Mevcut bağlam renkleri (ör. `--context-student`) bu maddenin konusu değildir; tokenlar olduğu gibi korunur.
4. Her ekran aynı kart düzeninin kopyası olamaz.
   - İçeriğe göre liste, tablo, bölüm, kart veya tek satırlık özet seçilir.
   - Bu farklılaşma mevcut bileşen ve tokenlarla yapılır.
5. Tasarım, ilgili kullanıcının gerçek iş akışına göre şekillenir. Önce şu soru yanıtlanır: "Bu kişi bu ekrana ne yapmak için geliyor?"
6. Öğrenci, koç, veli ve kurum panellerinin farklı ihtiyaçları korunur; bir panelin düzeni ötekine kopyalanmaz.
7. Türkçe arayüz metinleri doğal, anlaşılır ve kısadır.
   - Düğme, basınca ne olacağını söyler: "Tamam" değil, "Programı ata".
   - Aynı eylem her ekranda aynı adı taşır.
8. Sahte istatistik, sahte başarı hikâyesi, sahte yorum ya da gerçekmiş gibi gösterilen demo verisi üretilmez.
   - Prototip verisi sentetiktir ve öyle etiketlenir.
   - "Örnek veri" ve önizleme uyarıları kaldırılmaz.
9. Gereksiz ikon, rozet, gradyan, dekorasyon ve animasyon eklenmez.
   - Hareket yalnızca kullanıcının eylemine yanıt verir ve neyin değiştiğini gösterir.
   - `prefers-reduced-motion` ayarına uyulur.
10. Mobil deneyim masaüstünün küçültülmüş kopyası değildir.
    - Öncelik, yoğunluk ve gezinme telefon için ayrıca düşünülür.
    - Yatay taşma olmaz.
    - Dokunma hedefleri tasarım sistemindeki ölçülere uyar; telefonda birincil eylem `h-control-lg` (44 px) olur.
11. Erişilebilirlik (hedef WCAG 2.2 AA), performans ve tutarlı etkileşimler görsel estetik kadar önemlidir.
12. Mevcut işlevler korunur. Görsel bir iyileştirme hiçbir işlevi kaldıramaz, gizleyemez ya da bulunmasını zorlaştıramaz.

## 2. Tasarım sistemi nerede

| Konu | Kaynak |
|---|---|
| Renk, gölge, boşluk, ders ve grafik renkleri (açık ve koyu tema) | `prototype/src/styles/tokens.css` |
| Tailwind eşlemesi, köşe yarıçapları, `--font-sans` | `prototype/src/app/globals.css` |
| Inter (yerel dosya, iki alt küme) | `prototype/src/app/fonts.ts` |
| Bileşenler | `prototype/src/components/ui/` |
| Kararlar | `prototype/TASARIM_SISTEMI.md` (Faz 1.2'de donduruldu), `prototype/TASARIM_KARARLARI.md`, `prototype/GRAFIK_RENK_SISTEMI.md` |

- Indigo vurgu `--action-primary` tokenıdır: açık temada `#4c51d6`, koyu temada `#5a5fe8`.
- Ekran kodunda sabit renk kodu yazılmaz. Anlamsal sınıflar kullanılır: `bg-surface`, `text-fg-muted`, `border-line-subtle` vb.

## 3. frontend-design skill'i

Skill'in yeri `.claude/skills/frontend-design/`. Bu, Anthropic'in resmî skill'idir ve dosyaları değiştirilmez. Projeye özgü her şey bu dosyadadır.

**Ne zaman kullanılır**
- Yeni ekran, mevcut ekranın görsel iyileştirilmesi, bileşen tasarımı ve arayüz incelemesi.
- Elle çağırmak için: `/frontend-design`.

**Ne zaman kullanılmaz**
- Salt backend, veri modeli, güvenlik, izin ve gizlilik mantığı.
- Akademik hesaplama (net, puan, sıralama).

**Öncelik sırası**
1. Kullanıcının o anki açık talimatı.
2. Bu dosya ve mevcut tasarım sistemi.
3. Skill'in genel önerileri.

Skill'in kendisi de şunu söyler: brief görsel yönü belirlemişse ona aynen uyulur. Bu projede görsel yönü tasarım sistemi belirler.

**Skill önerileri ve bu projedeki karşılıkları**

- **Öneri:** Palet, yazı tipi ve düzende cesur, özgün seçimler yap; estetik risk al.
  **Burada:** Palet ve yazı tipi sabittir.
  - Özgünlük, kullanıcının iş akışına uyan bilgi düzeninde, hiyerarşide ve metinde aranır.
  - Estetik risk yalnızca ana sayfa gibi tanıtım alanlarında ve onayla alınır.
- **Öneri:** Önce 4–6 renkli palet ve yazı tipi rolleriyle küçük bir token sistemi kur.
  **Burada:** Yeni token kurulmaz. Plan adımında kullanılacak mevcut tokenlar ve bileşenler listelenir.
- **Öneri:** Her projede başvurulan varsayılan yazı ailelerini seçme.
  **Burada:** Inter bu projenin onaylı yazı tipidir. Ölçek ve ağırlıklar mevcut tokenlardan gelir.
- **Öneri:** Tek yarıçap ve aynı gölgeyle dizilmiş özdeş kartlar şablon izidir.
  **Burada:** Yarıçap ve gölge tokenları değişmez. Şablon görünümü, içeriğe uygun bileşen seçimiyle önlenir.
- **Öneri:** Şablon süslerinden kaçın: BÜYÜK HARFLİ üst etiket, "·" ile bağlanmış meta satırı, düğme metninin sonuna "→".
  **Burada:**
  - Yeni ekranlarda kaçınılır.
  - Mevcut ekranlardakiler yalnızca inceleme bulgusu olarak raporlanır; onaysız toplu değiştirilmez.
- **Öneri:** Metni ve yer tutucu içeriği kendin üret.
  **Burada:**
  - Yalnızca sentetik olduğu belli ve gerçek bir kişiyi ya da kurumu taklit etmeyen içerik yazılır.
  - Sahte sayı ve yorum yazılmaz.
- **Öneri:** Denediklerini not al.
  **Burada:** Notlar oturumun geçici klasörüne yazılır; proje belgelerine yalnızca istenirse.

Şu öneriler projeyle uyumludur ve aynen uygulanır:
- hareketi az ve eyleme bağlı kullanmak;
- metin yazımı;
- boş ve hata durumlarında yön göstermek;
- erişilebilirlik tabanı;
- ekran görüntüsüyle öz eleştiri.

## 4. Tasarım değişikliği süreci

1. Mevcut ekranı incele: kod ve çalışan önizleme, 390 px ve 1440 px, açık ve koyu tema.
2. Mevcut tasarım sistemini belirle: kullanılan tokenlar ve bileşenler.
3. Kullanıcı ihtiyacını tanımla: hangi rol, hangi iş, ne sıklıkla.
4. Tasarım önerisini hazırla: değişecek dosyalar, düzen, gerekçe.
5. Mevcut sisteme uyumunu kontrol et: bu kurallar, erişilebilirlik, performans, mevcut işlevler.
6. Kodu yalnızca onaylanmış bir uygulama görevinde yaz.

## 5. Skill kaynağı ve güncelleme

- **Kaynak:** github.com/anthropics/skills, `skills/frontend-design`, commit `c82f95bc9d46711013adb11f692bcd915f559ce0` (2026-12-04).
- **Lisans:** Apache 2.0 (skill klasöründeki `LICENSE.txt`).
- **Birebir kopya:** Kurulu dosyalar upstream ile aynıdır. Git blob değerleri: `SKILL.md` a5333457…, `LICENSE.txt` f433b1a5….
- **Güncelleme:**
  1. Yeni sürümü aynı yoldan al.
  2. Farkı incele.
  3. Skill dosyalarını değiştirmeden kopyala.
  4. 3. bölümdeki karşılıkları gözden geçir.
