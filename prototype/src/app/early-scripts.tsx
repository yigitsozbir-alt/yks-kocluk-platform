"use client";
import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";
import { THEME_BOOT_SCRIPT } from "@/components/theme/boot-script";
import { PALETTE_BOOT_SCRIPT } from "@/components/palette/boot-script";
import { DIAG_BOOT_SCRIPT } from "@/components/diagnostics/boot-script";
import { HERO_PRELOAD_SCRIPT } from "@/components/public/landing/hero-photo";

/**
 * Erken betikler: sunucu HTML'inin <head> bölümüne, React ağacının DIŞINDA eklenir (useServerInsertedHTML).
 * Bileşen DOM'a hiçbir şey çizmez; betikler yalnızca sunucuda üretilen HTML'de yer alır ve React onları devralmaz.
 *
 * Neden böyle:
 * 1) Betikler <head> içinde, <body> oluşmadan önce çalışmalı (tema, palet önizlemesi, tanılama kaydı): ilk kare doğru
 *    görünümle boyanır.
 * 2) Kök düzende (layout.tsx) <head> öğesi OLMAMALI. Barındırma hizmeti (Netlify) her HTML yanıtında <head> içine, ilk
 *    <meta>'dan sonra bir satır sonu ve bir yorum ekliyor. React, <head>'in kendi çizdiği sıralı çocuklarını (satır içi
 *    <script> gibi) devralırken araya giren metin düğümünü atlayamıyor → React #418; tüm kök istemcide yeniden çiziliyor
 *    (koyu temada açık renk parlaması, sayfa hazır olmadan yazılan metnin ve odağın kaybı). Buradaki betikler React
 *    ağacında olmadığı için eşlenmez; <head> içine ne eklenirse eklensin hydration etkilenmez.
 *
 * Kural: bu betikleri kök düzene <head> çocuğu olarak ya da <body> başına React öğesi olarak geri TAŞIMA.
 * Denetim: tests/hydration.cjs (statik denetim + "barindirma" senaryosu + kare ölçümü).
 */
export function EarlyScripts() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    // Akış sırasında bu işlev birden çok kez çağrılabilir; betikler yalnızca ilk çağrıda verilir.
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <>
        {/* Tema: seçili tema <body> oluşmadan uygulanır. Ardından, aynı betikte, yalnızca seçili tema sistem temasından
            farklıysa ana sayfanın giriş fotoğrafı doğru temanın dosyasıyla önyüklenir; öteki durumda HTML'deki bildirimsel
            önyükleme yeter (hero-photo.ts, photo.tsx). Ayrı bir <script> değil: erken betiklerin sayısı ve sırası yayın
            denetiminde ve tests/hydration.cjs'de sabittir. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT + HERO_PRELOAD_SCRIPT }} />
        {/* Faz 1.1: ?palet= önizlemesi (yalnızca o sekme). Varsayılan görünümü etkilemez. */}
        <script dangerouslySetInnerHTML={{ __html: PALETTE_BOOT_SCRIPT }} />
        {/* Faz 1.3: ?tani=1 ile gerçek cihaz tanılama kaydı (yalnızca o sekme). Parametre yoksa hiçbir şey yapmaz. */}
        <script dangerouslySetInnerHTML={{ __html: DIAG_BOOT_SCRIPT }} />
      </>
    );
  });
  return null;
}
