// Ödev/program yükleme testleri için örnek dosyalar (sentetik; gerçek kişi, kurum ya da yayın yoktur).
// Üretir: CSV (UTF-8 BOM ";", Windows-1254 ",", UTF-8 ",", ";", sekme, belirsiz sütun, kapanmayan tırnak),
// PDF (tablo, gün sütunlu, liste, çok sayfalı, taranmış, sahte), sahte .xls, .xlsx adlı resim.
// XLSX örnekleri ayrı betikle (olustur-xlsx.py, openpyxl) üretilir; çıktıları bu klasördedir.
// Çalıştırma: NODE_PATH=$(npm root -g) node tests/fixtures/odev/olustur.cjs
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const dir = __dirname;
const w = (name, data) => fs.writeFileSync(path.join(dir, name), data);

// 1) Satır düzeni, ";" ayıraç, UTF-8 BOM. Gün aşağı doğru dolar (Fizik → Pazartesi). Bilinçli sorunlu satırlar:
//    Felsefe (listede yok), "çok" (soru sayısı değil). "2" süre → 2 saat. "2 test" → açıklamaya.
const csv1 = [
  "Haftalık program (örnek veri)",
  "Gün;Ders;Tür;Konu;Kaynak;Soru sayısı;Süre",
  "Pazartesi;Matematik;Soru çözümü;Türev — temel kurallar;Örnek Yayın A;40;60 dk",
  ";Fizik;Konu çalışması;Elektrik ve manyetizma;;;1,5 saat",
  "Salı;TYT Türkçe;;Paragraf;;25 soru;",
  "Çarşamba;Felsefe;Konu;Bilgi felsefesi;;;45",
  "Perşembe;Kimya;Tekrar;Mol kavramı;;2 test;40",
  "Cuma;Deneme;;TYT genel deneme;;;165",
  "Cumartesi;Biyoloji;Soru;Hücre;;çok;50",
  "Pazar;Coğrafya;Konu;İklim tipleri;;;2",
].join("\r\n");
w("program-satir.csv", Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(csv1, "utf8")]));

// 2) Tarih sütunlu, "," ayıraç, tırnaklı alan, Windows-1254 (eski Türkçe Excel'in "CSV" çıktısı).
const csv2 = ["Tarih,Ders,Konu,Soru,Süre (dk)", '15.12.2026,Geometri,"Üçgenler, açıortay",30,50', "16.12.2026,Tarih,İnkılap tarihi,,40", "17.12.2026,Biyoloji,Sinir sistemi,20,45"].join("\r\n");
const cp1254 = { "Ç": 0xc7, "ç": 0xe7, "Ğ": 0xd0, "ğ": 0xf0, "İ": 0xdd, "ı": 0xfd, "Ö": 0xd6, "ö": 0xf6, "Ş": 0xde, "ş": 0xfe, "Ü": 0xdc, "ü": 0xfc };
w("program-1254.csv", Buffer.from([...csv2].map((ch) => cp1254[ch] ?? ch.charCodeAt(0))));

// 2b) Virgüllü CSV: UTF-8 (BOM yok), LF satır sonu, tırnak içinde virgül ve çift tırnak, eksik ve fazla sütun.
const csv3 = [
  "Gün,Ders,Tür,Konu,Soru sayısı,Süre (dk),Açıklama",
  'Pazartesi,Matematik,Soru,"Fonksiyonlar, bileşke",30,50,"Hocanın ""kırmızı"" kitabı"',
  "Salı,Fizik,Konu,Dalgalar,,45,,fazla sütun",
  "Çarşamba,Kimya,Tekrar,Gazlar",
  "",
  "Perşembe,Biyoloji,Soru,Kalıtım,20,40,",
].join("\n");
w("virgul.csv", Buffer.from(csv3, "utf8"));

// 2c) Noktalı virgüllü CSV: BOM yok, CRLF, başlık 3. satırda (üstte başlık metni ve boş satır).
const csv4 = ["Örnek veri — haftalık program", "", "Tarih;Ders;Konu;Soru;Süre", "15.12.2026;Türkçe;Sözcükte anlam;30;40 dk", "16.12.2026;Tarih;Kurtuluş Savaşı;;35 dk", "17.12.2026;Coğrafya;Harita bilgisi;15;30 dk"].join("\r\n");
w("noktali-virgul.csv", Buffer.from(csv4, "utf8"));

// 2d) Sekmeyle ayrılmış, eski Mac satır sonu (yalnızca CR).
const csv5 = ["Gün\tDers\tKonu\tSoru sayısı\tSüre", "Pazartesi\tGeometri\tDörtgenler\t20\t40 dk", "Salı\tMatematik\tPermütasyon\t25\t45 dk"].join("\r");
w("sekme.csv", Buffer.from(csv5, "utf8"));

// 2e) İki sütun aynı alana eşleşiyor (Ders ve Branş): koç seçene kadar ders okunmaz.
const csv6 = ["Gün;Ders;Branş;Konu;Soru sayısı;Süre", "Pazartesi;Matematik;Sayısal;Türev;30;45 dk", "Salı;Fizik;Sayısal;Optik;20;40 dk"].join("\r\n");
w("belirsiz-sutun.csv", Buffer.from(csv6, "utf8"));

// 2f) Kapanmayan tırnak (4. satır): dosyanın geri kalanı yanlış okunacağı için hiç okunmaz.
const csv7 = ["Gün;Ders;Konu;Süre", "Pazartesi;Matematik;Türev;40 dk", "Salı;Fizik;Optik;40 dk", 'Çarşamba;Kimya;"Gazlar;40 dk', "Perşembe;Biyoloji;Hücre;40 dk"].join("\r\n");
w("kapanmayan-tirnak.csv", Buffer.from(csv7, "utf8"));

// 2g) Uzantısı .pdf olan metin dosyası: imza tutmuyor, okunmaz.
w("sahte.pdf", Buffer.from("Bu bir PDF değil; yalnızca metin.\n", "utf8"));

// 3) Eski Excel (.xls) imzası: okunmaz, "xlsx olarak kaydet" yönlendirmesi gösterilir.
w("eski.xls", Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), Buffer.alloc(504)]));

const css = `body{font:12px/1.35 Arial, sans-serif;margin:24px;color:#111}h1{font-size:16px;margin:0 0 10px}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #888;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}`;

const tablo = `<!doctype html><meta charset="utf-8"><style>${css} td.konu{width:170px}</style>
<h1>Haftalık çalışma programı — örnek veri</h1>
<table><thead><tr><th>Gün</th><th>Ders</th><th>Konu</th><th>Soru</th><th>Süre</th><th>Not</th></tr></thead><tbody>
<tr><td rowspan="2">Pazartesi</td><td>Matematik</td><td class="konu">Limit ve süreklilik: tanım, sağdan ve soldan limit</td><td>40</td><td>60 dk</td><td>Yanlışları işaretle</td></tr>
<tr><td>Fizik</td><td class="konu">Elektrik</td><td></td><td>45 dk</td><td></td></tr>
<tr><td>Salı</td><td>Kimya</td><td class="konu">Asitler ve bazlar</td><td>30</td><td>50 dk</td><td></td></tr>
<tr><td>Çarşamba</td><td>Türkçe</td><td class="konu">Paragraf</td><td>25</td><td>40 dk</td><td></td></tr>
${Array.from({ length: 34 }, (_, i) => `<tr><td>Perşembe</td><td>Biyoloji</td><td class="konu">Hücre bölünmesi ${i + 1}</td><td>10</td><td>20 dk</td><td></td></tr>`).join("\n")}
<tr><td>Cuma</td><td>Coğrafya</td><td class="konu">İklim tipleri</td><td></td><td>30 dk</td><td></td></tr>
</tbody></table>`;

const gunler = `<!doctype html><meta charset="utf-8"><style>${css} @page{size:A4 landscape}</style>
<h1>Haftalık program — örnek veri</h1>
<table><thead><tr><th>Saat</th><th>Pazartesi</th><th>Salı</th><th>Çarşamba</th><th>Perşembe</th><th>Cuma</th><th>Cumartesi</th><th>Pazar</th></tr></thead><tbody>
<tr><td>09:00-10:30</td><td>Matematik - Türev 40 soru</td><td>Fizik elektrik konu anlatımı</td><td>Kimya mol tekrar</td><td>Matematik integral 30 soru</td><td>Biyoloji hücre</td><td>TYT Deneme</td><td></td></tr>
<tr><td>11:00-12:00</td><td>Türkçe paragraf 25 soru</td><td>Geometri üçgenler<br>açıortay teoremi</td><td></td><td>Tarih inkılaplar</td><td>Coğrafya iklim</td><td></td><td>Kimya organik 20 soru</td></tr>
</tbody></table>`;

const liste = `<!doctype html><meta charset="utf-8"><style>body{font:13px/1.5 Arial, sans-serif;margin:32px}p{margin:2px 0}h2{font-size:14px;margin:14px 0 4px}</style>
<h1 style="font-size:16px">Haftalık plan (örnek veri)</h1>
<h2>Pazartesi</h2><p>Matematik - Türev 40 soru, 60 dk</p><p>Fizik: Elektrik tekrar 45 dk</p>
<h2>Salı</h2><p>Kimya - Mol kavramı 30 soru</p><p>Haftaya kadar yanlış defterini tamamla.</p>
<h2>Çarşamba</h2><p>TYT Deneme 165 dk</p>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, html, landscape] of [
    ["program-tablo.pdf", tablo, false],
    ["program-gunler.pdf", gunler, true],
    ["program-liste.pdf", liste, false],
  ]) {
    await page.setContent(html);
    w(name, await page.pdf({ format: "A4", landscape, printBackground: true }));
  }
  // Çok sayfalı PDF: her sayfada yinelenen üst bilgi ve "Sayfa N / M" alt bilgisi, sayfa başında yinelenen tablo başlığı,
  // arada boş bir sayfa. Üst ve alt bilgi görev sayılmaz; boş sayfa için uyarı verilir.
  const cokRows = Array.from({ length: 60 }, (_, i) => {
    const days = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
    const subj = ["Matematik", "Fizik", "Kimya", "Biyoloji", "Türkçe", "Geometri"];
    return `<tr><td>${days[Math.floor(i / 9) % 7]}</td><td>${subj[i % 6]}</td><td>Örnek başlık ${i + 1}</td><td>${10 + (i % 20)}</td><td>${30 + (i % 4) * 5} dk</td></tr>`;
  });
  const cok = `<!doctype html><meta charset="utf-8"><style>${css} thead{display:table-header-group} tr{break-inside:avoid}</style>
<table><thead><tr><th>Gün</th><th>Ders</th><th>Konu</th><th>Soru</th><th>Süre</th></tr></thead><tbody>
${cokRows.slice(0, 30).join("\n")}
</tbody></table>
<div style="break-before:page"></div><div style="break-before:page"></div>
<table><thead><tr><th>Gün</th><th>Ders</th><th>Konu</th><th>Soru</th><th>Süre</th></tr></thead><tbody>
${cokRows.slice(30).join("\n")}
</tbody></table>`;
  await page.setContent(cok);
  w(
    "cok-sayfa.pdf",
    await page.pdf({
      format: "A5",
      displayHeaderFooter: true,
      margin: { top: "60px", bottom: "60px", left: "30px", right: "30px" },
      headerTemplate: `<div style="font-size:9px;width:100%;text-align:center">Haftalık program — örnek veri</div>`,
      footerTemplate: `<div style="font-size:9px;width:100%;text-align:center">Sayfa <span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
    }),
  );
  // 4) Taranmış PDF: yalnızca resim, metin katmanı yok.
  await page.setContent(`<canvas id="c" width="800" height="200"></canvas><script>const x=document.getElementById("c").getContext("2d");x.font="28px Arial";x.fillText("Pazartesi  Matematik  Türev  40 soru",20,80);</script>`);
  const png = await page.locator("#c").screenshot();
  await page.setContent(`<img src="data:image/png;base64,${png.toString("base64")}" style="width:600px">`);
  w("taranmis.pdf", await page.pdf({ format: "A4" }));
  // Karışık PDF: 1. sayfa metinli tablo, 2. sayfa yalnızca resim (taranmış sayfa). Metinli sayfa okunur, diğeri için uyarı.
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style>
<table><thead><tr><th>Gün</th><th>Ders</th><th>Konu</th><th>Soru</th><th>Süre</th></tr></thead><tbody>
<tr><td>Pazartesi</td><td>Matematik</td><td>Olasılık</td><td>20</td><td>40 dk</td></tr>
<tr><td>Salı</td><td>Fizik</td><td>Basınç</td><td>15</td><td>35 dk</td></tr></tbody></table>
<div style="break-before:page"><img src="data:image/png;base64,${png.toString("base64")}" style="width:600px"></div>`);
  w("karisik.pdf", await page.pdf({ format: "A4" }));
  // Resim dosyası .xlsx adıyla: içerik imzası resim olduğu için okunmaz (uzantıya güvenilmez).
  w("resim.xlsx", png);
  await browser.close();
  console.log("Örnek dosyalar yazıldı:", fs.readdirSync(dir).join(", "));
})();
