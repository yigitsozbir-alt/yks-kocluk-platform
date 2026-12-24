// Kullanıcıya görünmemesi gereken iç kodlar: karar numarası, belge bölümü, sürüm aşaması.
// Aynı deseni ekranları gezen yetki.cjs ile kaynaktaki metinleri tarayan birim/ic-kodlar.test.mjs kullanır.
const INTERNAL = /\b(?:R\d|MVP|RLS|(?:[A-Z]{1,3}-?)?Q-?\d+|K\d|J\d|S\d|D-\d+|FR-[A-Z]+-\d+|K-S\d+|Faz \d)\b|§\s?\d|[Aa]çık karar/;

const CODES = ["yok (Q-12)", "S-Q14 beklemede", "Bu açık karar.", "SECURITY §2.4", "S1 aşamasında", "Faz 2’de gelir"];
const PLAIN = ["AYT Sayısal", "2026 YKS", "3 öğrenci · %40", "A4 kâğıt", "Karar açık ve net", "TYT 1. deneme"];

/** Karşı denetim: desenin kaçırdığı kodlar ve yanlış yakaladığı düz metinler. Boş olmalıdır. */
const misses = () => [...CODES.filter((t) => !INTERNAL.test(t)), ...PLAIN.filter((t) => INTERNAL.test(t))];

/** Metindeki ilk kodu çevresiyle döndürür; yoksa null. */
const findCode = (text) => text.match(new RegExp(`.{0,40}(?:${INTERNAL.source}).{0,30}`))?.[0] ?? null;

module.exports = { misses, findCode };
