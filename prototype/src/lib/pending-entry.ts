/**
 * Bir ekrandan sonrakine taşınan, kullanıcının yazdığı değerler.
 *
 * Bu değerler bilerek adres çubuğuna (sorgu dizgisine) yazılmaz: adres, sayfa
 * isteğiyle birlikte barındırma sunucusuna gider ve sunucu günlüklerinde,
 * tarayıcı geçmişinde, paylaşılan bağlantılarda kalabilir. Burada yalnızca
 * bellekte tutulur; sayfa yenilenince ya da sekme kapanınca silinir.
 * Depolamaya (localStorage, sessionStorage, çerez) yazılmaz.
 */
let pendingEmail = "";
let pendingInviteCode = "";

export function setPendingEmail(value: string) {
  pendingEmail = value;
}

export function getPendingEmail() {
  return pendingEmail;
}

export function setPendingInviteCode(value: string) {
  pendingInviteCode = value;
}

export function getPendingInviteCode() {
  return pendingInviteCode;
}

export function clearPendingInviteCode() {
  pendingInviteCode = "";
}

/**
 * Kayıtta yaş grubundan çıkan "18 yaşından küçük" bilgisi; kurulumda koç atanırsa ilişkinin veli onayı bekleyip
 * beklemeyeceğini belirler. Doğum ayı ve yılı taşınmaz, yalnızca bu evet/hayır bilgisi bellekte tutulur.
 * Kurulum sayfası doğrudan açılırsa bilinmez (null); prototip o durumda örnek öğrencinin bilgisini kullanır.
 */
let pendingMinor: boolean | null = null;

export function setPendingMinor(value: boolean) {
  pendingMinor = value;
}

export function getPendingMinor() {
  return pendingMinor;
}
