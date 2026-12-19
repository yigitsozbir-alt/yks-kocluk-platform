/**
 * <head> içinde, boyamadan önce çalışan küçük betik: ?palet=a|b|c önizlemesinde palet özniteliğini erkenden koyar.
 *
 * Bu dosya bilerek "use client" İÇERMEZ; düz bir dize sabitidir.
 *
 * Yerleşim (11 Aralık 2026): betik kök düzenin (layout.tsx) React ağacında DEĞİLDİR; src/app/early-scripts.tsx onu
 * sunucu HTML'inin <head> bölümüne React'in dışında ekler. İki ders bu yerleşimi belirledi:
 * - Faz 1.2.1: dize "use client" modülünden sunucu bileşenine geçince istemci modülü referansı oluyor, <head>
 *   hydration'ı o modülün JS parçalarını bekliyor ve parçalar geç gelince React #418 oluşuyordu.
 * - 11 Aralık 2026: kök düzende <head> çocuğu olarak durduğunda, barındırmanın <head> içine eklediği satır sonu + yorum
 *   yüzünden React sıralı eşlemeyi yapamıyor ve aynı #418 her sayfada oluşuyordu.
 * Denetim: tests/hydration.cjs (statik denetim + geciktirilmiş parça ve "barindirma" senaryoları).
 */
export const PALETTE_BOOT_SCRIPT =
  "try{var p=new URLSearchParams(location.search).get('palet');if(p==='a'||p==='b'||p==='c')document.documentElement.setAttribute('data-palette',p)}catch(e){}";
