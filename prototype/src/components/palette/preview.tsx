"use client";

/**
 * Faz 1.1 palet önizlemesi (Faz 1.2'den beri karar arşivi; varsayılan = A). Varsayılan görünüm DEĞİŞMEZ: bir palet yalnızca URL'de ?palet=a|b|c
 * olduğunda ve yalnızca o sekme/çerçeve için uygulanır. Hiçbir tercih kaydedilmez (localStorage'a
 * yazılmaz); ?tema=light|dark de next-themes'in kayıtlı tercihini değiştirmeden geçici olarak zorlar.
 */
import { useEffect, useState } from "react";
import { FlaskConical, X } from "lucide-react";

export type PaletteId = "a" | "b" | "c";
export const PALETTE_IDS: PaletteId[] = ["a", "b", "c"];

export interface PreviewParams {
  palette?: PaletteId;
  theme?: "light" | "dark";
  framed: boolean;
}

export function readPreviewParams(): PreviewParams {
  if (typeof window === "undefined") return { framed: false };
  const q = new URLSearchParams(window.location.search);
  const p = q.get("palet");
  const t = q.get("tema");
  return {
    palette: p && (PALETTE_IDS as string[]).includes(p) ? (p as PaletteId) : undefined,
    theme: t === "light" || t === "dark" ? t : undefined,
    framed: q.get("cerceve") === "1" || window.self !== window.top,
  };
}

// <head> içindeki erken palet betiği (PALETTE_BOOT_SCRIPT) ./boot-script.ts dosyasındadır; sunucu HTML'ine
// src/app/early-scripts.tsx ile, React ağacının dışında eklenir. Buraya ya da kök düzene geri taşımayın
// (Faz 1.2.1 ve 11 Aralık 2026 dersleri: React #418).

export function usePreviewParams() {
  const [params, setParams] = useState<PreviewParams>({ framed: false });
  useEffect(() => {
    const p = readPreviewParams();
    if (p.palette) document.documentElement.setAttribute("data-palette", p.palette);
    setParams(p);
  }, []);
  return params;
}

const NAMES: Record<PaletteId, string> = { a: "A · İndigo", b: "B · Lacivert", c: "C · Zümrüt" };

/** Yeni sekmede açılan önizlemede, bunun geçici olduğunu söyleyen küçük şerit. Çerçevede gösterilmez. */
export function PreviewChip({ params }: { params: PreviewParams }) {
  if (!params.palette || params.framed) return null;
  const exit = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("palet");
    url.searchParams.delete("tema");
    window.location.assign(url.toString());
  };
  return (
    <div role="status" className="fixed bottom-[calc(env(safe-area-inset-bottom)+5rem)] left-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-lg border border-dashed border-line-strong bg-raised py-1.5 pl-3 pr-1.5 text-meta text-fg-secondary shadow-md md:bottom-4">
      <FlaskConical className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0">
        Palet önizlemesi: <strong className="font-medium text-fg">{NAMES[params.palette]}</strong>
        {params.theme ? ` · ${params.theme === "dark" ? "koyu" : "açık"}` : ""} — yalnızca bu sekme
      </span>
      <button type="button" onClick={exit} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 font-medium text-fg hover:bg-hover">
        <X className="size-4" aria-hidden /> Çık
      </button>
    </div>
  );
}
