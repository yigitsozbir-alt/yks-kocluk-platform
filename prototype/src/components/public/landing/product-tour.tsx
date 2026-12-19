"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { LaptopFrame, PhoneFrame } from "./device-frame";
import type { ShotId } from "./shots";

/**
 * "Nasıl çalışır": ürün tanıtımının yedi bölümü. Sıra ve adlar tanıtım videosunun senaryosuyla aynıdır.
 *
 * İki durum:
 * - Video yok (bugün): her bölüm prototipin gerçek ekranlarıyla (örnek veri) gösterilir. Bölüm seçici bir sekme
 *   listesidir; oynat düğmesi yoktur ve sayfa videonun henüz hazır olmadığını yazar. Gizli bölümlerin görselleri
 *   tembel yüklenir: bölüm açılmadan indirilmez.
 * - Video var: public/tanitim/video/video.json doldurulunca (bölüm ekrana yaklaşınca okunur) sahnede kapak görseli ve
 *   "Tanıtımı oynat" düğmesi olur. Video basılmadan indirilmez; Türkçe altyazı açık gelir. Aynı daireler videoda o
 *   bölümün başına atlar.
 *
 * İmza öğesi: daireler optik formdaki cevap yuvarlaklarıdır. Seçili: dolu; bakılmış: açık ton; sıradaki: boş halka.
 * Renk tek başına bilgi taşımaz: seçili olan aria-selected (video durumunda aria-current) ile de bildirilir.
 * Hiçbir şey kendiliğinden ilerlemez. JavaScript kapalıysa yedi bölüm alt alta görünür (@media (scripting: none)).
 *
 * Bu dosya "use client" olduğu için yalnızca bileşen dışa aktarır (React #418 dersi).
 */

type Layout = "telefon" | "iki-telefon" | "dizustu" | "dizustu-telefon";

type Chapter = {
  id: string;
  short: string;
  title: string;
  text: string;
  layout: Layout;
  shots: readonly ShotId[];
  links: readonly { href: string; label: string }[];
};

const CHAPTERS: readonly Chapter[] = [
  {
    id: "bugun",
    short: "Bugün",
    title: "Bugün ne çalışacağın belli",
    text: "Bugün ekranı günün görevlerini, çalışma süreni, çözdüğün soru sayısını ve hedefini bir arada gösterir.",
    layout: "telefon",
    shots: ["bugun"],
    links: [{ href: "/ogrenci", label: "Bugün ekranını aç" }],
  },
  {
    id: "plan",
    short: "Çalışma planı",
    title: "Hafta, günlere bölünmüş bir plan",
    text: "Her görevde ders, konu, soru sayısı ve süre yazar. Koçun varsa görevleri o atar, sen yanına kendi görevlerini ekleyebilirsin. Koçun yoksa planı kendin kurarsın.",
    layout: "telefon",
    shots: ["plan"],
    links: [{ href: "/ogrenci/plan", label: "Plan ekranını aç" }],
  },
  {
    id: "gorev",
    short: "Görevler",
    title: "Görevi bitir, sonucunu yaz",
    text: "Görevi tamamlandı, kısmen ya da atlandı diye işaretlersin. Doğru, yanlış ve boş sayını, çalışma süreni ve istersen kısa bir not yazarsın. Günün sonunda enerjini ve günün notunu eklersin.",
    layout: "telefon",
    shots: ["gorev"],
    links: [{ href: "/ogrenci", label: "Bugün ekranını aç" }],
  },
  {
    id: "deneme",
    short: "Deneme analizi",
    title: "Denemelerin tek ekranda",
    text: "Denemeyi ders ders doğru ve yanlış sayısıyla girersin; boş ve net kendiliğinden hesaplanır. Son netin, son üç denemenin ortalaması ve net eğilimin aynı ekranda görünür.",
    layout: "telefon",
    shots: ["denemeler"],
    links: [{ href: "/ogrenci/denemeler", label: "Denemeler ekranını aç" }],
  },
  {
    id: "koc",
    short: "Koç takibi",
    title: "Koç, öğrencisinin haftasını görür",
    text: "Koç her öğrencisinin haftasını, netlerini ve görev ilerlemesini tek sayfada görür; planı atar, not yazar. Öğrencinin kapalı tuttuğu alanları, örneğin gün sonu notlarını, göremez. Dikkat isteyen öğrenciler listede sabit kurallarla işaretlenir.",
    layout: "dizustu",
    shots: ["koc-ogrenci"],
    links: [
      { href: "/koc/ogrenciler/elif", label: "Öğrenci sayfasını aç" },
      { href: "/koc", label: "Öğrenci listesini aç" },
    ],
  },
  {
    id: "gelisim",
    short: "Gelişim",
    title: "Gelişimini hafta hafta izle",
    text: "Hedef kartı netlerini hedefinle karşılaştırır ve hedefe kalan neti gösterir. Velin haftalık toplu özeti görür; mesajlarını ve gün sonu notlarını görmez.",
    layout: "iki-telefon",
    shots: ["hedef", "veli"],
    links: [
      { href: "/ogrenci", label: "Bugün ekranını aç" },
      { href: "/veli", label: "Veli panelini aç" },
    ],
  },
  {
    id: "birlikte",
    short: "Tek süreç",
    title: "Herkes aynı süreçte, kendi alanında",
    text: "Kurum koçları ve koltukları yönetir, toplu ve isimsiz raporları görür; öğrencinin mesajlarını ve notlarını görmez. Öğrenci ile koçu aynı yerden yazışır.",
    layout: "dizustu-telefon",
    shots: ["kurum", "mesaj"],
    links: [
      { href: "/kurum", label: "Kurum panelini aç" },
      { href: "/ogrenci/mesajlar/th-elif", label: "Mesajları aç" },
    ],
  },
];

const LAST = CHAPTERS.length - 1;

// ---------------------------------------------------------------------------------------------------------------
// Video bilgisi (public/tanitim/video/video.json). Yalnızca bu klasördeki dosyalar kabul edilir.

type VideoInfo = {
  src: string;
  type: "video/mp4" | "video/webm";
  poster: string;
  captions: string;
  duration: number;
  chapters: number[];
  portrait?: { src: string; poster: string };
};

const MANIFEST = "/tanitim/video/video.json";
const LOCAL = /^\/tanitim\/video\/[\w.-]+$/;
const isLocal = (x: unknown): x is string => typeof x === "string" && LOCAL.test(x);

/** Eksik ya da hatalı bilgi null döner: sayfa o zaman ekranlarla devam eder, yarım bir oynatıcı göstermez. */
function parseVideo(raw: unknown): VideoInfo | null {
  const v = (raw as { video?: unknown } | null)?.video as Partial<VideoInfo> | null | undefined;
  if (!v || typeof v !== "object") return null;
  const d = v.duration;
  const ok =
    isLocal(v.src) &&
    (v.type === "video/mp4" || v.type === "video/webm") &&
    isLocal(v.poster) &&
    isLocal(v.captions) &&
    typeof d === "number" &&
    d > 0 &&
    Array.isArray(v.chapters) &&
    v.chapters.length === CHAPTERS.length &&
    v.chapters[0] === 0 &&
    v.chapters.every((t, i, a) => typeof t === "number" && t < d && (i === 0 || t > (a[i - 1] as number))) &&
    (v.portrait === undefined || (isLocal(v.portrait?.src) && isLocal(v.portrait?.poster)));
  return ok ? (v as VideoInfo) : null;
}

const durationText = (s: number) => {
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return m ? `${m} dakika${r ? ` ${r} saniye` : ""}` : `${r} saniye`;
};

// ---------------------------------------------------------------------------------------------------------------

type Tone = "active" | "seen" | "next";
const BUBBLE: Record<Tone, string> = {
  active: "border-primary bg-primary text-on-primary",
  seen: "border-primary-subtle-line bg-primary-subtle text-on-primary-subtle",
  next: "border-line-strong bg-surface text-fg-secondary",
};

const tabId = (i: number) => `tanitim-bolum-${i + 1}`;
const panelId = (i: number) => `tanitim-panel-${i + 1}`;
const headingId = (i: number) => `tanitim-baslik-${i + 1}`;

export function ProductTour() {
  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [video, setVideo] = useState<VideoInfo | null>(null);
  const [playing, setPlaying] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingSeek = useRef<number | null>(null);
  const focusHeading = useRef(false);

  // Video bilgisi: bölüm ekrana yaklaşınca bir kez okunur. Dosya yoksa ya da eksikse ekranlarla devam edilir.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let cancelled = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        fetch(MANIFEST, { cache: "no-cache" })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            if (!cancelled) setVideo(parseVideo(j));
          })
          .catch(() => {});
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, []);

  const select = useCallback((i: number) => {
    const n = Math.max(0, Math.min(LAST, i));
    setIndex(n);
    setSeen((s) => (s.has(n) ? s : new Set(s).add(n)));
  }, []);

  // "Önceki/Sonraki bölüm": odak yeni bölümün başlığına geçer (ekran okuyucu yeni bölümü okur). Bölümün üstü
  // görünmüyorsa (telefonda metni okurken aşağı inilmişse) sahne yeniden görünsün diye bölümün başına kaydırılır.
  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    document.getElementById(headingId(index))?.focus({ preventScroll: true });
    const root = rootRef.current;
    if (root && root.getBoundingClientRect().top < 72) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      root.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  }, [index]);

  const step = (i: number) => {
    focusHeading.current = true;
    select(i);
  };

  // Video durumunda daire o bölümün başına atlar; video henüz başlamadıysa o noktadan başlatır.
  const seek = (i: number) => {
    if (!video) return;
    select(i);
    const t = video.chapters[i] ?? 0;
    const el = videoRef.current;
    if (el) {
      el.currentTime = t;
      void el.play().catch(() => {});
    } else {
      pendingSeek.current = t;
      setPlaying(true);
    }
  };

  // Sekme listesi: sol/sağ ok, Home ve End (seçim odakla birlikte değişir).
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? LAST : null;
    if (to === null) return;
    e.preventDefault();
    const n = (to + CHAPTERS.length) % CHAPTERS.length;
    select(n);
    tabRefs.current[n]?.focus();
  };

  const asTabs = !video;

  return (
    <div ref={rootRef} data-tour={video ? "video" : "screens"} data-tour-index={index}>
      {/* Bölüm seçici: yedi daire tek satırda. 768 px ve üstünde dairenin altında kısa ad. 375 px'ten dar ekranda
          daire 36 px'e iner (yedi 44 px daire 320 px'e sığmaz); dokunma alanı yine sütunun tamamı ve 44 px yüksekliktir. */}
      <div role={asTabs ? "tablist" : "group"} aria-label="Tanıtım bölümleri" className="grid max-w-[26rem] grid-cols-7 gap-1 noscript:hidden md:max-w-none md:gap-2" data-tour-tabs="">
        {CHAPTERS.map((c, i) => {
          const tone: Tone = i === index ? "active" : seen.has(i) ? "seen" : "next";
          return (
            <button
              key={c.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              id={tabId(i)}
              role={asTabs ? "tab" : undefined}
              aria-selected={asTabs ? i === index : undefined}
              aria-controls={asTabs ? panelId(i) : undefined}
              aria-current={!asTabs && i === index ? "true" : undefined}
              tabIndex={asTabs && i !== index ? -1 : 0}
              onClick={() => (asTabs ? select(i) : seek(i))}
              onKeyDown={asTabs ? (e) => onTabKey(e, i) : undefined}
              data-chapter={c.id}
              className="flex min-h-11 flex-col items-center gap-1.5 rounded-lg py-1 text-center md:hover:bg-hover"
            >
              <span aria-hidden className={cn("num flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-base font-semibold transition-colors duration-150 min-[375px]:size-11 md:size-10", BUBBLE[tone])}>
                {i + 1}
              </span>
              <span className={cn("sr-only md:not-sr-only md:text-meta md:leading-tight", i === index ? "md:font-semibold md:text-fg" : "md:font-medium md:text-fg-secondary")}>
                {c.short}
                {asTabs ? null : <span className="sr-only">: videoda bu bölüme git</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className={cn("mt-6 md:mt-8", video && "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-x-12")}>
        {video ? <VideoStage video={video} playing={playing} onPlay={() => setPlaying(true)} videoRef={videoRef} pendingSeek={pendingSeek} onChapter={select} /> : null}

        <div>
          {CHAPTERS.map((c, i) => (
            <div
              key={c.id}
              id={panelId(i)}
              role={asTabs ? "tabpanel" : undefined}
              aria-labelledby={asTabs ? tabId(i) : undefined}
              className={cn(i === index ? "block" : "hidden noscript:block", "noscript:mt-14 noscript:first:mt-0")}
              data-chapter-panel={c.id}
            >
              <div className={cn(!video && "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-x-12")}>
                {video ? null : <ScreenStage chapter={c} />}
                <div className="mt-6 lg:mt-0">
                  <h3 id={headingId(i)} tabIndex={-1} className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                    <span className="num text-fg-muted">{i + 1}/7 </span>
                    {c.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-body leading-relaxed text-fg-secondary">{c.text}</p>
                  <ul className="mt-2 flex flex-wrap gap-x-5">
                    {c.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4 hover:decoration-2">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {video ? null : (
                    <div className="mt-5 flex gap-3 noscript:hidden" data-tour-nav="">
                      {i > 0 ? (
                        <Button variant="secondary" size="lg" className="flex-1 sm:flex-none" onClick={() => step(i - 1)}>
                          Önceki bölüm
                        </Button>
                      ) : null}
                      {i < LAST ? (
                        <Button variant="secondary" size="lg" className="flex-1 sm:flex-none" onClick={() => step(i + 1)}>
                          Sonraki bölüm
                        </Button>
                      ) : (
                        <Button asChild size="lg" className="flex-1 sm:flex-none">
                          <a href="#paketler">Paketleri incele</a>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {video ? null : (
        <p className="mt-8 max-w-2xl text-meta text-fg-muted" data-video-status="">
          Ekranlar prototipin kendisidir ve örnek veri gösterir. Tanıtım videosu henüz hazır değil; hazır olduğunda bu bölümde oynatılacak.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Video yokken sahne: bölümün gerçek ekranları. Telefonda ekran okunur boyutta kalsın diye 16:9 kutu kullanılmaz;
// 1024 px ve üstünde sahne sabit yüksekliktedir (36rem) (bölüm değişince metin yerinden oynamaz).
//
// `sizes`: ekran görüntüsünün gerçek genişliği (çerçevenin kenarı düşülmüş), aşağıdaki sınıflardan hesaplandı.
// Tarayıcı dosyayı buna göre seçer; fazlası gereksiz indirme, azı bulanık ekran demektir. Sınıflar değişirse
// bu değerler de değişmeli: tests/landing.cjs her bölümü 14 ekran boyutunda açıp dosya genişliğini denetler.
const SIZES = {
  // Sahne iç genişliği S: 640 px altı 100vw − 74 px, 640–1023 px 100vw − 130 px; 1024 px ve üstü sol sütun − 66 px
  // (1200 px'ten sonra 568 px'te sabit). Telefon çerçevesinin kenarı genişliğin %7'si, dizüstününki %3,2'si.
  // w-[58%] max-w-60: yaklaşık 488 px'ten sonra çerçeve 240 px'te sabit
  phone: "(min-width: 480px) 14rem, calc(54vw - 2.5rem)",
  // w-[44%] max-w-52: yaklaşık 547 px'ten sonra çerçeve 208 px'te sabit
  pair: "(min-width: 547px) 12.25rem, calc(41vw - 1.875rem)",
  // w-[96%] lg:w-[92%]
  laptop: "(min-width: 1200px) 32rem, (min-width: 1024px) calc(52vw - 7rem), (min-width: 640px) calc(93vw - 7.5rem), calc(93vw - 4.25rem)",
  // kapsayıcı pr-[12%] (yüzde, sahneye göre), lg:w-[92%]
  laptopWithPhone:
    "(min-width: 1200px) 27.75rem, (min-width: 1024px) calc(45.2vw - 6.25rem), (min-width: 640px) calc(85.2vw - 6.875rem), calc(85.2vw - 3.875rem)",
  // kapsayıcının %27'si
  sidePhone: "(min-width: 1200px) 8.25rem, (min-width: 1024px) calc(13.5vw - 1.875rem), (min-width: 640px) calc(25.1vw - 2rem), calc(25.1vw - 1.125rem)",
} as const;

function ScreenStage({ chapter: c }: { chapter: Chapter }) {
  const [a, b] = c.shots;
  return (
    <div className="flex items-center justify-center rounded-card border border-line-subtle bg-subtle px-4 pb-6 pt-8 sm:px-8 lg:h-[36rem] lg:py-0" data-stage={c.layout}>
      {c.layout === "telefon" ? <PhoneFrame shot={a} sizes={SIZES.phone} className="w-[58%] max-w-60 lg:w-60" /> : null}
      {c.layout === "iki-telefon" ? (
        <div className="flex w-full items-center justify-center gap-[6%]">
          <PhoneFrame shot={a} sizes={SIZES.pair} className="w-[44%] max-w-52" />
          <PhoneFrame shot={b} sizes={SIZES.pair} className="w-[44%] max-w-52" />
        </div>
      ) : null}
      {c.layout === "dizustu" && a ? <LaptopFrame shot={a} sizes={SIZES.laptop} className="w-[96%] lg:w-[92%]" /> : null}
      {c.layout === "dizustu-telefon" && a ? (
        <div className="relative w-full pb-[12%] pr-[12%] lg:w-[92%] lg:pb-[8%]">
          <LaptopFrame shot={a} sizes={SIZES.laptopWithPhone} className="w-full" />
          <PhoneFrame shot={b} sizes={SIZES.sidePhone} className="absolute bottom-0 right-0 w-[27%]" />
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Video varken sahne: kapak + oynat düğmesi; basınca <video>. Dikey kurgu varsa dikey tutulan telefonda o kullanılır.

function VideoStage({
  video,
  playing,
  onPlay,
  videoRef,
  pendingSeek,
  onChapter,
}: {
  video: VideoInfo;
  playing: boolean;
  onPlay: () => void;
  videoRef: RefObject<HTMLVideoElement | null>;
  pendingSeek: RefObject<number | null>;
  onChapter: (i: number) => void;
}) {
  const [portrait, setPortrait] = useState(false);
  useEffect(() => {
    if (!video.portrait) return;
    const mq = window.matchMedia("(max-width: 1023px) and (orientation: portrait)");
    const on = () => setPortrait(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [video.portrait]);

  const alt = portrait ? video.portrait : undefined;
  const src = alt?.src ?? video.src;
  const poster = alt?.poster ?? video.poster;

  return (
    <div className={cn("relative mx-auto overflow-hidden rounded-card border border-line-subtle bg-black", alt ? "aspect-[9/16] max-h-[80svh]" : "aspect-video w-full")} data-video-stage={playing ? "playing" : "poster"}>
      {playing ? (
        <video
          ref={videoRef}
          className="h-full w-full"
          poster={poster}
          controls
          autoPlay
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) => {
            const t = pendingSeek.current;
            if (t != null) {
              e.currentTarget.currentTime = t;
              pendingSeek.current = null;
            }
          }}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            let i = 0;
            video.chapters.forEach((start, k) => {
              if (start <= t + 0.25) i = k;
            });
            onChapter(i);
          }}
        >
          <source src={src} type={video.type} />
          <track kind="captions" src={video.captions} srcLang="tr" label="Türkçe" default />
        </video>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- statik dışa aktarmada görsel iyileştirme yok */}
          <img src={poster} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <Button size="lg" onClick={onPlay} className="shadow-lg">
              <Play aria-hidden /> Tanıtımı oynat ({durationText(video.duration)})
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
