"use client";

import { usePathname } from "next/navigation";
import { CircleDashed } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { EKIP } from "@/lib/ekip";

/**
 * Faz 1.3 — ürün sahibi kararı: "Açık karar" rozetleri yalnızca yönetim ekranlarında (koç, kurum) ve
 * kurum içi test ekranlarında (`/tasarim`) görünür. Öğrenci ve veli deneyiminde — panelleri, herkese açık
 * sayfalar ve kayıt/giriş/davet akışları dahil — gösterilmez. Kural `tests/open-decisions.cjs` ile denetlenir.
 * Yayın derlemesinde hiçbir ekranda gösterilmez (src/lib/ekip.ts).
 * Not: "use client" modülü olduğu için buradan bileşen dışında bir şey dışa aktarılmaz (Faz 1.2.1, #418 dersi).
 */
const VISIBLE_SECTIONS = ["/koc", "/kurum", "/tasarim"];

function visibleOn(pathname: string | null): boolean {
  if (!EKIP || !pathname) return false;
  return VISIBLE_SECTIONS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Belgelerde karara bağlanmamış bir konuyu arayüzde işaretler. Ürün sahibinin ve ekibin prototipi
 * gözden geçirirken açık kararları ekranda görebilmesi içindir; son kullanıcı (öğrenci, veli) arayüzünde yer almaz.
 */
export function OpenDecision({ code, note, className }: { code: string; note: string; className?: string }) {
  const pathname = usePathname();
  if (!visibleOn(pathname)) return null;
  return (
    <Tooltip content={note}>
      <span
        tabIndex={0}
        data-open-decision={code}
        className={cn("inline-flex h-5 cursor-help items-center gap-1 whitespace-nowrap rounded-md border border-dashed border-warning-line bg-warning-bg px-1.5 align-middle text-caption font-medium text-warning", className)}
      >
        <CircleDashed className="size-3" aria-hidden />
        Açık karar · {code}
        <span className="sr-only">: {note}</span>
      </span>
    </Tooltip>
  );
}
