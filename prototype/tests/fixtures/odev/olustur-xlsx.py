# Ödev/program yükleme testleri için örnek XLSX dosyaları (sentetik veri). Excel'in kendi kaydettiğine benzer:
# sıkıştırılmış ZIP, paylaşılan metinler, tarih biçimli hücreler, birleştirilmiş hücreler.
# Çalıştırma: python3 -I tests/fixtures/odev/olustur-xlsx.py  (openpyxl 3.1 gerekir; yalnızca örnekleri yenilemek için)
import datetime
import os
import sys

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font

DIR = os.path.dirname(os.path.abspath(sys.argv[0]))

# 1) Satır düzeni, gerçek tarih hücreleri, birleştirilmiş gün hücresi, "Durum" sütunu (Tamamlandı → atlanır).
wb = Workbook()
ws = wb.active
ws.title = "Program"
ws.append(["Haftalık program (örnek veri)"])
ws.merge_cells("A1:H1")
ws.append(["Tarih", "Ders", "Tür", "Konu", "Yapılacak çalışma", "Soru sayısı", "Süre (saat)", "Durum"])
for c in ws[2]:
    c.font = Font(bold=True)
rows = [
    (datetime.date(2026, 12, 14), "Matematik", "Soru", "Türev", "Örnek kitap 3. test", 40, 1, "Bekliyor"),
    (None, "Geometri", "Konu", "Çember ve daire", None, None, 0.75, "Bekliyor"),
    (datetime.date(2026, 12, 15), "Fizik", "Tekrar", "Kuvvet ve hareket", None, None, 0.5, "Taslak"),
    (datetime.date(2026, 12, 16), "Kimya", "Soru", "Asitler ve bazlar", None, 35, 1.25, "Tamamlandı"),
    (datetime.date(2026, 12, 7), "Türkçe", "Soru", "Paragraf", None, 25, 0.75, "Bekliyor"),
]
for r in rows:
    ws.append(list(r))
ws.merge_cells("A3:A4")  # Pazartesi iki satırı kapsar
for row in ws.iter_rows(min_row=3, max_row=ws.max_row, min_col=1, max_col=1):
    for c in row:
        c.number_format = "dd.mm.yyyy"
ws["A3"].alignment = Alignment(vertical="center")
help = wb.create_sheet("Açıklama")
help.append(["Bu sayfa program değildir; okunmaz."])
wb.save(os.path.join(DIR, "program-tarihli.xlsx"))

# 2) Gün sütunlu düzen: ilk sütun etüt saatleri, hücre içinde iki satırlı görev.
wb = Workbook()
ws = wb.active
ws.title = "Hafta"
ws.append(["Etüt", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"])
ws.append(["16:00-17:30", "Matematik - Türev 40 soru", "Fizik\nElektrik tekrar", "", "Kimya mol 25 soru", "", "TYT Deneme", ""])
ws.append(["18:00-19:00", "Türkçe paragraf 20 soru", "", "Biyoloji hücre", "", "Coğrafya iklim", "", "Matematik integral 30 soru\nGeometri üçgenler 15 soru"])
for row in ws.iter_rows():
    for c in row:
        c.alignment = Alignment(wrap_text=True, vertical="top")
wb.save(os.path.join(DIR, "program-gunler.xlsx"))

# Yardımcı: openpyxl formül hücresine sonuç yazmaz (Excel'de açılıp kaydedilmemiş dosya). Bazı formüllere Excel'in
# kaydettiği gibi önbellek değeri eklemek için çalışma sayfası XML'i yamalanır.
import re
import zipfile


def patch_sheet(path, sheet, fn):
    tmp = path + ".tmp"
    with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == sheet:
                data = fn(data.decode("utf-8")).encode("utf-8")
            zout.writestr(item, data)
    os.replace(tmp, path)


def bold(ws, row):
    for c in ws[row]:
        c.font = Font(bold=True)


# 3) Standart Excel: şablondaki başlıklar, gün adları, temiz satırlar (gelecek hafta).
wb = Workbook()
ws = wb.active
ws.title = "Program"
ws.append(["Gün", "Tarih", "Ders", "Tür", "Konu", "Görev", "Açıklama", "Soru sayısı", "Süre (dk)"])
bold(ws, 1)
for r in [
    ("Pazartesi", None, "Matematik", "Soru çözümü", "Türev", "Türev 1. test", "Yanlışları işaretle", 40, 60),
    ("Pazartesi", None, "Fizik", "Konu çalışması", "Elektrik ve manyetizma", None, None, None, 45),
    ("Salı", None, "Türkçe", "Soru çözümü", "Paragraf", None, None, 25, 40),
    ("Çarşamba", None, "Kimya", "Tekrar", "Mol kavramı", None, "Özet çıkar", None, 30),
    ("Perşembe", None, "Biyoloji", "Konu çalışması", "Hücre bölünmesi", None, None, None, 50),
    ("Cuma", None, "Genel", "Deneme", "TYT deneme", None, None, 120, 165),
    ("Cumartesi", None, "Geometri", "Soru çözümü", "Üçgenler", None, None, 30, 45),
]:
    ws.append(list(r))
wb.save(os.path.join(DIR, "standart.xlsx"))

# 4) Farklı başlıklar: İngilizce ve eş anlamlı başlıklar, başka sütun sırası, başlık ilk satırda değil,
#    boş satırlar, metin olarak yazılmış sayılar, ondalıklı saat, İngilizce gün ve ders adları.
wb = Workbook()
ws = wb.active
ws.title = "Weekly plan"
ws.append(["Study plan (sample data)"])
ws.append([])
ws.append(["Notes", "Duration (hours)", "Questions", "Topic", "Activity", "Subject", "Day"])
bold(ws, 3)
for r in [
    ("Mark wrong answers", "1.5", "40", "Derivatives", "Question practice", "Mathematics", "Monday"),
    (None, 0.75, None, "Electric circuits", "Lecture", "Physics", "Tuesday"),
    None,
    (None, "1", 30, "Organik kimya", "Soru", "Chemistry", "Wed"),
    (None, None, None, "Hücre", "Konu", "Biology", "thursday"),
]:
    ws.append(list(r) if r else [])
wb.save(os.path.join(DIR, "farkli-basliklar.xlsx"))

# 5) Çok sayfalı: yardım sayfası (okunmaz), iki program sayfası (gün adlı ve tarihli), program olmayan sayfa,
#    gizli sayfa (okunmaz, uyarı verilir).
wb = Workbook()
help = wb.active
help.title = "Nasıl doldurulur"
help.append(["Bu sayfa yönergedir; okunmaz."])
a = wb.create_sheet("Hafta A")
a.append(["Gün", "Ders", "Konu", "Soru sayısı", "Süre (dk)"])
for r in [("Pazartesi", "Matematik", "Fonksiyonlar", 30, 50), ("Salı", "Fizik", "Optik", None, 40), ("Çarşamba", "Kimya", "Gazlar", 20, 40)]:
    a.append(list(r))
b = wb.create_sheet("Hafta B")
b.append(["Tarih", "Ders", "Konu", "Soru sayısı", "Süre (dk)"])
for r in [(datetime.date(2026, 12, 17), "Biyoloji", "Kalıtım", 25, 45), (datetime.date(2026, 12, 18), "Tarih", "Osmanlı kuruluş", None, 40)]:
    b.append(list(r))
for row in b.iter_rows(min_row=2, max_col=1):
    for c in row:
        c.number_format = "dd.mm.yyyy"
notes = wb.create_sheet("Notlar")
notes.append(["Bu sayfada program yok, yalnızca not var."])
hid = wb.create_sheet("Eski program")
hid.append(["Gün", "Ders", "Konu"])
hid.append(["Pazartesi", "Matematik", "Bu satır gizli sayfada; okunmamalı"])
hid.sheet_state = "hidden"
wb.save(os.path.join(DIR, "cok-sayfali.xlsx"))

# 6) Türkçe karakterler: büyük harfli başlıklar (İ, Ş, Ü, Ğ), Türkçe karakterli konu ve dersler.
wb = Workbook()
ws = wb.active
ws.title = "Çalışma Programı"
ws.append(["GÜN", "DERS", "ÇALIŞMA TÜRÜ", "KONU BAŞLIĞI", "SORU SAYISI", "SÜRE"])
bold(ws, 1)
for r in [
    ("PAZARTESİ", "TÜRK DİLİ VE EDEBİYATI", "Konu", "Şiir bilgisi: ölçü ve uyak", None, "45 dk"),
    ("SALI", "İNKILAP TARİHİ", "Tekrar", "Atatürk ilkeleri", None, "30 dk"),
    ("ÇARŞAMBA", "COĞRAFYA", "Soru", "Işık ve gölge, iklim", 20, "40 dk"),
    ("PERŞEMBE", "GEOMETRİ", "Soru", "Çember, ağ ve ölçme", 15, "35 dk"),
    ("CUMA", "FİZİK", "Konu", "Ğ ve ı içeren örnek: ağırlık, ılık su", None, "1 saat"),
]:
    ws.append(list(r))
wb.save(os.path.join(DIR, "turkce-karakter.xlsx"))

# 7) Eksik ve sorunlu veri: gizli satır ve sütun, formül (sonuçlu ve sonuçsuz), hata hücresi, negatif, aralık,
#    birimsiz süre, gün ile tarihin çeliştiği satır, eksik ders ve konu, yinelenen satır, hücrede HTML.
wb = Workbook()
ws = wb.active
ws.title = "Program"
ws.append(["Gün", "Tarih", "Ders", "Konu", "Soru sayısı", "Süre", "Eski süre"])
bold(ws, 1)
rows = [
    ("Pazartesi", None, "Matematik", "Türev", 40, "60 dk", 99),          # 2 temiz
    ("Pazartesi", None, "Matematik", "Türev", 40, "60 dk", 99),          # 3 yinelenen
    ("Salı", None, "Fizik", "Gizli satır", 10, "30 dk", 99),             # 4 gizli satır
    ("Salı", None, "Kimya", "Formül sonuçlu", "=20*2", "40 dk", 99),     # 5 formül, önbellek değeri yamalanır
    ("Çarşamba", None, "Biyoloji", "Formül sonuçsuz", "=10+5", "40 dk", 99),  # 6 formül, sonuç yok
    ("Çarşamba", None, "Türkçe", "Hata hücresi", "#REF!", "40 dk", 99),  # 7 hata hücresi
    ("Perşembe", None, "Coğrafya", "Negatif soru", -5, "30 dk", 99),     # 8
    ("Perşembe", None, "Tarih", "Aralık süre", 20, "40-50 dk", 99),      # 9
    ("Cuma", None, "Geometri", "Birimsiz süre", 15, "2", 99),            # 10
    ("Cuma", datetime.date(2026, 12, 16), "Felsefe", "Gün ile tarih çelişiyor", None, "30 dk", 99),  # 11 Cuma ≠ 16.12 (Çarşamba)
    ("Cumartesi", None, None, "Dersi yazılmamış", None, "30 dk", 99),    # 12
    ("Cumartesi", None, "Matematik", None, 10, "20 dk", 99),             # 13 konu yok
    ("Pazar", None, "Kimya", "<img src=x onerror=alert(1)> Asitler", 10, "20 dk", 99),  # 14 HTML metin olarak kalır
]
for r in rows:
    ws.append(list(r))
ws.cell(row=11, column=2).number_format = "dd.mm.yyyy"
ws.row_dimensions[4].hidden = True
ws.column_dimensions["G"].hidden = True
wb.save(os.path.join(DIR, "eksik-veri.xlsx"))
patch_sheet(
    os.path.join(DIR, "eksik-veri.xlsx"),
    "xl/worksheets/sheet1.xml",
    lambda x: re.sub(r'(<c r="E5"[^>]*>\s*<f>20\*2</f>)\s*<v\s*/?>(</v>)?', r"\1<v>40</v>", x),
)

# 8) Büyük dosya (performans): bir öğretim yılına yayılan 4000 tarihli satır. Çoğu planlanabilen haftaların
#    dışında kalır (atlanır); bu ve gelecek haftadakiler önizlemeye gelir.
wb = Workbook()
ws = wb.active
ws.title = "Yıllık program"
ws.append(["Tarih", "Ders", "Tür", "Konu", "Soru sayısı", "Süre (dk)", "Açıklama"])
subjects = ["Matematik", "Fizik", "Kimya", "Biyoloji", "Türkçe", "Tarih", "Coğrafya", "Geometri"]
start = datetime.date(2026, 9, 7)
for i in range(4000):
    d = start + datetime.timedelta(days=i // 14)
    s = subjects[i % len(subjects)]
    ws.append([d, s, "Soru", f"Örnek konu {i + 1}", 10 + i % 30, 30 + (i % 6) * 5, f"Sentetik açıklama {i + 1}"])
for row in ws.iter_rows(min_row=2, max_col=1):
    for c in row:
        c.number_format = "dd.mm.yyyy"
wb.save(os.path.join(DIR, "buyuk-program.xlsx"))

# 9) Okunmayan biçimler: .xlsb (ikili Excel), .ods, .xlsx adlı ODS, bozuk (yarım) .xlsx, parolalı .xlsx (eski Office
#    kapsayıcısı + EncryptionInfo akışı). İçerikleri sentetiktir ve yalnızca biçim imzasını taşır.
def zip_with(path, files):
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for n, d in files.items():
            z.writestr(n, d)


zip_with(os.path.join(DIR, "kitap.xlsb"), {"[Content_Types].xml": "<Types/>", "xl/workbook.bin": b"\x00\x01"})
ods = {"mimetype": "application/vnd.oasis.opendocument.spreadsheet", "content.xml": "<office:document-content/>"}
zip_with(os.path.join(DIR, "tablo.ods"), ods)
zip_with(os.path.join(DIR, "ods-adi-xlsx.xlsx"), ods)
with open(os.path.join(DIR, "standart.xlsx"), "rb") as f:
    half = f.read()[:400]
with open(os.path.join(DIR, "bozuk.xlsx"), "wb") as f:
    f.write(half)
cfb = bytes([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]) + bytes(504) + "EncryptionInfo".encode("utf-16-le") + bytes(64)
with open(os.path.join(DIR, "sifreli.xlsx"), "wb") as f:
    f.write(cfb)

print("XLSX örnekleri yazıldı.")
