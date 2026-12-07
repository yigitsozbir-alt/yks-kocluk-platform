# YKS Koçluk Paneli — yigitkocluk.com

Kullanıcıyla **Türkçe** konuş. Sahibi: Yiğit (yönetici, kullanıcı adı `yigit`). Kısa, doğrudan; anlatım yerine iş.

## Ne bu proje
YKS koçluğu ve özel ders platformu. Tek dosyalık bir web uygulaması (`public/index.html`, ~280 KB: HTML + CSS + JS modülü bir arada) ve Firebase arka ucu.

- **Barındırma:** Netlify (site adı `yigitkocluk`, alan adı `yigitkocluk.com` — Natro'dan alındı, DNS Netlify'da: `dns1–4.p04.nsone.net`). Şu ana kadar Netlify Drop (sürükle-bırak) ile yayınlandı; sıradaki adım GitHub'a bağlamak (bkz. "Sıradaki işler").
- **Firebase projesi:** `yks-kocluk-5debc` (Spark / ücretsiz plan — kart yok, Cloud Functions ve Storage KULLANILAMAZ). Firestore konumu Avrupa.
- **Firebase SDK:** CDN'den `https://www.gstatic.com/firebasejs/12.0.0/...` (app, auth, firestore, app-check, ai).
- **Güvenlik kuralları:** `firestore.rules`. Değişince Firebase Konsolu → Firestore → Rules'a yapıştırılıp Publish edildi (ya da `firebase deploy --only firestore:rules`).

## Hesap ve roller
Firebase Auth e-posta/parola, ama kullanıcı sadece **kullanıcı adı** görür:
- Koç/yönetici: `<kullanıcıadı>@koc.ykskocluk.app`
- Öğrenci: `<kullanıcıadı>@ogrenci.ykskocluk.app`
- Yönetici = `yigit@koc.ykskocluk.app` VE `coaches/yigit.uid == auth.uid` (UID bağlı).
- Koç = `coaches/<id>` var, `active == true`, `uid == auth.uid`.
- Öğrenci = `students/<id>.uid == auth.uid` ve `frozen != true`.
- Yeni hesaplar ikincil bir Firebase app örneğiyle (`initializeApp(config, "sec-…")`) açılır ki yöneticinin oturumu düşmesin. Parola sıfırlama = konsoldan hesabı sil + paneldeki "Yeniden bağla" (yeni UID'i kayda yazar).

## Firestore koleksiyonları
- `config/main` — examDate, recaptchaKey (bot), aiModel, aiEnabled, aiCoaches
- `public/site` — ownerName, contactEmail (KVKK metni) — herkese açık
- `coaches/{id}` — name, uid, active, phone, promotedFrom
- `coachProfiles/{id}` — koçun vitrin taslağı (status pending/approved/rejected) → yönetici onaylayınca `publicCoaches/{id}`'e kopyalanır
- `publicCoaches/{id}` — herkese açık vitrin (name, photo dataURL, lessons, coaching, subjects, modes, city, bio, active)
- `students/{id}` — name, goal, uid, coachId, coachName, phone, coachPhone, callSlot{day,time,mode}, frozen, transfers[]
  - `weeks/{YYYY-MM-DD pazartesi}` — tasks[{id,day,subject,type,topic,qty,min}], coachNote (sadece koç yazar)
  - `logs/{hafta}` — tasks{id:{done,at,d,y}}, days{i:{energy,note}} (öğrenci yazar)
  - `calls/{hafta}` — haftalık görüşme done/note
  - `exams/{id}` — date, type TYT|AYT, name, nets[4], total
- `requests/{sid}` — koçun yeni öğrenci talebi (yönetici onayı; parola onaylanana dek burada durur)
- `lessonRequests/{id}` — hesapsız özel ders/koçluk talepleri (ad, telefon `05XXXXXXXXX`, kvkkAt zorunlu)
- `requestStatus/{id}` — misafirin takip linki için ad/telefonsuz durum kaydı (`get` herkese açık, list yok). Link: `#talep-<id>`
- `blocked/{telefon}` — engellenen numaralar
- `events/{id}` — koç takvimi (ders/görüşme/tanışma/diğer)
- `threads/{tid}` + `msgs/{id}` — mesajlar. tid: `c_<koç>` (yönetici↔koç), `sa_<öğr>` (öğrenci↔yönetici), `sc_<öğr>` (öğrenci↔koç). Fotoğraflar sıkıştırılmış dataURL olarak mesajın içinde (Storage yok).
- `pool/{id}` + `answers/{id}` — koçlar arası soru havuzu

## Özellikler (hepsi index.html içinde)
Giriş (öğrenci/koç) · herkese açık özel ders vitrini + koç profil penceresi + talep formu + zorunlu KVKK okuma/onay + misafir talep takibi · koç ana ekranı (öğrenci kartları) · yönetici: genel bakış, koçlar, onaylar (öğrenci, vitrin), öğrenci aktarma, koçluğa terfi, dondurma, engelli numaralar, yedek al (JSON), KVKK ayarları · haftalık program + tik + D/Y net + gün sonu enerji/not · haftalık özet · denemeler + net grafiği (üst 120) · Puan & Sıralama (2026 katsayıları; ÖSYM 2023–2026 yığınsal dağılımlarıyla sıralama; TYT/AYT deneme seçici; sadece MEB motoru linki) · mesajlar + fotoğraf · soru havuzu · özel ders talepleri/onay/WhatsApp linkleri · takvim · haftalık görüşme · yardım botu (öğrenci) ve koç asistanı + vitrin tanıtımı yazdırma (Firebase AI Logic, Gemini ücretsiz katman, model otomatik seçilir; öğrenci adı gönderilmez).

## Anahtarlar (gizli değil, istemci tarafı)
- firebaseConfig: index.html'in başında.
- App Check: Fraud Defense (reCAPTCHA Enterprise) site anahtarı `6LepKgIuAAAAAI4lrw0N5ceW_De3ym7wPJJE1r8g` (`APP_CHECK_KEY`). Firestore için Enforce henüz yapılmadıysa: App Check → APIs → Cloud Firestore'da doğrulanmış oran ~%100 ise Enforce. **Authentication'ı enforce etme.**

## Kurallar / dikkat
- Spark planında kal: kart gerektiren hiçbir şey (Cloud Functions, Storage, Blaze) önerme; sunucu kodu gerekirse **Netlify Functions**.
- Kullanıcıların çoğu reşit değil: KVKK, veli onayı, kişisel veriyi yapay zekâya göndermeme kuralları korunmalı.
- Her değişiklikte kullanıcıya: (1) kurallar değiştiyse önce Rules → Publish, (2) sonra siteyi yayınla.
- index.html'de innerHTML'e giden her kullanıcı metni `esc()` ile kaçırılıyor — bunu koru.
- Puan/sıralama verileri `const YKS = {...}` bloğunda; her yıl sınav sonrası güncellenmeli.

## Sıradaki işler (konuşulan, yapılmayan)
1. **GitHub'a geçiş:** bu klasörü bir repoya koy, Netlify sitesini repoya bağla (publish dir `public`). Böylece Netlify Functions çalışır.
2. **PWA + bildirimler:** manifest, service worker, "Uygulamayı yükle" rehberi; FCM web push (Netlify Function + Firebase service account ile gönderim). iPhone'da Ana Ekrana Ekle şart. Olaylar: yeni mesaj, yeni talep, havuz, görüşme hatırlatma (zamanlanmış fonksiyon).
3. Bildirim kanalı kararı: WhatsApp Cloud API (ayrı hat + Meta'ya kart; Türkiye utility ~0,0009$/mesaj; genel amaçlı AI bot yasak, işletme SSS botu serbest) ya da Telegram (ücretsiz).
4. Sonra: Google Play (TWA, 25$, 12 test kullanıcısı × 14 gün), gerekirse App Store.
5. Ödemeler: şimdilik koç IBAN + "ödendi/bekliyor" takibi önerildi; şirket/iyzico sonra (muhasebeciye danışılacak).
