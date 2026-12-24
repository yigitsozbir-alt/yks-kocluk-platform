/**
 * Aydınlatma metni: sayfa ve pencere başlıkları ile adres.
 * Sunucu bileşenleri (sayfa üst verisi) ve istemci bileşenleri aynı sabitleri kullansın diye "use client"
 * olmayan bu modülde durur (Faz 1.2.1, #418 dersi: istemci modülünden bileşen dışı değer dışa aktarılmaz).
 *
 * Metnin kendisi ÖRNEK bir özettir; gerçek metin hukuk incelemesinden sonra yazılacaktır (SECURITY §13).
 */
export const NOTICE_PATH = "/aydinlatma";
export const NOTICE_TITLE = "Aydınlatma metni (özet, örnek)";
export const NOTICE_LEAD = "Gerçek metin hukuk incelemesinden sonra yazılacak.";
/** Metin değişince değişir; kayıtta hangi sürümün gösterildiği yazılır. */
export const NOTICE_VERSION = "örnek 1";
