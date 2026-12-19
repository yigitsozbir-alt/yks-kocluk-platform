"use client";
import { useEffect, useLayoutEffect } from "react";

/*
 * Faz 1.3 (INP) — kip pencereleri (Dialog, Sheet) açılırken tüm sayfanın stilinin yeniden hesaplanmasını önler.
 *
 * Sorun: Radix'in kip penceresi açılınca <body>'ye `pointer-events: none` yazılır (dışarıdaki tıklamaları kapatmak
 * için). Bu özellik kalıtıldığı için sayfadaki her öğenin stili yeniden hesaplanır. Pencerenin odak kapanı
 * (FocusScope) ilk alana odaklanırken bu hesabı hemen yaptırır: haftalık planda ~1.700 öğe, 4× yavaş işlemcide
 * 60–135 ms. Kaydırma kilidinin <body>'ye koyduğu CSS değişkeni de aynı etkiyi yapar;
 * o, globals.css'te kalıtılmayan olarak kaydedildi.
 *
 * Çözüm: pencere içeriği eklenirken, Radix'in kendi effect'lerinden önce (useLayoutEffect), <body>'nin doğrudan
 * çocuklarına satır içi `pointer-events: auto` yazılır. Değerleri zaten `auto` olduğu için bu yalnızca o birkaç öğeyi
 * etkiler; sonra <body>'deki değişiklik alt ağaca yayılmaz. Sayfanın arkası yine tıklanamaz: pencerenin kaplaması
 * (`fixed inset-0 z-50`, o da <body>'nin doğrudan çocuğudur ve burada `auto` alır) bütün görünümü örter.
 * Her açılışta henüz işaretlenmemiş çocuklar da işaretlenir: biri açıkken ikinci bir pencere açılırsa ikinci
 * kaplama da tıklamaları tutar (tests/modal.cjs bunu denetler).
 * (İlk denemede <html>'e öznitelik + `body > *` CSS kuralı kullanıldı; Chromium öznitelik değişince tüm alt ağacı
 * geçersiz saydığı için kazanç olmadı.)
 *
 * Yalnızca Dialog ve Sheet'te kullanılır. Kaplaması olmayan Select ve açılır menülerde kullanılmaz: orada <body>
 * kuralı, dışarıya tıklamanın alttaki düğmeye geçmesini önlemek için gereklidir.
 *
 * Geri alma, effect temizliğinde yapılır: Radix <body>'yi geri aldıktan sonra. İç içe pencereler için sayaç tutulur.
 */
let open = 0;
let saved: [HTMLElement, string][] = [];

export function ModalOpenMark() {
  useLayoutEffect(() => {
    open += 1;
    if (open === 1) saved = [];
    for (const el of Array.from(document.body.children)) {
      if (!(el instanceof HTMLElement) || el.style.pointerEvents) continue;
      saved.push([el, ""]);
      el.style.pointerEvents = "auto";
    }
  }, []);
  useEffect(
    () => () => {
      open = Math.max(0, open - 1);
      if (open === 0) {
        for (const [el, v] of saved) el.style.pointerEvents = v;
        saved = [];
      }
    },
    [],
  );
  return null;
}
