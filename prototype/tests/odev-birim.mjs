/**
 * Ödev / program yükleme — birim ve ayrıştırma testleri (tarayıcısız, Node).
 *   U1  Biçim algılama: içerik imzası; ad ve uzantıya tek başına güvenilmez.
 *   U2  Başlık eşleme: Türkçe/İngilizce, büyük-küçük harf, Türkçe karakter, eş anlamlılar, ilk satırda olmayan başlık.
 *   U3  Gün ve tarih: Türkçe/İngilizce gün adları, kısaltmalar, metin ve Excel tarihleri, doğru haftaya yerleşme,
 *       geçmiş ve pencere dışı günler, gün ile tarih çelişkisi.
 *   U4  Ders: eş anlamlılar, bilinmeyen ders tahmin edilmez, deneme.
 *   U5  Soru sayısı: sayı, "40 soru", eksi, aralık, sınırlar, test sayısı, sözcük, zorunluluk, tür çelişkisi.
 *   U6  Süre: dk, saat, ondalık, birimsiz, aralık, eksi, sınırlar, saat aralığı.
 *   U7  CSV: ayıraç (",", ";", sekme), BOM, tırnak, satır sonları, eksik/fazla sütun, kapanmayan tırnak, satır sınırı.
 *   U8  Örnek dosyalar: her biçim için beklenen satır, sorun, atlanan ve uyarı sayıları.
 *   U9  Hata metinleri: kodlar, satır numarası, dosya içeriği hata metnine girmez.
 *   U10 Yeniden yorumlama: belirsiz sütunu koç seçer, süre birimi, sayfa seçimi.
 *   U11 Dışa aktar → içe aktar: alanlar kaybolmaz; seçim bekleyen alan boş yazılır; şablon; formül enjeksiyonu yok.
 *   U12 Güvenlik: hücredeki HTML metin olarak kalır; yinelenen satır işaretlenir.
 *   U13 Performans: büyük Excel, büyük CSV, çok sayfalı PDF okuma süreleri (Node, tek iş parçacığı).
 *   U14 Gerçekçi dosyalar (sentetik): koç ızgarası (Excel ve PDF), liste Excel'i, Google E-Tablolar ve Türkçe Excel CSV'si,
 *       Word PDF'i; başlık/not/TOPLAM satırları görev olmaz, not satırı kuralının sınırları.
 * Kullanım: node tests/odev-birim.mjs [çıktı.json]
 */
import { register } from "node:module";
import fs from "node:fs";
import path from "node:path";

register("./_ts-kanca.mjs", import.meta.url);
const L = new URL("../src/lib/tablo/", import.meta.url);
const lib = await import(new URL("index.ts", L).href);
const metin = await import(new URL("metin.ts", L).href);
const program = await import(new URL("program.ts", L).href);
const csv = await import(new URL("csv.ts", L).href);

const FX = new URL("./fixtures/odev/", import.meta.url).pathname;
const OUT = process.argv[2];
const CTX = { weekStart: "2026-12-14", today: "2026-12-08", lastDay: "2026-12-20" };
const results = [];
let timings = null;
const ok = (group, name, pass, detail = "") => {
  results.push({ group, name, pass: !!pass, detail: pass ? "" : String(detail).slice(0, 300) });
  console.log(`${pass ? "  ✓" : "  ✗"} ${group} · ${name}${pass ? "" : " — " + String(detail).slice(0, 300)}`);
};
const eq = (group, name, got, want) => ok(group, name, JSON.stringify(got) === JSON.stringify(want), `beklenen ${JSON.stringify(want)}, gelen ${JSON.stringify(got)}`);
const fx = (f) => new Uint8Array(fs.readFileSync(path.join(FX, f)));
const read = (f, ctx = CTX) => lib.readProgramFile(f, fx(f), ctx);
const errOf = async (p) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e;
  }
};
const grid = (rows, opts) => program.interpretGrid(rows, CTX, opts);
const issues = (r) => r.issues.map((i) => i.field);
const enc = (s) => new TextEncoder().encode(s);

/* ---------------- U1 Biçim algılama ---------------- */
{
  const G = "U1 biçim";
  eq(G, "PDF imzası", lib.detectKind("a.pdf", fx("program-tablo.pdf")), "pdf");
  eq(G, "XLSX (ZIP) imzası", lib.detectKind("a.xlsx", fx("standart.xlsx")), "xlsx");
  eq(G, "XLSX adı .bin olsa da içerik ZIP", lib.detectKind("program.bin", fx("standart.xlsx")), "xlsx");
  eq(G, "CSV metin", lib.detectKind("a.csv", fx("virgul.csv")), "csv");
  eq(G, "uzantısız metin CSV sayılır", lib.detectKind("program", fx("virgul.csv")), "csv");
  eq(G, "eski .xls", lib.detectKind("eski.xls", fx("eski.xls")), "xls");
  eq(G, "parolalı Office dosyası", lib.detectKind("sifreli.xlsx", fx("sifreli.xlsx")), "sifreli");
  eq(G, ".xlsx adlı PNG → resim", lib.detectKind("resim.xlsx", fx("resim.xlsx")), "resim");
  eq(G, ".pdf adlı metin → bozuk", lib.detectKind("sahte.pdf", fx("sahte.pdf")), "bozuk");
  eq(G, ".ods", lib.detectKind("tablo.ods", fx("tablo.ods")), "ods");
  eq(G, ".xlsb", lib.detectKind("kitap.xlsb", fx("kitap.xlsb")), "xlsb");
  eq(G, "boş dosya", lib.detectKind("a.csv", new Uint8Array(0)), "bos");
  eq(G, "5 MB sınırı", lib.detectKind("a.csv", new Uint8Array(lib.MAX_BYTES + 1)), "buyuk");
  const bin = new Uint8Array(200).fill(65);
  bin[50] = 0;
  eq(G, "NUL baytlı .csv (ikili) okunmaz", lib.detectKind("a.csv", bin), "desteklenmiyor");
  eq(G, "bilinmeyen uzantı (.docx metin) okunmaz", lib.detectKind("a.docx", enc("Gün;Ders\n")), "desteklenmiyor");
  eq(G, ".txt metin CSV gibi okunur", lib.detectKind("a.txt", enc("Gün;Ders\n")), "csv");
  const u16 = new Uint8Array([0xff, 0xfe, ...[..."Gün\tDers\n"].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
  eq(G, "UTF-16 metin (NUL içerse de) CSV", lib.detectKind("a.csv", u16), "csv");
  eq(G, "UTF-16 çözülür", csv.decodeText(u16).trim(), "Gün\tDers");
}

/* ---------------- U2 Başlık eşleme ---------------- */
{
  const G = "U2 başlık";
  const cases = [
    ["Gün", "day"], ["GÜN", "day"], ["gün", "day"], ["Day", "day"], ["Weekday", "day"],
    ["Tarih", "date"], ["Due date", "date"],
    ["Ders", "subject"], ["DERS", "subject"], ["Konu Dersi", "subject"], ["Branş", "subject"], ["Subject", "subject"], ["Lesson", "subject"],
    ["Tür", "type"], ["Çalışma türü", "type"], ["ÇALIŞMA TÜRÜ", "type"], ["Aktivite", "type"], ["Activity", "type"],
    ["Konu", "topic"], ["KONU BAŞLIĞI", "topic"], ["Başlık", "topic"], ["Topic", "topic"],
    ["Görev", "title"], ["Task", "title"], ["Homework", "title"],
    ["Soru sayısı", "questions"], ["SORU SAYISI", "questions"], ["Soru", "questions"], ["Questions", "questions"], ["Number of questions", "questions"],
    ["Süre", "minutes"], ["Süre (dk)", "minutes"], ["SÜRE (SAAT)", "minutes"], ["Duration", "minutes"], ["Duration (hours)", "minutes"],
    ["Açıklama", "note"], ["Notes", "note"], ["Kaynak", "source"], ["Durum", "status"], ["Status", "status"],
  ];
  const wrong = cases.filter(([h, f]) => metin.headerField(h) !== f).map(([h, f]) => `${h}→${metin.headerField(h)} (beklenen ${f})`);
  ok(G, `${cases.length} başlık doğru alana eşlenir`, wrong.length === 0, wrong.join(", "));
  eq(G, "ilgisiz başlık eşlenmez", [metin.headerField("Öğretmen imzası"), metin.headerField("Renk")], [null, null]);
  eq(G, "saat birimli başlık", [metin.headerUnit("Süre (saat)"), metin.headerUnit("Duration (hours)"), metin.headerUnit("Süre (dk)"), metin.headerUnit("Süre")], ["saat", "saat", "dk", undefined]);
  const h = program.findHeader([["Haftalık program (örnek)"], [], ["Notlar", "Gün", "Ders", "Konu"], ["", "Pazartesi", "Fizik", "Optik"]], CTX.weekStart);
  eq(G, "başlık 3. satırda bulunur", h && h.index, 2);
  const r = grid([["Konu", "Süre", "Gün", "Ders"], ["Optik", "40 dk", "Salı", "Fizik"]]);
  eq(G, "sütun sırası önemsiz", [r.rows[0].date, r.rows[0].subject, r.rows[0].topic, r.rows[0].targetMinutes], ["2026-12-15", "fiz", "Optik", 40]);
}

/* ---------------- U3 Gün ve tarih ---------------- */
{
  const G = "U3 gün/tarih";
  const days = [["Pazartesi", 0], ["PAZARTESİ", 0], ["pzt", 0], ["Salı", 1], ["SALI", 1], ["Çarşamba", 2], ["çarş", 2], ["Çar.", 2], ["Perşembe", 3], ["Perş", 3], ["Pzr", 6], ["Cuma", 4], ["Cumartesi", 5], ["Pazar", 6], ["Monday", 0], ["tue", 1], ["Wed", 2], ["thursday", 3], ["Fri", 4], ["Saturday", 5], ["sun", 6]];
  const bad = days.filter(([t, d]) => metin.dayOnly(t) !== d).map(([t, d]) => `${t}→${metin.dayOnly(t)} (beklenen ${d})`);
  ok(G, `${days.length} gün adı doğru okunur`, bad.length === 0, bad.join(", "));
  ok(G, "Cuma ile Cumartesi karışmaz", metin.dayOnly("Cumartesi") === 5 && metin.dayOnly("Cuma") === 4);
  ok(G, "Pazar ile Pazartesi karışmaz", metin.dayOnly("Pazar") === 6 && metin.dayOnly("Pazartesi") === 0);
  eq(G, "metin tarihleri", ["15.12.2026", "15/12/2026", "2026-12-15", "15.12", "15 Aralık 2026"].map((t) => metin.parseDate(t, CTX.weekStart)), Array(5).fill("2026-12-15"));
  eq(G, "Excel seri tarihi (46371 = 15.12.2026)", metin.parseDate("46371", CTX.weekStart, true), "2026-12-15");
  eq(G, "geçersiz tarih tahmin edilmez", [metin.parseDate("31.02.2026", CTX.weekStart), metin.parseDate("45.13.2026", CTX.weekStart)], [null, null]);
  eq(G, "haftanın günü (pazartesi=0)", [metin.weekdayIndex("2026-12-14"), metin.weekdayIndex("2026-12-20")], [0, 6]);
  let r = grid([["Gün", "Ders", "Konu"], ["Çarşamba", "Kimya", "Gazlar"]]);
  eq(G, "gün adı seçili haftaya yerleşir", r.rows[0].date, "2026-12-16");
  r = program.interpretGrid([["Gün", "Ders", "Konu"], ["Çarşamba", "Kimya", "Gazlar"]], { ...CTX, weekStart: "2026-12-07" });
  eq(G, "bu hafta seçiliyse aynı gün adı bu haftaya", r.rows[0].date, "2026-12-09");
  r = grid([["Tarih", "Ders", "Konu"], ["09.12.2026", "Kimya", "Gazlar"], ["01.12.2026", "Fizik", "Optik"], ["05.01.2027", "Biyoloji", "Hücre"]]);
  eq(G, "tarihli satır kendi gününe (seçili haftadan bağımsız)", r.rows.map((x) => x.date), ["2026-12-09"]);
  eq(G, "geçmiş ve pencere dışı tarih atlanır, nedeni yazılır", r.skipped.map((s) => s.reason), ["Geçmiş gün", "Planlanabilen haftaların dışında"]);
  r = grid([["Gün", "Tarih", "Ders", "Konu"], ["Cuma", "16.12.2026", "Kimya", "Gazlar"]]);
  ok(G, "gün ile tarih çelişirse tahmin edilmez", r.rows[0].date === undefined && r.rows[0].issues.some((i) => i.field === "date" && /uyuşmuyor/.test(i.text)), JSON.stringify(r.rows[0]));
  r = grid([["Gün", "Tarih", "Ders", "Konu"], ["Çarşamba", "16.12.2026", "Kimya", "Gazlar"]]);
  eq(G, "gün ile tarih uyuşursa sorun yok", [r.rows[0].date, issues(r.rows[0])], ["2026-12-16", []]);
  r = grid([["Gün", "Ders", "Konu"], ["Bayram", "Kimya", "Gazlar"]]);
  ok(G, "anlaşılmayan gün tahmin edilmez", r.rows[0].date === undefined && r.rows[0].issues.some((i) => i.field === "date"), JSON.stringify(r.rows[0]));
  r = grid([["Gün", "Ders", "Konu"], ["Pazartesi", "Kimya", "Gazlar"], ["", "Fizik", "Optik"]]);
  eq(G, "boş gün hücresi üstteki günü sürdürür (birleştirilmiş hücre)", r.rows.map((x) => x.date), ["2026-12-14", "2026-12-14"]);
}

/* ---------------- U4 Ders ---------------- */
{
  const G = "U4 ders";
  const subj = [["Matematik", "mat"], ["TYT Matematik", "mat"], ["MATEMATİK", "mat"], ["Mathematics", "mat"], ["Geometri", "geo"], ["Fizik", "fiz"], ["Physics", "fiz"], ["Kimya", "kim"], ["Biyoloji", "bio"], ["Türkçe", "tur"], ["Tarih", "tar"], ["İnkılap Tarihi", "tar"], ["Coğrafya", "cog"]];
  const bad = subj.filter(([t, s]) => metin.subjectCell(t).subject !== s).map(([t, s]) => `${t}→${metin.subjectCell(t).subject} (beklenen ${s})`);
  ok(G, `${subj.length} ders adı`, bad.length === 0, bad.join(", "));
  let r = grid([["Gün", "Ders", "Konu"], ["Pazartesi", "Felsefe", "Bilgi"]]);
  ok(G, "listede olmayan ders tahmin edilmez", r.rows[0].subject === undefined && r.rows[0].issues.some((i) => i.field === "subject" && /Felsefe/.test(i.text)), JSON.stringify(r.rows[0]));
  r = grid([["Gün", "Ders", "Konu"], ["Pazartesi", "", "Bilgi"]]);
  ok(G, "boş ders: Ders yazılmamış", r.rows[0].issues.some((i) => i.text === "Ders yazılmamış"), JSON.stringify(r.rows[0].issues));
  r = grid([["Gün", "Ders", "Konu", "Soru"], ["Cuma", "Deneme", "TYT genel", "120"]]);
  eq(G, "Deneme dersi → genel deneme", [r.rows[0].subject, r.rows[0].type, issues(r.rows[0])], ["genel", "deneme", []]);
  r = grid([["Gün", "Konu"], ["Pazartesi", "Matematik - Türev"]]);
  eq(G, "ders sütunu yoksa konu metninden", [r.rows[0].subject, r.rows[0].topic], ["mat", "Türev"]);
}

/* ---------------- U5 Soru sayısı ---------------- */
{
  const G = "U5 soru";
  eq(G, "sayı ve '40 soru'", [metin.parseQuestions("40").n, metin.parseQuestions("40 soru").n, metin.parseQuestions(" 40 ").n], [40, 40, 40]);
  ok(G, "eksi sayı geçersiz", metin.parseQuestions("-5").bad === true && metin.parseQuestions("-5").n === undefined);
  ok(G, "aralık tek sayıya çevrilmez", metin.parseQuestions("40-50").range === true && metin.parseQuestions("40-50").n === undefined);
  eq(G, "test sayısı soruya çevrilmez", [metin.parseQuestions("2 test").n, metin.parseQuestions("2 test").tests], [undefined, 2]);
  ok(G, "sözcük geçersiz", metin.parseQuestions("çok").bad === true);
  const row = (q, type = "Soru") => grid([["Gün", "Ders", "Tür", "Konu", "Soru"], ["Pazartesi", "Matematik", type, "Türev", q]]).rows[0];
  eq(G, "0 ve 301 sınır dışı", [issues(row("0")), issues(row("301"))], [["questions"], ["questions"]]);
  eq(G, "1 ve 300 geçerli", [row("1").targetQuestions, row("300").targetQuestions], [1, 300]);
  eq(G, "ondalık soru sayısı geçersiz", issues(row("12,5")), ["questions"]);
  eq(G, "soru çözümünde sayı zorunlu", row("").issues.map((i) => i.text), ["Soru sayısı yazılmamış"]);
  eq(G, "denemede sayı zorunlu", issues(row("", "Deneme")), ["questions"]);
  ok(G, "konu çalışmasına soru yazılırsa tür sorulur (sessizce değişmez)", row("20", "Konu").issues.some((i) => i.field === "type" && /uyuşmuyor/.test(i.text)), JSON.stringify(row("20", "Konu").issues));
  eq(G, "türü boş, sayılı satır → Soru çözümü", [row("20", "").type, issues(row("20", ""))], ["soru", []]);
  const w = grid([["Gün", "Ders", "Konu", "Soru"], ["Pazartesi", "Matematik", "Türev konu anlatımı", "20"], ["Salı", "Kimya", "Mol tekrarı", "15"], ["Çarşamba", "Fizik", "Optik konu anlatımı", ""]]).rows;
  eq(G, "tür sütunu yokken konu metnindeki sözcük sayıyı ezmez", w.map((x) => [x.type, x.targetQuestions, issues(x)]), [["soru", 20, []], ["soru", 15, []], ["konu", undefined, []]]);
  const t = grid([["Gün", "Ders", "Tür", "Konu", "Soru"], ["Pazartesi", "Kimya", "Tekrar", "Mol", "2 test"]]).rows[0];
  eq(G, "test sayısı açıklamaya yazılır", [t.description, t.targetQuestions, issues(t)], ["2 test", undefined, []]);
}

/* ---------------- U6 Süre ---------------- */
{
  const G = "U6 süre";
  const m = (s, u) => metin.parseMinutes(s, u);
  eq(G, "dk / dakika / min", [m("60 dk").n, m("45 dakika").n, m("30 min").n], [60, 45, 30]);
  eq(G, "saat ve ondalık saat", [m("1 saat").n, m("1,5 saat").n, m("1.5 saat").n, m("2 sa").n], [60, 90, 90, 120]);
  eq(G, "birimsiz büyük tamsayı dakika", m("45").n, 45);
  ok(G, "birimsiz küçük sayı sorulur", m("2").unitless === true && m("2").n === undefined);
  ok(G, "birimsiz ondalık sorulur", m("1,5").unitless === true);
  eq(G, "sütun birimi saat ise birimsiz çevrilir", [m("2", "saat").n, m("1,5", "saat").n, m("0.75", "saat").n], [120, 90, 45]);
  eq(G, "sütun birimi dk ise birimsiz dakika", m("2", "dk").n, 2);
  ok(G, "aralık tek değere çevrilmez", m("40-50 dk").range === true && m("1-2 saat").range === true);
  ok(G, "eksi süre geçersiz", m("-30 dk").bad === true && m("-30 dk").n === undefined);
  eq(G, "saat aralığı süre sayılır", metin.timeRangeMinutes("09:00-10:30"), 90);
  const row = (s, head = "Süre") => grid([["Gün", "Ders", "Konu", head], ["Pazartesi", "Fizik", "Optik", s]]).rows[0];
  eq(G, "5–600 dışı süre sorulur", [issues(row("700 dk")), issues(row("3 dk"))], [["minutes"], ["minutes"]]);
  eq(G, "Süre (saat) başlığı birim verir", [row("1,5", "Süre (saat)").targetMinutes, issues(row("1,5", "Süre (saat)"))], [90, []]);
  ok(G, "boş süre: türüne göre varsayılan ve not", row("").targetMinutes === lib.DEFAULT_MINUTES.konu && grid([["Gün", "Ders", "Konu", "Süre"], ["Pazartesi", "Fizik", "Optik", ""]]).notes.some((n) => /Süresi yazılmamış/.test(n)));
  ok(G, "negatif süre satırı sorulur", issues(row("-30 dk")).includes("minutes"));
}

/* ---------------- U7 CSV ---------------- */
{
  const G = "U7 CSV";
  eq(G, "ayıraç: virgül", csv.detectDelimiter("a,b,c\n1,2,3"), ",");
  eq(G, "ayıraç: noktalı virgül", csv.detectDelimiter("a;b;c\n1;2;3"), ";");
  eq(G, "ayıraç: sekme", csv.detectDelimiter("a\tb\tc\n1\t2\t3"), "\t");
  eq(G, "metin içindeki virgül ayıraç sanılmaz", csv.detectDelimiter('Gün;Konu\nPazartesi;"Türev, limit"\nSalı;Optik'), ";");
  eq(G, "BOM atılır", csv.parseCsvInfo("﻿Gün;Ders\nPzt;Fizik").rows[0][0], "Gün");
  eq(G, "tırnak, çift tırnak ve satır içi yeni satır", csv.parseCsvInfo('a;b\n"x;y";"say ""merhaba""\nikinci"').rows[1], ["x;y", 'say "merhaba"\nikinci']);
  eq(G, "CRLF, LF ve CR satır sonları", ["a;b\r\n1;2\r\n", "a;b\n1;2\n", "a;b\r1;2\r"].map((t) => csv.parseCsvInfo(t).rows.length), [2, 2, 2]);
  const e = await errOf(Promise.resolve().then(() => csv.parseCsvInfo('a;b\n1;2\n3;"açık\n4;5')));
  ok(G, "kapanmayan tırnak hata verir (satır no)", e instanceof csv.CsvError && e.line === 3, String(e && e.line));
  const big = ["Gün;Ders;Konu", ...Array.from({ length: 6000 }, () => "Pazartesi;Fizik;Optik")].join("\n");
  const info = csv.parseCsvInfo(big);
  eq(G, "5000 satır sınırı ve uyarı bayrağı", [info.rows.length, info.truncated], [5000, true]);
  eq(G, "Windows-1254 Türkçe karakterler", csv.decodeText(fx("program-1254.csv")).includes("Üçgenler, açıortay"), true);
}

/* ---------------- U8 Örnek dosyalar ---------------- */
{
  const G = "U8 örnekler";
  const want = {
    "standart.xlsx": { rows: 7, review: 0, skipped: 0 },
    "farkli-basliklar.xlsx": { rows: 4, review: 0, skipped: 0 },
    "cok-sayfali.xlsx": { rows: 3, review: 0, skipped: 0, warn: /Gizli sayfa okunmadı: “Eski program”/ },
    "turkce-karakter.xlsx": { rows: 5, review: 0, skipped: 0 },
    "eksik-veri.xlsx": { rows: 12, review: 8, skipped: 1, warn: /Gizli sütun okunmadı: G/ },
    "program-tarihli.xlsx": { rows: 3, review: 0, skipped: 2 },
    "program-gunler.xlsx": { rows: 9, review: 1, skipped: 0 },
    "program-satir.csv": { rows: 8, review: 4, skipped: 0 },
    "program-1254.csv": { rows: 3, review: 0, skipped: 0 },
    "virgul.csv": { rows: 4, review: 0, skipped: 0 },
    "noktali-virgul.csv": { rows: 3, review: 0, skipped: 0 },
    "sekme.csv": { rows: 2, review: 0, skipped: 0 },
    "belirsiz-sutun.csv": { rows: 2, review: 2, skipped: 0, warn: /Ders için 2 sütun var/ },
    "program-tablo.pdf": { rows: 39, review: 0, skipped: 0 },
    "program-gunler.pdf": { rows: 11, review: 1, skipped: 0 },
    "program-liste.pdf": { rows: 4, review: 1, skipped: 2 },
    "cok-sayfa.pdf": { rows: 60, review: 0, skipped: 0 },
    "karisik.pdf": { rows: 2, review: 0, skipped: 0, warn: /2\. sayfada okunabilir metin yok/ },
    "buyuk-program.xlsx": { rows: 182, review: 0 },
  };
  for (const [f, w] of Object.entries(want)) {
    try {
      const r = await read(f);
      const got = { rows: r.rows.length, review: r.rows.filter((x) => x.issues.length).length, skipped: r.skipped.length };
      const exp = { rows: w.rows, review: w.review, skipped: w.skipped ?? got.skipped };
      ok(G, `${f}: ${w.rows} satır, ${w.review} seçim${w.skipped !== undefined ? `, ${w.skipped} atlanan` : ""}`, JSON.stringify(got) === JSON.stringify(exp), JSON.stringify(got));
      if (w.warn) ok(G, `${f}: uyarı`, r.warnings.some((x) => w.warn.test(x)), JSON.stringify(r.warnings));
    } catch (e) {
      ok(G, f, false, e.code ?? e.message);
    }
  }
  const tr = await read("turkce-karakter.xlsx");
  eq(G, "Türkçe karakterler korunur", tr.rows.map((x) => x.topic), ["Şiir bilgisi: ölçü ve uyak", "Atatürk ilkeleri", "Işık ve gölge, iklim", "Çember, ağ ve ölçme", "Ğ ve ı içeren örnek: ağırlık, ılık su"]);
  const ex = await read("eksik-veri.xlsx");
  const by = (src) => ex.rows.find((x) => x.source === src);
  eq(G, "formül önbellek değeri okunur", by(5).targetQuestions, 40);
  ok(G, "sonucu kaydedilmemiş formül tahmin edilmez", by(6).issues.some((i) => /hücresi okunamadı/.test(i.text)), JSON.stringify(by(6).issues));
  ok(G, "#REF! hata hücresi gösterilir", by(7).issues.some((i) => /#REF!/.test(i.text)), JSON.stringify(by(7).issues));
  ok(G, "gizli satır atlanır ve listelenir", ex.skipped.some((s) => s.source === 4 && /gizli satır/.test(s.reason)));
  ok(G, "gizli sütun okunmaz (99 değeri hiçbir alana girmez)", !JSON.stringify(ex.rows).includes("99"));
  ok(G, "gün-tarih çelişki mesajı gg.aa.yyyy", by(11).issues.some((i) => i.text === "Gün ve tarih uyuşmuyor: “16.12.2026 Cuma”"), JSON.stringify(by(11).issues));
  const fb = await read("farkli-basliklar.xlsx");
  eq(G, "İngilizce başlık, gün, ders ve tür; ondalık saat", fb.rows.map((x) => [x.date, x.subject, x.type, x.targetMinutes]), [["2026-12-14", "mat", "soru", 90], ["2026-12-15", "fiz", "konu", 45], ["2026-12-16", "kim", "soru", 60], ["2026-12-17", "bio", "konu", 45]]);
  const cs = await read("cok-sayfa.pdf");
  ok(G, "PDF üst/alt bilgi ve sayfa numarası görev olmaz", !cs.rows.some((x) => /Sayfa|örnek veri/i.test(x.topic + (x.description ?? ""))) && cs.rows.every((x, i) => x.topic === `Örnek başlık ${i + 1}`), cs.rows.slice(0, 3).map((x) => x.topic).join(" | "));
  ok(G, "PDF: sayfalar arası satırlar sırada, yinelenen tablo başlığı atlanır", cs.rows.length === 60 && cs.rows.at(-1).topic === "Örnek başlık 60");
}

/* ---------------- U9 Hata metinleri ---------------- */
{
  const G = "U9 hatalar";
  const codes = {
    "eski.xls": "xls", "sifreli.xlsx": "sifreli", "resim.xlsx": "resim", "sahte.pdf": "bozuk", "tablo.ods": "ods", "ods-adi-xlsx.xlsx": "ods",
    "kitap.xlsb": "xlsb", "bozuk.xlsx": "bozuk", "taranmis.pdf": "pdf-metin-yok", "kapanmayan-tirnak.csv": "csv-bozuk",
  };
  for (const [f, c] of Object.entries(codes)) {
    const e = await errOf(read(f));
    ok(G, `${f} → ${c}`, e instanceof lib.ReadError && e.code === c, e ? e.code ?? e.message : "hata yok");
  }
  const e = await errOf(read("kapanmayan-tirnak.csv"));
  eq(G, "CSV hatası satır numarası verir", e && e.detail, 4);
  ok(G, "hata metninde dosya içeriği yok", e && e.message === "csv-bozuk" && !/Gazlar|Kimya/.test(JSON.stringify(e)), e && e.message);
  const many = ["Tarih;Ders;Konu;Soru", ...Array.from({ length: 301 }, (_, i) => `15.12.2026;Fizik;Konu ${i};${10 + (i % 5)}`)].join("\n");
  const e2 = await errOf(lib.readProgramFile("cok.csv", enc(many), CTX));
  ok(G, "300'den fazla görev → cok-gorev (sayıyla)", e2 && e2.code === "cok-gorev" && e2.detail === 301, e2 && `${e2.code} ${e2.detail}`);
  const e3 = await errOf(lib.readProgramFile("bos.csv", enc("Gün;Ders;Konu\n"), CTX));
  ok(G, "yalnızca başlık → bos", e3 && e3.code === "bos", e3 && e3.code);
  const e4 = await errOf(lib.readProgramFile("x.csv", enc("merhaba dünya\nbu bir program değil\n"), CTX));
  ok(G, "program olmayan metin → baslik-yok", e4 && e4.code === "baslik-yok", e4 && e4.code);
  const past = await lib.readProgramFile("gecmis.csv", enc("Tarih;Ders;Konu\n01.12.2026;Fizik;Optik\n02.12.2026;Kimya;Gazlar\n"), CTX);
  eq(G, "tümü geçmiş günse hata değil, atlanma nedeni gösterilir", [past.rows.length, past.skipped.map((s) => s.reason)], [0, ["Geçmiş gün", "Geçmiş gün"]]);
}

/* ---------------- U10 Yeniden yorumlama ---------------- */
{
  const G = "U10 seçimler";
  const r = await read("belirsiz-sutun.csv");
  eq(G, "belirsiz alan listelenir", r.ambiguous, ["subject"]);
  ok(G, "belirsizken ders okunmaz (Matematik/Sayısal birleşmez)", r.rows.every((x) => x.subject === undefined));
  const m = [];
  for (const c of r.columns) m[c.index] = c.header === "Branş" ? null : c.field;
  const r2 = lib.interpretSource(r.source, { sheet: r.sheet, mapping: m }, CTX);
  eq(G, "koç Branş'ı 'Kullanma' yapınca dersler okunur", [r2.ambiguous, r2.rows.map((x) => x.subject), r2.rows.filter((x) => x.issues.length).length], [[], ["mat", "fiz"], 0]);
  const p = await read("program-satir.csv");
  const p2 = lib.interpretSource(p.source, { sheet: 0, minutesUnit: "saat" }, CTX);
  const ik = p2.rows.find((x) => x.topic === "İklim tipleri");
  eq(G, "birim 'saat' seçilince “2” = 120 dk, sorun kalkar", [ik.targetMinutes, issues(ik), p2.unitless], [120, [], 0]);
  eq(G, "birim değişince satırlar aynı kalır (koçun düzeltmeleri korunabilir)", p2.rows.map((x) => x.source), p.rows.map((x) => x.source));
  eq(G, "koçun birim seçimi yalnızca belirsiz süreye uygulanır (45, 165 dakika kalır)", [p2.rows.map((x) => x.targetMinutes), p2.rows.filter((x) => x.issues.some((i) => i.field === "minutes")).length], [[60, 90, 40, 45, 40, 165, 50, 120], 0]);
  const p3 = lib.interpretSource(p.source, { sheet: 0, minutesUnit: "dk" }, CTX);
  eq(G, "birim 'dakika' seçilince “2” sınır dışı (5–600) sorulur", issues(p3.rows.find((x) => x.topic === "İklim tipleri")), ["minutes"]);
  const s = await read("cok-sayfali.xlsx");
  eq(G, "çok sayfalı: yardım ve gizli sayfa listede yok", s.source.sheets.map((x) => x.name), ["Hafta A", "Hafta B", "Notlar"]);
  const s2 = lib.interpretSource(s.source, { sheet: 1 }, CTX);
  eq(G, "ikinci program sayfası seçilir", s2.rows.map((x) => [x.date, x.subject]), [["2026-12-17", "bio"], ["2026-12-18", "tar"]]);
  const e = await errOf(Promise.resolve().then(() => lib.interpretSource(s.source, { sheet: 2 }, CTX)));
  ok(G, "program olmayan sayfa seçilirse hata (eski sonuç korunur)", e && (e.code === "baslik-yok" || e.code === "bos"), e && e.code);

  // Arka plan yolu: sayfadaki yorumla aynı sonuç; durdurulan iş sonuç vermez; işçi ham tabloyu geri göndermez.
  const bg = await import(new URL("arka-plan.ts", L).href);
  const j = bg.startInterpret(r.source, { sheet: r.sheet, mapping: m }, CTX);
  const jr = await j.promise;
  eq(G, "startInterpret sayfadaki yorumla aynı satırları verir", [jr.rows.map((x) => [x.source, x.subject]), jr.source === r.source], [r2.rows.map((x) => [x.source, x.subject]), true]);
  const jc = bg.startInterpret(r.source, { sheet: r.sheet, mapping: m }, CTX);
  jc.cancel();
  ok(G, "durdurulan yeniden yorumlama sonuç vermez", (await errOf(jc.promise))?.code === "bozuk");
  const je = await errOf(bg.startInterpret(s.source, { sheet: 2 }, CTX).promise);
  ok(G, "arka plan yolunda da hata kodu döner", je && (je.code === "baslik-yok" || je.code === "bos"), je && je.code);
  const posted = [];
  globalThis.self = { postMessage: (x) => posted.push(x) };
  await import(new URL("okuyucu.worker.ts", L).href);
  await globalThis.self.onmessage({ data: { id: 7, source: r.source, opts: { sheet: r.sheet, mapping: m }, ctx: CTX } });
  await globalThis.self.onmessage({ data: { id: 8, source: s.source, opts: { sheet: 2 }, ctx: CTX } });
  delete globalThis.self;
  eq(G, "işçi: yorum sonucu ham tablo olmadan döner; hata yalnızca kodla döner", [posted[0].id, posted[0].ok, posted[0].res.source, posted[0].res.rows.length, posted[1].id, posted[1].ok, Object.keys(posted[1]).sort()], [7, true, undefined, r2.rows.length, 8, false, ["code", "detail", "id", "ok"]]);
}

/* ---------------- U11 Dışa aktar → içe aktar ---------------- */
{
  const G = "U11 aktarma";
  const labels = { subjects: ["Matematik", "Geometri", "Fizik", "Kimya", "Biyoloji", "Türkçe", "Tarih", "Coğrafya", "Genel"], types: ["Konu çalışması", "Soru çözümü", "Tekrar", "Deneme"], days: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"] };
  const tasks = [
    { date: "2026-12-14", weekday: "Pazartesi", dateLabel: "14.12.2026", subject: "Matematik", type: "Soru çözümü", topic: "Türev — zincir kuralı", title: "Türev 2. test", description: "Yanlışları işaretle; “kırmızı” kalem", targetQuestions: 40, targetMinutes: 60, status: "Bekliyor" },
    { date: "2026-12-15", weekday: "Salı", dateLabel: "15.12.2026", subject: "Türkçe", type: "Konu çalışması", topic: "Şiir: ölçü, uyak ve redif (ığüşöç)", targetMinutes: 45, status: "Taslak" },
    { date: "2026-12-16", weekday: "Çarşamba", dateLabel: "16.12.2026", subject: "Genel", type: "Deneme", topic: "TYT deneme", targetQuestions: 120, targetMinutes: 165, status: "Bekliyor" },
    { date: "2026-12-17", weekday: "Perşembe", dateLabel: "17.12.2026", subject: "Kimya", type: "Tekrar", topic: "=1+1 formül değil", targetMinutes: 30, status: "Bekliyor" },
    { date: "2026-12-18", weekday: "Cuma", dateLabel: "18.12.2026", subject: "", type: "Konu çalışması", topic: "Bilgi felsefesi", targetMinutes: undefined, status: "Taslak" },
  ];
  const bytes = lib.buildWeekXlsx(tasks, labels, "Program 14.12");
  const back = await lib.readProgramFile("aktarilan.xlsx", bytes, CTX);
  eq(G, "satır sayısı korunur", back.rows.length, 5);
  const keep = back.rows.slice(0, 4).map((r) => [r.date, r.subject, r.type, r.topic, r.title, r.description, r.targetQuestions, r.targetMinutes]);
  eq(G, "alanlar ve Türkçe karakterler korunur", keep, [
    ["2026-12-14", "mat", "soru", "Türev — zincir kuralı", "Türev 2. test", "Yanlışları işaretle; “kırmızı” kalem", 40, 60],
    ["2026-12-15", "tur", "konu", "Şiir: ölçü, uyak ve redif (ığüşöç)", undefined, undefined, undefined, 45],
    ["2026-12-16", "genel", "deneme", "TYT deneme", undefined, undefined, 120, 165],
    ["2026-12-17", "kim", "tekrar", "=1+1 formül değil", undefined, undefined, undefined, 30],
  ]);
  eq(G, "seçim bekleyen alanlar boş yazılır, yeniden sorulur", back.rows[4].issues.map((i) => i.field).sort(), ["subject"]);
  ok(G, "boş süre varsayılanla doldurulur ve not düşülür", back.rows[4].targetMinutes === lib.DEFAULT_MINUTES.konu && back.notes.some((n) => /Süresi yazılmamış 1/.test(n)), back.notes.join(" | "));
  const xml = new TextDecoder().decode(bytes);
  ok(G, "“=” ile başlayan metin formül olarak yazılmaz", !/<f>/.test(xml), "formül etiketi var");
  const again = lib.buildWeekXlsx(tasks, labels, "Program 14.12");
  ok(G, "aynı girdiden aynı dosya (kararlı)", Buffer.compare(Buffer.from(again), Buffer.from(bytes)) === 0);
  const tpl = lib.buildTemplateXlsx(labels);
  const tx = new TextDecoder("latin1").decode(tpl);
  ok(G, "şablonda üç sayfa (Program, Nasıl doldurulur, Örnek)", /sheet3\.xml/.test(tx));
  const te = await errOf(lib.readProgramFile("sablon.xlsx", tpl, CTX));
  ok(G, "boş şablon yüklenince örnek satırlar görev olmaz", te && te.code === "bos", te ? te.code : "hata yok");
}

/* ---------------- U12 Güvenlik ---------------- */
{
  const G = "U12 güvenlik";
  const r = grid([["Gün", "Ders", "Konu", "Açıklama"], ["Pazartesi", "Kimya", "<img src=x onerror=alert(1)> Asitler", "<script>alert(1)</script>"]]);
  eq(G, "HTML metin olarak kalır (arayüz kaçışlı gösterir)", [r.rows[0].topic, r.rows[0].description], ["<img src=x onerror=alert(1)> Asitler", "<script>alert(1)</script>"]);
  const d = grid([["Gün", "Ders", "Konu", "Soru"], ["Pazartesi", "Fizik", "Optik", "10"], ["Pazartesi", "Fizik", "optik", "10"], ["Salı", "Fizik", "Optik", "10"]]);
  eq(G, "yinelenen satır işaretlenir (büyük-küçük harf farkı önemsiz)", d.rows.map((x) => x.duplicateOf ?? null), [null, 2, null]);
  const big = "Ç".repeat(200);
  const l = grid([["Gün", "Ders", "Konu"], ["Pazartesi", "Fizik", big]]).rows[0];
  ok(G, "uzun konu kısaltılır, tamamı açıklamada", l.topic.length <= 80 && l.description.includes(big.slice(0, 150)), `${l.topic.length} / ${l.description?.length}`);
}

/* ---------------- U13 Performans ---------------- */
{
  const G = "U13 performans";
  const time = async (fn) => {
    const t0 = performance.now();
    const v = await fn();
    return [Math.round(performance.now() - t0), v];
  };
  const [tx, rx] = await time(() => read("buyuk-program.xlsx"));
  ok(G, `büyük Excel (4000 satır, ${(fx("buyuk-program.xlsx").length / 1024) | 0} KB): ${tx} ms`, tx < 4000 && rx.rows.length === 182, `${tx} ms`);
  const lines = ["Tarih;Ders;Tür;Konu;Soru sayısı;Süre (dk);Açıklama"];
  for (let i = 0; lines.join("\n").length < 4.5 * 1024 * 1024 && i < 200000; i += 500) {
    for (let k = i; k < i + 500; k++) {
      const day = new Date(Date.UTC(2026, 8, 7) + Math.floor(k / 20) * 86400000).toISOString().slice(0, 10).split("-").reverse().join(".");
      lines.push(`${day};Matematik;Soru;Sentetik konu ${k};${10 + (k % 30)};${30 + (k % 6) * 5};Sentetik açıklama metni ${k} ${"x".repeat(40)}`);
    }
  }
  const bigCsv = enc(lines.join("\n"));
  const [tc, rc] = await time(() => lib.readProgramFile("buyuk.csv", bigCsv, CTX));
  ok(G, `büyük CSV (${(bigCsv.length / 1048576).toFixed(1)} MB, ${lines.length - 1} satır, ilk 5000 okunur): ${tc} ms`, tc < 4000 && rc.warnings.some((w) => /ilk 5000 satırı/.test(w)), `${tc} ms ${rc.warnings.join(" | ")}`);
  const [tp, rp] = await time(() => read("cok-sayfa.pdf"));
  ok(G, `çok sayfalı PDF (5 sayfa, 60 satır): ${tp} ms`, tp < 4000 && rp.rows.length === 60, `${tp} ms`);
  timings = { xlsxMs: tx, csvMs: tc, csvBytes: bigCsv.length, pdfMs: tp };
}

/* ---------------- U14 Gerçek koç kullanımına benzeyen dosyalar (sentetik; olustur-gercekci.py / .cjs) ---------------- */
{
  const G = "U14 gerçekçi";
  const want = {
    "koc-haftalik-izgara.xlsx": { rows: 14, review: 5, skipped: 1 },
    "koc-izgara.pdf": { rows: 14, review: 5, skipped: 1 },
    "koc-liste.xlsx": { rows: 9, review: 2, skipped: 0 },
    "koc-google-sheets.csv": { rows: 6, review: 0, skipped: 0 },
    "koc-excel-tr.csv": { rows: 5, review: 0, skipped: 0 },
    "koc-word-tablo.pdf": { rows: 7, review: 1, skipped: 3 },
  };
  const got = {};
  for (const [f, w] of Object.entries(want)) {
    try {
      const r = (got[f] = await read(f));
      const g = { rows: r.rows.length, review: r.rows.filter((x) => x.issues.length).length, skipped: r.skipped.length };
      ok(G, `${f}: ${w.rows} satır, ${w.review} seçim, ${w.skipped} atlanan`, JSON.stringify(g) === JSON.stringify(w), JSON.stringify(g));
    } catch (e) {
      ok(G, f, false, e.code ?? e.message);
    }
  }
  const key = (x) => [x.date, x.subject ?? null, x.type, x.topic, x.targetQuestions ?? null, x.targetMinutes, x.issues.map((i) => i.field).join(",")];
  const gx = got["koc-haftalik-izgara.xlsx"];
  const gp = got["koc-izgara.pdf"];
  if (gx && gp) {
    eq(G, "ızgara: Excel ve PDF çıktısı aynı görevleri verir", gp.rows.map(key), gx.rows.map(key));
    ok(G, "ızgara: başlık ve öğrenci satırı görev olmaz", !gx.rows.some((x) => /PROGRAM|Öğrenci/i.test(x.topic)) && !gp.rows.some((x) => /PROGRAM|Öğrenci/i.test(x.topic)));
    ok(G, "ızgara PDF: başlık altındaki tarih satırı (14.12 …) görev olmaz", !gp.rows.some((x) => /^\d{1,2}\.\d{1,2}$/.test(x.topic) || /“\d{1,2}\.\d{1,2}”/.test(JSON.stringify(x.issues))), JSON.stringify(gp.rows[0]));
    eq(G, "ızgara: gün sütunları doğru tarihe yerleşir", [...new Set(gx.rows.map((x) => x.date))].sort(), ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
    ok(G, "ızgara: tabloya yayılmış not satırı görev olmaz, atlananlarda görünür", [gx, gp].every((r) => r.skipped.some((s) => /^Not satırı/.test(s.reason) && /^Not: Her gün/.test(s.text)) && !r.rows.some((x) => /Her gün 20 paragraf/.test(x.topic + (x.description ?? "")))), JSON.stringify(gp.skipped));
    ok(G, "ızgara: MOLA, “Paragraf …” ve “Tekrar: …” ders seçimi bekler (tahmin edilmez)", ["MOLA", "Paragraf", "Tekrar: Türev"].every((t) => gx.rows.find((x) => x.topic === t)?.issues.some((i) => i.field === "subject")));
    ok(G, "ızgara: “MAT – Türev 40 soru” kısaltmadan okunur", gx.rows.some((x) => x.subject === "mat" && x.topic === "Türev" && x.targetQuestions === 40 && !x.issues.length));
  }
  const li = got["koc-liste.xlsx"];
  if (li) {
    const by = (t) => li.rows.find((x) => x.topic === t);
    eq(G, "liste: gün yalnızca ilk satırda; alttaki satır aynı güne", by("Elektrik")?.date, "2026-12-14");
    eq(G, "liste: “1 saat 30 dk”, “45'”, “1,5 saat” süreleri", [by("Elektrik")?.targetMinutes, by("Üçgenler")?.targetMinutes, by("İntegral")?.targetMinutes], [90, 45, 90]);
    ok(G, "liste: TOPLAM satırı görev olmaz", !li.rows.some((x) => /toplam/i.test(x.topic)) && li.rows.length === 9);
    ok(G, "liste: “2x15” soru sayısı tahmin edilmez, seçim bekler", by("Mol kavramı")?.issues.some((i) => i.field === "questions"));
    ok(G, "liste: ikinci sayfa (“Geçen hafta”) okunmaz, not verilir", /2 program sayfası/.test(li.sourceNote ?? "") && !li.rows.some((x) => x.topic === "Limit"), li.sourceNote);
  }
  const gs = got["koc-google-sheets.csv"];
  if (gs) {
    ok(G, "Google E-Tablolar CSV: üst başlık satırı ve sondaki boş satırlar görev olmaz", gs.rows.length === 6 && !gs.rows.some((x) => /Hafta|örnek veri/.test(x.topic)));
    eq(G, "Google E-Tablolar CSV: tırnak içindeki satır sonu tek not", gs.rows.find((x) => x.topic === "Paragraf")?.description, "Süre tutarak çöz. Yanlışları deftere yaz.");
  }
  const tr = got["koc-excel-tr.csv"];
  if (tr) {
    eq(G, "Excel CSV (Windows-1254, CRLF): Türkçe karakterler", tr.rows.map((x) => x.topic), ["Olasılık", "Basınç", "Sözcükte anlam", "Kimyasal tepkimeler", "Osmanlı kuruluş"]);
    eq(G, "Excel CSV: saat aralığından süre", tr.rows.map((x) => x.targetMinutes), [90, 60, 45, 90, 60]);
  }
  const wd = got["koc-word-tablo.pdf"];
  if (wd) {
    ok(G, "Word PDF: giriş paragrafı ve tablo altı notlar görev olmaz", !wd.rows.some((x) => /ağırlık|kelime|dinlen|Genel notlar/i.test(x.topic + (x.subjectText ?? "") + JSON.stringify(x.issues))), JSON.stringify(wd.rows.slice(6)));
    eq(G, "Word PDF: tablo altı notlar atlananlarda", wd.skipped.map((s) => s.text), ["Genel notlar", "Her gün 20 dakika kelime çalış.", "Pazar günü dinlen."]);
    ok(G, "Word PDF: ayrı satıra düşen madde ders seçimi ve gün bekler (atanamaz)", wd.rows.filter((x) => x.issues.length).every((x) => x.issues.some((i) => i.field === "date") && x.issues.some((i) => i.field === "subject")), JSON.stringify(wd.rows.filter((x) => x.issues.length)));
    eq(G, "Word PDF: altı görev hazır", wd.rows.filter((x) => !x.issues.length).length, 6);
  }
  // Not satırı kuralının sınırları (yapay ızgara).
  const H = ["Gün", "Ders", "Konu", "Soru"];
  const a = grid([H, ["Pazartesi", "Matematik", "Türev", "20"], ["Pazar günü dinlen."], ["", "Fizik", "Optik", "10"]]);
  ok(G, "kural: gün adıyla başlayan not atlanır ve alttaki satırın gününü belirler", a.skipped.length === 1 && a.rows.at(-1)?.date === "2026-12-20", JSON.stringify([a.skipped, a.rows.at(-1)]));
  const b = grid([H, ["Pazartesi", "Matematik", "Türev", "20"], ["Genel notlar"], ["", "Fizik", "Optik", "10"]]);
  ok(G, "kural: gün olmayan not atlanır; alttaki günsüz satır üstteki günü almaz, gün seçimi bekler", b.skipped.length === 1 && b.rows.at(-1)?.issues.some((i) => i.field === "date"), JSON.stringify(b.rows.at(-1)));
  const c = grid([H, ["Pazartesi", "Matematik", "Türev", "20"], ["", "TYT Deneme", "TYT Deneme", ""]]);
  ok(G, "kural: yalnızca bazı sütunlara yayılmış birleştirme not sayılmaz", c.rows.length === 2 && c.skipped.length === 0, JSON.stringify(c));
  const d = grid([H, ["Pazartesi", "Matematik", "Türev", "20"], ["Not: hepsi", "Not: hepsi", "Not: hepsi", "Not: hepsi"]]);
  ok(G, "kural: bütün sütunlara yayılmış metin not satırıdır", d.rows.length === 1 && d.skipped.length === 1);
  const e = grid([["", "Pazartesi", "Salı", "Çarşamba"], ["", "14.12", "15.12", "16.12"], ["1. etüt", "Matematik türev 20 soru", "Fizik optik 10 soru", ""]]);
  ok(G, "kural: gün başlığının altındaki tarih satırı başlığın parçasıdır", e.rows.length === 2 && e.rows.every((x) => !x.issues.length), JSON.stringify(e.rows));
  const f = grid([["", "Pazartesi", "Salı", "Çarşamba"], ["", "15.12", "15.12", "16.12"], ["1. etüt", "Matematik türev 20 soru", "", ""]]);
  ok(G, "kural: alt satırdaki tarih gün adıyla çelişirse çelişki gösterilir", f.rows[0]?.issues.some((i) => /uyuşmuyor/.test(i.text)), JSON.stringify(f.rows[0]));
}

const failed = results.filter((r) => !r.pass);
const groups = [...new Set(results.map((r) => r.group))].map((g) => {
  const list = results.filter((r) => r.group === g);
  return `${g}: ${list.filter((r) => r.pass).length}/${list.length}`;
});
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ total: results.length, failed: failed.length, groups, timings, results }, null, 1));
console.log(`\n${groups.join("\n")}`);
console.log(`\n${results.length - failed.length}/${results.length} denetim geçti`);
console.log(`SONUÇ: ${failed.length ? "BAŞARISIZ" : "GEÇTİ"}`);
process.exitCode = failed.length ? 1 : 0;
