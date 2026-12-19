/** Sınıf adlarını birleştirir; yanlış değerleri atlar. Çakışan sınıflar bileşen tasarımıyla önlenir. */
export function cn(...parts: Array<string | false | null | undefined | 0>): string {
  return parts.filter(Boolean).join(" ");
}
