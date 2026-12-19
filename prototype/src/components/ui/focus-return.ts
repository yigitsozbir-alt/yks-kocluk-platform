"use client";
import { useRef } from "react";

/*
 * Faz 1.3 — kip pencere kapanınca odağı onu açan öğeye geri verir (WCAG 2.4.3, ARIA APG "Dialog").
 *
 * Radix Dialog bunu yalnızca pencere `<Dialog.Trigger>` ile açıldıysa yapar. Bu prototipteki pencerelerin çoğu
 * programla (`open` durumuyla) açılır; Radix'in tetikleyici referansı boş kaldığı için odak Faz 1.0'dan beri
 * <body>'ye düşüyordu (tests/modal.cjs yakaladı). Çözüm: açılış anında odaktaki öğe saklanır, kapanışta ona dönülür.
 *
 * Panelden panele geçişte (ör. görev ayrıntısı → "Düzenle" → form) ilk panel kapanırken ikincisi açıktır: odak
 * ikinci panele aittir, dokunulmaz. İkinci panel açılırken odaktaki öğe silinmiş olduğundan (<body>) zincirin ilk
 * hedefi kullanılır; form kapanınca odak görev satırına döner.
 *
 * Açan öğe pencere açıkken DOM'dan kalktıysa (ör. onaylanan bir silmeyle satırı gitti) odak <body>'ye düşmesin diye
 * yedek hedefe gider: sayfada `data-focus-fallback` işaretli öğe varsa o (ör. listenin başlığı), yoksa ana içerik
 * (`main#icerik`). Yedek yalnızca açan öğe bu açılışta gerçekten yakalandıysa kullanılır; yakalanamadıysa
 * (düğmenin tıklamayla odak almadığı tarayıcılar) karar Radix'e bırakılır, <Dialog.Trigger> dönüşü bozulmaz.
 */
let lastTarget: HTMLElement | null = null;

export function useFocusReturn() {
  const target = useRef<HTMLElement | null>(null);
  const captured = useRef(false);
  return {
    onOpenAutoFocus: () => {
      const el = document.activeElement;
      const usable = el instanceof HTMLElement && el !== document.body && el.isConnected;
      target.current = usable ? el : lastTarget;
      captured.current = usable;
      if (usable) lastTarget = el;
    },
    onCloseAutoFocus: (event: Event) => {
      if (document.querySelector('[role="dialog"][data-state="open"]')) {
        event.preventDefault();
        return;
      }
      const el = target.current;
      if (el?.isConnected) {
        event.preventDefault();
        el.focus();
        return;
      }
      if (!captured.current || !el) return;
      const fallback = document.querySelector<HTMLElement>("[data-focus-fallback]") ?? document.getElementById("icerik");
      if (fallback) {
        event.preventDefault();
        // Ana içerik sayfa boyundadır: odaklanırken sayfa başa kaymasın.
        fallback.focus({ preventScroll: fallback.id === "icerik" });
      }
    },
  };
}
