"use client";
import { Toast as T } from "radix-ui";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ToastTone = "success" | "info" | "warning" | "danger";

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** Basılınca bildirim kapanır; `onClick` içinde `preventDefault` çağrılırsa açık kalır. */
  action?: { label: string; onClick: (e: MouseEvent) => void };
  duration?: number;
}

interface Item extends ToastOptions {
  id: number;
  open: boolean;
}

const ToastCtx = createContext<((o: ToastOptions) => void) | null>(null);

const ICON: Record<ToastTone, ReactNode> = {
  success: <CircleCheck className="size-[18px] text-success" aria-hidden />,
  info: <Info className="size-[18px] text-info" aria-hidden />,
  warning: <TriangleAlert className="size-[18px] text-warning" aria-hidden />,
  danger: <CircleAlert className="size-[18px] text-danger" aria-hidden />,
};

/** Bildirimin kaçınacağı alt işlem alanlarının işareti: alt sekme çubuğu, pencere ve çekmece alt bölümü, sabit kaydet çubuğu, yüzen düğme. */
export const ALT_EYLEM = { "data-alt-eylem": "" } as const;

/**
 * Telefonda (768 px altı) bildirimler ekranın altında, tam genişlikte çıkar. Altta görünen işlem alanlarının
 * (`data-alt-eylem`) üstünde dururlar ki alt düğmeleri kapatmasınlar. Ölçüm yalnızca bildirim açıkken yapılır;
 * kapanmakta olan pencere sayılmaz. Tablet ve masaüstünde konum değişmez (sağ alt köşe).
 */
function useBottomClearance(active: boolean) {
  const [bottom, setBottom] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!active) return;
    const wide = window.matchMedia("(min-width: 768px)");
    const measure = () => {
      if (wide.matches) return setBottom(null);
      const h = window.innerHeight;
      let top = h;
      for (const el of document.querySelectorAll<HTMLElement>("[data-alt-eylem]")) {
        if (el.closest('[role="dialog"][data-state="closed"]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.top >= h || r.top < h / 2) continue;
        top = Math.min(top, r.top);
      }
      setBottom(top < h ? Math.ceil(h - top) + 8 : null);
    };
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state", "class", "hidden"] });
    window.addEventListener("resize", later);
    window.addEventListener("scroll", later, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      window.removeEventListener("resize", later);
      window.removeEventListener("scroll", later, { capture: true });
    };
  }, [active]);
  return active ? bottom : null;
}

/** Bildirimdeki düğmenin dokunma alanı telefonda 44 px'tir. Eksi kenar boşluğu farkı geri alır: bildirimin boyu ve yazının yeri değişmez. */
const ACTION_PHONE = "max-md:-my-1.5 max-md:h-control-lg pointer-coarse:-my-1.5 pointer-coarse:h-control-lg";

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const bottom = useBottomClearance(items.length > 0);
  const toast = useCallback((o: ToastOptions) => {
    setItems((prev) => [...prev.slice(-2), { ...o, id: Date.now() + Math.random(), open: true }]);
  }, []);
  const ctx = useMemo(() => toast, [toast]);
  return (
    <ToastCtx.Provider value={ctx}>
      <T.Provider swipeDirection="right" duration={5000} label="Bildirim">
        {children}
        {items.map((it) => (
          <T.Root
            key={it.id}
            open={it.open}
            duration={it.duration ?? (it.action ? 7000 : 4500)}
            onOpenChange={(open) => {
              if (!open) {
                setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, open: false } : x)));
                setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== it.id)), 300);
              }
            }}
            className="anim-toast pointer-events-auto flex w-full items-start gap-3 rounded-card border border-line bg-raised p-3.5 pr-2.5 shadow-popover data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=end]:hidden"
          >
            <span className="mt-0.5">{ICON[it.tone ?? "success"]}</span>
            <div className="min-w-0 flex-1">
              <T.Title className="text-sm font-medium text-fg">{it.title}</T.Title>
              {it.description ? <T.Description className="mt-0.5 text-meta leading-snug text-fg-secondary">{it.description}</T.Description> : null}
            </div>
            {it.action ? (
              <T.Action altText={it.action.label} asChild>
                <button type="button" onClick={it.action.onClick} className={cn("h-8 shrink-0 rounded-md px-2.5 text-meta font-semibold text-link hover:bg-hover", ACTION_PHONE)}>
                  {it.action.label}
                </button>
              </T.Action>
            ) : null}
            <T.Close aria-label="Bildirimi kapat" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-fg">
              <X className="size-4" aria-hidden />
            </T.Close>
          </T.Root>
        ))}
        <T.Viewport
          className={cn(
            "fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[80] m-0 flex list-none flex-col gap-2 outline-none",
            "md:inset-x-auto md:bottom-5 md:right-5 md:w-[380px]",
          )}
          style={bottom != null ? { bottom } : undefined}
        />
      </T.Provider>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const t = useContext(ToastCtx);
  if (!t) throw new Error("useToast, ToastProvider içinde kullanılmalı");
  return t;
}
