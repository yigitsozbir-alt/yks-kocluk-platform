# Yayın öncesi kabul için "gerçek koç kullanımına benzeyen" örnek dosyalar (SENTETİK; gerçek kişi, kurum ya da yayın yoktur).
# Koçların sık kullandığı biçimleri taklit eder: büyük harfli başlıklar, ders kısaltmaları, başlık ve not satırları,
# boş ayraç satırları, TOPLAM satırı, Google E-Tablolar ve Türkçe Excel CSV çıktıları.
# Üretir: koc-haftalik-izgara.xlsx, koc-liste.xlsx, koc-google-sheets.csv, koc-excel-tr.csv
# PDF'ler ayrı betikle: olustur-gercekci.cjs
# Çalıştırma: python3 -I tests/fixtures/odev/olustur-gercekci.py  (openpyxl 3.1)
import os
import sys

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

DIR = os.path.dirname(os.path.abspath(sys.argv[0]))
GRI = PatternFill("solid", fgColor="DDDDDD")

# 1) Gün sütunlu haftalık ızgara: başlık ve öğrenci satırı, gün adları BÜYÜK HARF, altında tarih (gg.aa),
#    ilk sütun "Blok", hücrede "DERS – konu N soru" ve ders kısaltmaları, MOLA hücresi, altta genel not satırı.
wb = Workbook()
ws = wb.active
ws.title = "Program"
ws.append(["HAFTALIK ÇALIŞMA PROGRAMI (örnek veri)"])
ws.merge_cells("A1:H1")
ws.append(["Öğrenci: Örnek Öğrenci — Hafta: 14–20 Aralık 2026"])
ws.merge_cells("A2:H2")
ws.append([])
ws.append(["", "PAZARTESİ\n14.12", "SALI\n15.12", "ÇARŞAMBA\n16.12", "PERŞEMBE\n17.12", "CUMA\n18.12", "CUMARTESİ\n19.12", "PAZAR\n20.12"])
ws.append(["1. Blok", "MAT – Türev 40 soru", "FİZ – Elektrik konu anlatımı", "KİM – Mol 30 soru", "MAT – İntegral 35 soru", "BİYO – Hücre", "TYT DENEME", "Deneme analizi"])
ws.append(["2. Blok", "Paragraf 20 soru", "GEO – Üçgenler 25 soru", "", "TARİH – İnkılaplar", "COĞ – İklim 20 soru", "", "Tekrar: Türev"])
ws.append(["3. Blok", "", "MOLA", "Fizik – Optik 15 soru", "", "", "", ""])
ws.append(["Not: Her gün 20 paragraf ve 10 problem çözülecek. Pazar günü yanlış analizi yapılacak."])
ws.merge_cells("A8:H8")
for row in ws.iter_rows(min_row=4, max_row=7):
    for c in row:
        c.alignment = Alignment(wrap_text=True, vertical="top")
for c in ws[4]:
    c.font = Font(bold=True)
    c.fill = GRI
ws["A1"].font = Font(bold=True, size=14)
ws.column_dimensions["A"].width = 10
for col in "BCDEFGH":
    ws.column_dimensions[col].width = 22
wb.save(os.path.join(DIR, "koc-haftalik-izgara.xlsx"))

# 2) Satır listesi: BÜYÜK HARF başlıklar, gün yalnızca günün ilk satırında, günler arasında boş satır,
#    "45'" ve "1 saat 30 dk" gibi süreler, "2x15" soru, en altta formüllü TOPLAM satırı (önbellek değeriyle).
wb = Workbook()
ws = wb.active
ws.title = "Bu hafta"
ws.append(["GÜN", "DERS", "KONU", "KAYNAK", "SORU SAYISI", "SÜRE", "AÇIKLAMA"])
for c in ws[1]:
    c.font = Font(bold=True)
    c.fill = GRI
rows = [
    ("PAZARTESİ", "Matematik", "Türev", "Örnek Yayın A", 40, "60 dk", "Yanlışları işaretle"),
    (None, "Fizik", "Elektrik", None, None, "1 saat 30 dk", None),
    None,
    ("SALI", "Türkçe", "Paragraf", "Örnek Yayın B", 30, "45 dk", None),
    (None, "Geometri", "Üçgenler", None, 25, "45'", None),
    None,
    ("ÇARŞAMBA", "Kimya", "Mol kavramı", None, "2x15", "50 dk", None),
    ("PERŞEMBE", "Biyoloji", "Hücre", None, None, "40 dk", "Konu tekrarı"),
    ("CUMA", "TYT Deneme", "Genel deneme", None, 120, "165 dk", None),
    ("CUMARTESİ", "Matematik", "İntegral", None, 35, "1,5 saat", None),
    ("PAZAR", None, "Haftalık tekrar", None, None, None, "Serbest"),
    None,
]
for r in rows:
    ws.append(list(r) if r else [])
ws.append(["TOPLAM", None, None, None, "=SUM(E2:E13)", None, None])
total_row = ws.max_row
ws.cell(total_row, 1).font = Font(bold=True)
old = wb.create_sheet("Geçen hafta")
old.append(["GÜN", "DERS", "KONU", "SORU SAYISI", "SÜRE"])
old.append(["PAZARTESİ", "Matematik", "Limit", 30, "45 dk"])
wb.save(os.path.join(DIR, "koc-liste.xlsx"))

# openpyxl formül sonucunu yazmaz; Excel'de kaydedilmiş gibi önbellek değeri ekle (TOPLAM = 250).
import re
import zipfile

path = os.path.join(DIR, "koc-liste.xlsx")
tmp = path + ".tmp"
with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "xl/worksheets/sheet1.xml":
            s = data.decode("utf-8")
            s2 = re.sub(r"(<c r=\"E%d\"[^>]*>)<f>SUM\(E2:E13\)</f><v\s*/>" % total_row, r"\1<f>SUM(E2:E13)</f><v>250</v>", s)
            if s2 == s:
                s2 = re.sub(r"(<c r=\"E%d\"[^>]*>)<f>SUM\(E2:E13\)</f>(<v>[^<]*</v>)?" % total_row, r"\1<f>SUM(E2:E13)</f><v>250</v>", s)
            assert s2 != s, "TOPLAM formülü bulunamadı"
            data = s2.encode("utf-8")
        zout.writestr(item, data)
os.replace(tmp, path)

# 3) Google E-Tablolar CSV çıktısı: virgül, UTF-8 (BOM yok), LF, üstte başlık satırı, tırnak içinde satır sonu,
#    sondaki boş sütunlar ve dosya sonunda boş satırlar (biçimlendirilmiş boş hücreler böyle dışa aktarılır).
lines = [
    "Hafta: 14-20 Aralık (örnek veri),,,,,,",
    "Tarih,Gün,Ders,Konu,Soru,Süre,Not",
    "14.12.2026,Pazartesi,Matematik,Fonksiyonlar,30,50 dk,",
    '14.12.2026,Pazartesi,Türkçe,Paragraf,20,30 dk,"Süre tutarak çöz.\nYanlışları deftere yaz."',
    "15.12.2026,Salı,Fizik,Kuvvet ve hareket,,45 dk,Konu anlatımı",
    "16.12.2026,Çarşamba,Kimya,Asitler ve bazlar,25,40 dk,",
    "17.12.2026,Perşembe,Biyoloji,Sinir sistemi,20,40 dk,",
    "18.12.2026,Cuma,Geometri,Çember,15,35 dk,",
    ",,,,,,",
    ",,,,,,",
]
with open(os.path.join(DIR, "koc-google-sheets.csv"), "wb") as f:
    f.write(("\n".join(lines) + "\n").encode("utf-8"))

# 4) Türkçe Excel'in "CSV (noktalı virgülle ayrılmış)" çıktısı: Windows-1254, CRLF, ondalık virgül, saat aralığı sütunu.
lines = [
    "Gün;Saat;Ders;Konu;Soru Sayısı;Açıklama",
    "Pazartesi;19:00-20:30;Matematik;Olasılık;30;",
    "Salı;19:00-20:00;Fizik;Basınç;20;",
    "Çarşamba;18:30-19:15;Türkçe;Sözcükte anlam;25;Örnek Yayın A",
    "Perşembe;19:00-20:30;Kimya;Kimyasal tepkimeler;;Konu tekrarı",
    "Cuma;20:00-21:00;Tarih;Osmanlı kuruluş;15;",
]
cp1254 = {"Ç": 0xC7, "ç": 0xE7, "Ğ": 0xD0, "ğ": 0xF0, "İ": 0xDD, "ı": 0xFD, "Ö": 0xD6, "ö": 0xF6, "Ş": 0xDE, "ş": 0xFE, "Ü": 0xDC, "ü": 0xFC}
text = "\r\n".join(lines) + "\r\n"
with open(os.path.join(DIR, "koc-excel-tr.csv"), "wb") as f:
    f.write(bytes(cp1254.get(ch, ord(ch)) for ch in text))

print("Yazıldı: koc-haftalik-izgara.xlsx, koc-liste.xlsx, koc-google-sheets.csv, koc-excel-tr.csv")
