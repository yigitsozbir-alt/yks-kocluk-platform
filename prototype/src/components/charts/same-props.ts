/**
 * Faz 1.3 (INP): grafiklerin gereksiz yeniden çizimini önleyen karşılaştırma.
 *
 * Bellek içi depo tek bir bağlamdır; bir görev işaretlenince o bağlamı okuyan her ekran yeniden oluşturulur.
 * Çağıran bileşen grafik verisini her seferinde yeni bir dizi olarak ürettiği için `React.memo`'nun varsayılan
 * (kimlik) karşılaştırması işe yaramaz. Grafik verisi küçük (en çok birkaç düzine nokta) olduğundan değer
 * karşılaştırması ucuzdur ve Recharts'ın tüm grafiği yeniden hesaplamasından çok daha hızlıdır.
 *
 * İşlev (ör. olay işleyicisi) içeren özelliklerde kullanmayın: JSON karşılaştırması işlevleri yok sayar.
 */
export function sameChartProps<P extends object>(a: P, b: P): boolean {
  const ka = Object.keys(a) as (keyof P)[];
  if (ka.length !== Object.keys(b).length) return false;
  for (const k of ka) {
    const x = a[k];
    const y = b[k];
    if (x === y) continue;
    if (typeof x !== "object" || typeof y !== "object" || x === null || y === null) return false;
    if (JSON.stringify(x) !== JSON.stringify(y)) return false;
  }
  return true;
}
