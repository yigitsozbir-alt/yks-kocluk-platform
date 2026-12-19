// Yayın öncesi kabul için "gerçek koç kullanımına benzeyen" örnek PDF'ler (SENTETİK; gerçek kişi, kurum ya da yayın yoktur).
//   koc-izgara.pdf     Excel'deki gün sütunlu ızgaranın yatay A4 çıktısı (başlık, öğrenci satırı, kısaltmalar, MOLA, not satırı).
//   koc-word-tablo.pdf Word'de yazılmış belge: başlık, giriş paragrafı, tablo, altında madde işaretli genel notlar.
// Çalıştırma: NODE_PATH=$(npm root -g) node tests/fixtures/odev/olustur-gercekci.cjs
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const dir = __dirname;
const css = `body{font:11px/1.35 Arial, sans-serif;margin:24px;color:#111}h1{font-size:16px;margin:0 0 4px}p{margin:4px 0}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #777;padding:4px 6px;text-align:left;vertical-align:top}th{background:#ddd}`;

const izgara = `<!doctype html><meta charset="utf-8"><style>${css} @page{size:A4 landscape}</style>
<h1>HAFTALIK ÇALIŞMA PROGRAMI (örnek veri)</h1>
<p>Öğrenci: Örnek Öğrenci — Hafta: 14–20 Aralık 2026</p>
<table><thead><tr><th></th><th>PAZARTESİ<br>14.12</th><th>SALI<br>15.12</th><th>ÇARŞAMBA<br>16.12</th><th>PERŞEMBE<br>17.12</th><th>CUMA<br>18.12</th><th>CUMARTESİ<br>19.12</th><th>PAZAR<br>20.12</th></tr></thead><tbody>
<tr><td>1. Blok</td><td>MAT – Türev 40 soru</td><td>FİZ – Elektrik konu anlatımı</td><td>KİM – Mol 30 soru</td><td>MAT – İntegral 35 soru</td><td>BİYO – Hücre</td><td>TYT DENEME</td><td>Deneme analizi</td></tr>
<tr><td>2. Blok</td><td>Paragraf 20 soru</td><td>GEO – Üçgenler 25 soru</td><td></td><td>TARİH – İnkılaplar</td><td>COĞ – İklim 20 soru</td><td></td><td>Tekrar: Türev</td></tr>
<tr><td>3. Blok</td><td></td><td>MOLA</td><td>Fizik – Optik 15 soru</td><td></td><td></td><td></td><td></td></tr>
</tbody></table>
<p>Not: Her gün 20 paragraf ve 10 problem çözülecek. Pazar günü yanlış analizi yapılacak.</p>`;

const word = `<!doctype html><meta charset="utf-8"><style>${css} body{font-size:12px;margin:48px} ul{margin:6px 0 0 18px;padding:0}</style>
<h1>Haftalık Çalışma Planı (örnek veri)</h1>
<p>Bu hafta ağırlık sayısal derslerde. Programdaki soru sayıları en az hedeftir; süreleri aşma.</p>
<table><thead><tr><th>Gün</th><th>Ders</th><th>Konu</th><th>Soru</th><th>Süre</th></tr></thead><tbody>
<tr><td>Pazartesi</td><td>Matematik</td><td>Logaritma</td><td>30</td><td>50 dk</td></tr>
<tr><td>Pazartesi</td><td>Türkçe</td><td>Paragraf</td><td>20</td><td>30 dk</td></tr>
<tr><td>Salı</td><td>Fizik</td><td>Dalgalar</td><td>20</td><td>45 dk</td></tr>
<tr><td>Çarşamba</td><td>Kimya</td><td>Gazlar</td><td>25</td><td>40 dk</td></tr>
<tr><td>Perşembe</td><td>Geometri</td><td>Dörtgenler</td><td>20</td><td>40 dk</td></tr>
<tr><td>Cuma</td><td>Biyoloji</td><td>Kalıtım</td><td>20</td><td>40 dk</td></tr>
</tbody></table>
<p><b>Genel notlar</b></p>
<ul><li>Her gün 20 dakika kelime çalış.</li><li>Yanlış defterini cuma akşamı getir.</li><li>Pazar günü dinlen.</li></ul>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, html, landscape] of [
    ["koc-izgara.pdf", izgara, true],
    ["koc-word-tablo.pdf", word, false],
  ]) {
    await page.setContent(html);
    fs.writeFileSync(path.join(dir, name), await page.pdf({ format: "A4", landscape, printBackground: true }));
  }
  await browser.close();
  console.log("Yazıldı: koc-izgara.pdf, koc-word-tablo.pdf");
})();
