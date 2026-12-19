"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, ChevronDown, X } from "lucide-react";

/*
 * Faz 1.3 (İP-4) — gerçek cihaz testleri için tanılama paneli. Kayıt <head>'deki DIAG_BOOT_SCRIPT'te
 * (./boot-script.ts) tutulur; bu bileşen yalnızca gösterir. ?tani=1 yoksa hiçbir şey çizmez.
 * Sunucuda ve ilk istemci çiziminde null döner (hydration uyuşmazlığı olmaz); kayıt varsa mount'tan sonra görünür.
 */

type Tani = {
  hatalar: { t: string; sayfa: string; tur: string; m: string }[];
  lcp: number | null;
  cls: number;
  destek: Record<string, boolean>;
  bildir: (() => void) | null;
};

function tani(): Tani | undefined {
  return (window as unknown as { __tani?: Tani }).__tani;
}

function ortam() {
  const d = document.documentElement;
  return {
    "Tarayıcı (UA)": navigator.userAgent,
    "Görünüm alanı": `${window.innerWidth}×${window.innerHeight} CSS px · DPR ${window.devicePixelRatio}`,
    Ekran: `${screen.width}×${screen.height}`,
    Tema: d.classList.contains("dark") ? "koyu" : "açık",
    "Hareket azaltma": matchMedia("(prefers-reduced-motion: reduce)").matches ? "açık" : "kapalı",
    "Yazı tipi hazır": document.fonts ? document.fonts.status : "bilinmiyor",
    Dokunmatik: navigator.maxTouchPoints > 0 ? `evet (${navigator.maxTouchPoints} nokta)` : "hayır",
  };
}

export function DiagnosticPanel() {
  const [active, setActive] = useState(false);
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);
  const [copied, setCopied] = useState<"" | "ok" | "elle">("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const t = tani();
    if (!t) return;
    // Bildirim zamanlayıcıyla ertelenir: React çizimi sırasında gelen console.error içinden durum güncellemesi yapılmaz.
    t.bildir = () => window.setTimeout(() => setTick((n) => n + 1), 0);
    setActive(true);
    return () => {
      t.bildir = null;
    };
  }, []);

  if (!active) return null;
  const t = tani();
  if (!t) return null;
  const env = ortam();
  const lcpText = t.destek["largest-contentful-paint"] === false ? "bu tarayıcı ölçmüyor" : t.lcp == null ? "henüz yok" : `${t.lcp} ms`;
  const clsText = t.destek["layout-shift"] === false ? "bu tarayıcı ölçmüyor" : t.cls.toFixed(3);
  const report = [
    `YKS Koçluk 2.0 prototip — tanılama raporu (${new Date().toISOString()})`,
    `Sayfa: ${pathname}`,
    ...Object.entries(env).map(([k, v]) => `${k}: ${v}`),
    `İlk yükleme LCP: ${lcpText} · CLS (toplam): ${clsText}`,
    `Hatalar (${t.hatalar.length}):`,
    ...t.hatalar.map((h) => `  [${h.t}] ${h.sayfa} ${h.tur}: ${h.m}`),
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied("ok");
    } catch {
      // Yerel ağdaki http:// adresinde pano erişimi yoktur: metni seçip elle kopyalamaya bırak
      textRef.current?.focus();
      textRef.current?.select();
      setCopied("elle");
    }
  };
  const clear = () => {
    t.hatalar = [];
    sessionStorage.removeItem("yks2-tani-hata");
    setTick((n) => n + 1);
  };
  const stop = () => {
    sessionStorage.removeItem("yks2-tani");
    sessionStorage.removeItem("yks2-tani-hata");
    t.bildir = null;
    setActive(false);
  };

  const errCount = t.hatalar.length;
  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+5rem)] left-3 z-50 max-w-[calc(100vw-1.5rem)] md:bottom-4" data-diagnostics>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-dashed border-line-strong bg-raised px-3 text-meta font-medium text-fg shadow-md hover:bg-hover"
        >
          <Activity className="size-4" aria-hidden />
          Tanı · {errCount} hata
        </button>
      ) : (
        <section aria-label="Tanılama paneli" className="flex max-h-[70vh] w-[min(26rem,calc(100vw-1.5rem))] flex-col rounded-lg border border-dashed border-line-strong bg-raised text-meta text-fg shadow-md">
          <div className="flex items-center justify-between gap-2 border-b border-line-subtle py-1.5 pl-3 pr-1.5">
            <h2 className="font-semibold">Tanılama (yalnızca test)</h2>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setOpen(false)} aria-expanded className="inline-flex h-9 items-center gap-1 rounded-md px-2 hover:bg-hover">
                <ChevronDown className="size-4" aria-hidden /> Küçült
              </button>
              <button type="button" onClick={stop} className="inline-flex h-9 items-center gap-1 rounded-md px-2 hover:bg-hover">
                <X className="size-4" aria-hidden /> Kapat
              </button>
            </div>
          </div>
          <div className="flex min-h-0 flex-col gap-3 overflow-y-auto p-3">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-fg-secondary">Sayfa</dt>
              <dd className="break-all">{pathname}</dd>
              <dt className="text-fg-secondary">LCP (ilk yükleme)</dt>
              <dd className="num">{lcpText}</dd>
              <dt className="text-fg-secondary">CLS (toplam)</dt>
              <dd className="num">{clsText}</dd>
              {Object.entries(env).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-fg-secondary">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
            <div>
              <h3 className="mb-1 font-semibold">Hatalar ({errCount})</h3>
              {errCount ? (
                <ol className="flex flex-col gap-1">
                  {t.hatalar.map((h, i) => (
                    <li key={i} className="break-words rounded-md bg-subtle px-2 py-1">
                      <span className="num text-fg-secondary">{h.t}</span> · {h.sayfa} · <strong className="font-medium">{h.tur}</strong>: {h.m}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-fg-secondary">Bu sekmede kaydedilmiş hata yok.</p>
              )}
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-fg-secondary">Rapor metni (test kaydına yapıştırın)</span>
              <textarea ref={textRef} readOnly value={report} rows={4} className="w-full resize-y rounded-md border border-line bg-surface p-2 font-mono text-caption text-fg" />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={copy} className="inline-flex h-9 items-center rounded-md border border-line bg-surface px-3 font-medium hover:bg-hover">
                Raporu kopyala
              </button>
              <button type="button" onClick={clear} className="inline-flex h-9 items-center rounded-md px-3 hover:bg-hover">
                Hataları temizle
              </button>
              <span role="status" className="text-fg-secondary">
                {copied === "ok" ? "Kopyalandı." : copied === "elle" ? "Pano kullanılamıyor; metin seçildi, elle kopyalayın." : ""}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
