"use client";

import { forwardRef, memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { SITE_WRAP } from "@/components/shell/preview-strip";
import { cn } from "@/lib/cn";
import { PhoneFrame } from "./device-frame";
import { ShotPicture } from "./shot";
import { SHOTS, type ShotId, type ShotTheme } from "./shots";

/**
 * 2. Uygulama tanıtımı: öğrenci panelinin beş adımı, gerçek ekranlarla.
 *
 * İki düzen var, ikisi de aynı içeriği taşır:
 * - Alt alta (varsayılan): sunucudan gelen HTML budur. Her adımın yanında kendi ekranı durur. Hareket azaltma
 *   isteyenler, yüksekliği 560 px'ten kısa ekranlar ve JavaScript'in yüklenmediği durum bu düzende kalır.
 * - Kaydırmalı: yükleme bitince açılır. Sahne üst çubuğun altında sabit kalır; sayfa kaydırıldıkça telefonun
 *   içindeki ekran şeridi yukarı kayar, numara ve büyük başlık adımla birlikte değişir. Her an tek mesaj görünür.
 *   Otomatik ilerleme yoktur; kaydırma hızına dokunulmaz. Numaraya basınca o adımın kaydırma konumuna gidilir.
 *
 * Performans: yalnızca şeridin `transform` değeri değişir (yerleşim hesabı yok). Kaydırma dinleyicisi bölüm
 * ekrana bir ekran boyu yaklaştığında açılır, uzaklaşınca kapanır; ekran görüntüleri de o anda, yalnızca etkin
 * tema için yüklenir.
 */

const STEPS: readonly { title: string; text: string; shots: readonly ShotId[] }[] = [
  {
    title: "Kişisel öğrenci paneli",
    text: "Bugün ekranında günün görevleri, çalışma süren, çözdüğün soru sayısı ve hedefin bir arada.",
    shots: ["bugun"],
  },
  {
    title: "Günlük çalışma planı",
    text: "Hafta günlere bölünür; her görevde ders, soru sayısı ve süre yazar. Bitirdiğin görevi işaretlersin.",
    shots: ["plan"],
  },
  {
    title: "Deneme ve net analizi",
    text: "Deneme sonuçlarını girersin. Netlerin hesaplanır, toplam net eğilimi grafikte görünür.",
    shots: ["denemeler"],
  },
  {
    title: "Akademik gelişim takibi",
    text: "Hedef kartı TYT ve AYT netlerini hedefinle karşılaştırır, hedefe kalan neti gösterir.",
    shots: ["hedef"],
  },
  {
    title: "Koçla mesajlaşma, veliyle onay",
    text: "Koçunla birebir yazışırsın; velin bu mesajları göremez. 18 yaşından küçüksen koçluk velinin onayıyla başlar.",
    shots: ["mesaj", "veli-izin"],
  },
];

/** Telefondaki şeridin ekranları (6) ve ait oldukları adım. Şerit `h-[600%]`, her ekran `h-1/6`: sayı değişirse ikisi de değişmeli. */
const SCREENS = STEPS.flatMap((s, step) => s.shots.map((id) => ({ id, step })));
const LAST = SCREENS.length - 1;
/** Her geçişte ekranın yerinde durduğu pay: kaydırmanın ilk ve son %30'unda ekran durur, ortadaki %40'ta kayar. */
const HOLD = 0.3;
/** Bölümün yüksekliği: bir ekran (sabit kalan sahne) + her geçiş için 0,7 ekran kaydırma. */
const TRACK_HEIGHT = `calc(${100 + LAST * 70}svh - 4rem)`;
const SCROLL_QUERY = "(prefers-reduced-motion: no-preference) and (min-height: 560px)";

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => x * x * (3 - 2 * x);

const TEXT_LINK = "inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4 hover:decoration-2";

/**
 * Adım numarası, optik formdaki cevap yuvarlağı gibi: doldurulan (etkin) dolu indigo, geçilenler açık ton,
 * gelecekler boş halka. Renk tek başına bilgi taşımaz: etkin olan aria-current ile de bildirilir.
 */
type NumTone = "plain" | "active" | "done" | "next";
const NUM_TONE: Record<NumTone, string> = {
  plain: "border-primary-subtle-line bg-primary-subtle text-on-primary-subtle",
  active: "border-primary bg-primary text-on-primary",
  done: "border-primary-subtle-line bg-primary-subtle text-on-primary-subtle",
  next: "border-line-strong bg-surface text-fg-secondary",
};

function Num({ n, tone, className }: { n: number; tone: NumTone; className?: string }) {
  return (
    <span className={cn("num inline-flex shrink-0 items-center justify-center rounded-full border-2 font-semibold transition-colors duration-200", NUM_TONE[tone], className)}>
      {n}
    </span>
  );
}

const toneFor = (i: number, active: number): NumTone => (i === active ? "active" : i < active ? "done" : "next");

export function AppTour() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState(false);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { resolvedTheme, forcedTheme } = useTheme();
  const theme: ShotTheme = (forcedTheme ?? resolvedTheme) === "dark" ? "koyu" : "acik";

  // Düzen değişince bölümün yüksekliği değişir. Bölüm ekranın üstünde kaldıysa (ör. sayfa #sss ile açıldı) aşağıdaki
  // içerik yerinde dursun diye kaydırma konumu aynı fark kadar düzeltilir. Bu etki, düzeni seçen etkiden ÖNCE
  // tanımlanır: ilk işlemede boş geçer, düzen değiştikten sonraki işlemede çalışır.
  const modeRef = useRef(false);
  const pending = useRef<{ mode: boolean; bottom: number } | null>(null);
  useLayoutEffect(() => {
    const p = pending.current;
    const sec = sectionRef.current;
    if (!p || p.mode !== scroll || !sec) return;
    pending.current = null;
    const d = sec.getBoundingClientRect().bottom - p.bottom;
    if (d) window.scrollBy({ top: d, behavior: "instant" });
  }, [scroll]);

  useLayoutEffect(() => {
    const mq = window.matchMedia(SCROLL_QUERY);
    const sync = () => {
      const next = mq.matches;
      const sec = sectionRef.current;
      if (sec && next !== modeRef.current) {
        const r = sec.getBoundingClientRect();
        pending.current = r.top < 0 ? { mode: next, bottom: r.bottom } : null;
      }
      modeRef.current = next;
      setScroll(next);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Bölüm ekrana bir ekran boyu yaklaşınca: ekranlar yüklenir, kaydırma dinleyicisi açılır.
  useEffect(() => {
    const el = trackRef.current;
    if (!scroll || !el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const on = !!e?.isIntersecting;
        setInView(on);
        if (on) setLoaded(true);
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [scroll]);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!scroll || !inView || !track || !stage) return;
    let raf = 0;
    let top = 0;
    const measure = () => {
      top = parseFloat(getComputedStyle(stage).top) || 0;
    };
    const update = () => {
      raf = 0;
      const r = track.getBoundingClientRect();
      const range = r.height - stage.offsetHeight;
      const s = (range > 0 ? clamp01((top - r.top) / range) : 0) * LAST;
      const k = Math.min(Math.floor(s), LAST - 1);
      const pos = k + smooth(clamp01((s - k - HOLD) / (1 - 2 * HOLD)));
      const strip = stripRef.current;
      if (strip) strip.style.transform = `translate3d(0, ${(-pos * 100) / SCREENS.length}%, 0)`;
      setActive(SCREENS[Math.round(pos)]!.step);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [scroll, inView]);

  /** Adımın ilk ekranının tam durduğu kaydırma konumuna gider. */
  const goTo = (step: number) => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const screen = SCREENS.findIndex((x) => x.step === step);
    const r = track.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    const range = r.height - stage.offsetHeight;
    window.scrollTo({ top: Math.round(window.scrollY + r.top - top + (screen / LAST) * range), behavior: "smooth" });
  };

  return (
    <section ref={sectionRef} id="tanitim" aria-labelledby="tanitim-baslik" data-tour-mode={scroll ? "scroll" : "stack"} className="border-y border-line-subtle bg-surface">
      <div className={cn(SITE_WRAP, "pt-16 sm:pt-24")}>
        <h2 id="tanitim-baslik" className="text-headline font-semibold text-fg">
          Tüm süreç tek platformda
        </h2>
        <p className="mt-4 max-w-2xl text-lead text-fg-secondary">
          Öğrenci panelinin beş ana ekranı. Görüntüler prototipin kendisinden alındı; içlerindeki ad, net ve tarihler örnek veridir.
        </p>
        <a href="#roller" className={cn(TEXT_LINK, "text-sm")}>
          Tanıtımı geç
        </a>
      </div>

      {!scroll ? (
        // Alt alta düzen bir akış şeridi gibi okunur: geniş ekranda üç sütun, iki ekranlı son adım iki sütun kaplar.
        // Telefonda her adımın önce metni, sonra ekranı gelir.
        <ol className={cn(SITE_WRAP, "grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-14 pb-16 pt-10 sm:pb-24 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-10")}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={cn("flex flex-col gap-6 md:flex-col-reverse md:justify-end", s.shots.length > 1 && "md:col-span-2")}>
              <div>
                <div className="flex items-center gap-4">
                  <Num n={i + 1} tone="plain" className="size-10 text-sm" />
                  <h3 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl md:text-xl xl:text-2xl">{s.title}</h3>
                </div>
                <p className="mt-3 max-w-md text-body text-fg-secondary sm:text-lead md:pl-14">{s.text}</p>
              </div>
              <div className="flex justify-center gap-4 sm:gap-6 md:justify-start md:pl-14">
                {s.shots.map((id) => (
                  <PhoneFrame key={id} shot={id} sizes="13rem" className={s.shots.length > 1 ? "w-[min(13rem,45%)]" : "w-52 max-w-[60%] md:max-w-none"} />
                ))}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div ref={trackRef} className="relative mt-4" style={{ height: TRACK_HEIGHT }} data-tour-track="">
          <div ref={stageRef} className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden" data-tour-step={active}>
            <div
              className={cn(
                SITE_WRAP,
                "grid h-full grid-rows-[auto_minmax(0,1fr)] gap-5 py-5 md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-1 md:items-center md:gap-12 md:py-10 lg:gap-20",
              )}
            >
              <div>
                <div role="group" aria-label="Tanıtım adımları" className="flex gap-2 sm:gap-3">
                  {STEPS.map((s, i) => (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={i === active ? "step" : undefined}
                      aria-label={`${i + 1}. adım: ${s.title}`}
                      className="group rounded-full"
                    >
                      <Num n={i + 1} tone={toneFor(i, active)} className="size-11 text-sm group-hover:border-primary" />
                    </button>
                  ))}
                </div>
                {/* Beş adım aynı hücrede üst üste durur: hücre en uzun metne göre boyutlanır, telefon zıplamaz.
                    Etkin olmayanlar saydamdır ama ekran okuyucu beşini de sırayla okur. */}
                <ol className="mt-5 grid md:mt-10">
                  {STEPS.map((s, i) => (
                    <li
                      key={s.title}
                      className={cn("[grid-area:1/1] transition-opacity duration-200", i === active ? "opacity-100" : "pointer-events-none opacity-0")}
                    >
                      <h3 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl lg:text-4xl lg:leading-tight">{s.title}</h3>
                      <p className="mt-2 max-w-md text-body text-fg-secondary sm:text-lead md:mt-4">{s.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="grid min-h-0 place-items-center md:h-full">
                <TourPhone ref={stripRef} theme={theme} loaded={loaded} />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Tanıtımın telefonu: altı ekranın üst üste dizildiği şerit. Genişlik yükseklikten gelir (çerçeve oranı 100 : 208,26;
 * device-frame.tsx'teki kenar payı ve 390 × 844 ekranla). Yükseklik telefonda ekranın en çok %60'ı, her yerde en çok
 * 680 px. Ekranlar yalnızca etkin tema için ve bölüme yaklaşınca yüklenir; geçişte boş ekran görünmesin diye `eager`.
 */
const TourPhone = memo(
  forwardRef<HTMLDivElement, { theme: ShotTheme; loaded: boolean }>(function TourPhone({ theme, loaded }, ref) {
    return (
      <PhoneFrame className="aspect-[100/208.26] h-[min(100%,60svh,42.5rem)] w-auto md:h-[min(100%,42.5rem)]">
        <div ref={ref} className="absolute inset-x-0 top-0 h-[600%] will-change-transform" data-tour-strip="">
          {SCREENS.map((s) => (
            <div key={s.id} className="h-1/6">
              {loaded ? <ShotPicture id={s.id} theme={theme} sizes="(min-width: 768px) 19rem, 14rem" alt={SHOTS[s.id].alt} loading="eager" /> : null}
            </div>
          ))}
        </div>
      </PhoneFrame>
    );
  }),
);
