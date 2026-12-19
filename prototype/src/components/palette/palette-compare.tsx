"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, Monitor, Smartphone } from "lucide-react";
import { PublicShell, WRAP } from "@/components/public/public-shell";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Banner } from "@/components/ui/banner";
import { Badge } from "@/components/ui/badge";
import { Segmented } from "@/components/ui/segmented";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { cn } from "@/lib/cn";
import { CRITERIA, MEASUREMENTS, PALETTE_META, SCORES, weighted } from "./data";
import type { PaletteId } from "./preview";

const SCREENS = [
  { id: "ogrenci", label: "Öğrenci panosu", path: "/ogrenci" },
  { id: "plan", label: "Haftalık plan", path: "/ogrenci/plan" },
  { id: "koc", label: "Koç öğrenci listesi", path: "/koc" },
  { id: "kurum", label: "Kurum genel bakış", path: "/kurum" },
  { id: "veli", label: "Veli paneli", path: "/veli" },
  { id: "ornek", label: "Bileşen örneği", path: "/tasarim/renkler/ornek" },
] as const;

type ScreenId = (typeof SCREENS)[number]["id"];
type Device = "desktop" | "phone";
const SIZE: Record<Device, { w: number; h: number }> = { desktop: { w: 1280, h: 800 }, phone: { w: 390, h: 780 } };
const THEMES = [
  ["light", "Açık"],
  ["dark", "Koyu"],
] as const;

const fmt = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Gerçek sayfayı küçültülmüş, etkileşimsiz bir çerçevede gösterir. Tam boyut için yeni sekme bağlantısı verilir. */
function ScaledFrame({ src, title, device }: { src: string; title: string; device: Device }) {
  const { w, h } = SIZE[device];
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale((e?.contentRect.width ?? 0) / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={ref} inert className="relative w-full overflow-hidden rounded-lg border border-line bg-subtle" style={{ aspectRatio: `${w} / ${h}` }}>
      {scale ? (
        <iframe
          src={src}
          title={title}
          loading="lazy"
          width={w}
          height={h}
          tabIndex={-1}
          className="absolute left-0 top-0 origin-top-left border-0"
          style={{ transform: `scale(${scale})`, width: w, height: h }}
        />
      ) : null}
    </div>
  );
}

export function PaletteCompare() {
  const [screen, setScreen] = useState<ScreenId>("ogrenci");
  const [device, setDevice] = useState<Device>("desktop");
  const current = SCREENS.find((s) => s.id === screen)!;
  const url = (p: PaletteId, t: string, framed: boolean) => `${current.path}?palet=${p}&tema=${t}${framed ? "&cerceve=1" : ""}`;
  const ranked = [...PALETTE_META].sort((a, b) => weighted(b.id) - weighted(a.id));

  return (
    <PublicShell>
      <div className={cn(WRAP, "py-8 sm:py-10")}>
        <Breadcrumbs items={[{ label: "Tasarım sistemi", href: "/tasarim" }, { label: "Renk kimliği" }]} />
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">Renk kimliği karşılaştırması (karar kaydı)</h1>
        <p className="mt-3 max-w-3xl text-body leading-relaxed text-fg-secondary">
          Üç aday palet, uygulamanın gerçek ekranlarında açık ve koyu temada yan yana. Durum (başarı, uyarı, hata, bilgi), ders ve bağlam renkleri her palette aynıdır; değişen yalnızca marka, nötr yüzeyler ve grafik serileridir.
        </p>
        <Banner tone="success" title="Karar verildi: A — Premium Indigo (Faz 1.2)" className="mt-5">
          A, uygulamanın varsayılan görünümü olarak donduruldu. Faz 1.2 ayrıca grafik renklerini markadan bağımsız hâle getirdi; bu yüzden aşağıdaki çerçevelerde grafik serileri üç palette de aynıdır. Puanlar, öneri ve ölçüm tablosu Faz 1.1 karar anının kaydıdır ve değiştirilmedi. B ve C yalnızca bu sayfadaki çerçevelerde ve “yeni sekmede aç” ile açılan sekmede uygulanır; hiçbir tercih kaydedilmez. Güncel token’lar: TASARIM_SISTEMI.md.
        </Banner>

        {/* Adaylar */}
        <section aria-labelledby="adaylar" className="mt-10">
          <h2 id="adaylar" className="text-xl font-semibold tracking-tight text-fg">
            Adaylar
          </h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {PALETTE_META.map((p) => (
              <li key={p.id} className="flex flex-col rounded-card border border-line-subtle bg-surface p-4 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-fg">{p.name}</h3>
                    <p className="text-meta text-fg-muted">{p.short}</p>
                  </div>
                  <span className="num shrink-0 rounded-md bg-subtle px-2 py-1 text-sm font-semibold text-fg">
                    {fmt(weighted(p.id))}
                    <span className="text-xs font-normal text-fg-muted">/10</span>
                  </span>
                </div>
                <div className="mt-3 flex overflow-hidden rounded-md border border-line-subtle" aria-hidden>
                  {[p.swatches.canvasLight, p.swatches.primaryLight, p.swatches.inkLight, p.swatches.canvasDark, p.swatches.primaryDark].map((c, i) => (
                    <span key={i} className="h-9 flex-1" style={{ background: c }} />
                  ))}
                </div>
                <div className="mt-1.5 flex gap-1" aria-hidden>
                  {p.swatches.charts.map((c) => (
                    <span key={c} className="h-1.5 flex-1 rounded-full" style={{ background: c }} />
                  ))}
                </div>
                <p className="mt-3 text-meta leading-relaxed text-fg-secondary">{p.intent}</p>
                <p className="num mt-auto pt-3 text-xs text-fg-muted">
                  Birincil {p.swatches.primaryLight} · koyu {p.swatches.primaryDark}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* Ekranlar */}
        <section aria-labelledby="ekranlar" className="mt-12">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 id="ekranlar" className="text-xl font-semibold tracking-tight text-fg">
                Gerçek ekranlarda
              </h2>
              <p className="mt-1 text-meta text-fg-muted">Çerçeveler etkileşimsizdir. Her birini tam boyutta denemek için “Yeni sekmede aç”ı kullanın.</p>
            </div>
            <Segmented
              size="sm"
              label="Cihaz"
              value={device}
              onValueChange={setDevice}
              options={[
                { value: "desktop", label: "Masaüstü", icon: <Monitor aria-hidden /> },
                { value: "phone", label: "Telefon", icon: <Smartphone aria-hidden /> },
              ]}
            />
          </div>
          <div role="group" aria-label="Karşılaştırılacak ekran" className="mt-4 flex flex-wrap gap-1.5">
            {SCREENS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={screen === s.id}
                onClick={() => setScreen(s.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-meta font-medium transition-colors",
                  screen === s.id ? "border-transparent bg-inverse text-fg-inverse" : "border-line bg-surface text-fg-secondary hover:bg-subtle hover:text-fg",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className={cn("mt-5 grid gap-x-4 gap-y-6", device === "desktop" ? "md:grid-cols-2 xl:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6")}>
            {(device === "desktop" ? THEMES.flatMap(([t, tl]) => PALETTE_META.map((p) => [p, t, tl] as const)) : PALETTE_META.flatMap((p) => THEMES.map(([t, tl]) => [p, t, tl] as const))).map(([p, t, tl]) => (
              <figure key={`${p.id}-${t}`} className="m-0 flex min-w-0 flex-col gap-2">
                <figcaption className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="text-sm font-medium text-fg">
                    {p.name} <span className="font-normal text-fg-muted">· {tl}</span>
                  </span>
                  <a href={url(p.id, t, false)} target="_blank" rel="noopener" className="inline-flex min-h-6 items-center gap-1 rounded text-meta font-medium text-link underline-offset-2 hover:underline">
                    Yeni sekmede aç
                    <ExternalLink className="size-3.5" aria-hidden />
                    <span className="sr-only">
                      : {current.label}, {p.name}, {tl} tema
                    </span>
                  </a>
                </figcaption>
                <ScaledFrame key={`${screen}-${device}`} src={url(p.id, t, true)} title={`${current.label} — ${p.name}, ${tl} tema`} device={device} />
              </figure>
            ))}
          </div>
        </section>

        {/* Puanlama */}
        <section aria-labelledby="puan" className="mt-12">
          <h2 id="puan" className="text-xl font-semibold tracking-tight text-fg">
            Puanlama
          </h2>
          <p className="mt-1 max-w-3xl text-meta text-fg-muted">10 üzerinden, ağırlıklı ortalama. Puanlar ölçümlere dayanan uzman değerlendirmesidir; kullanıcı testi yapılmadı.</p>
          <div className="mt-4 overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
            <Table label="Palet puanları" caption="Ölçüt başına 10 üzerinden puanlar ve gerekçeleri">
              <thead>
                <tr>
                  <Th>Ölçüt</Th>
                  <Th align="right">Ağırlık</Th>
                  {PALETTE_META.map((p) => (
                    <Th key={p.id}>{p.name}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CRITERIA.map((c) => (
                  <Tr key={c.key}>
                    <Td className="align-top font-medium">{c.label}</Td>
                    <Td align="right" className="num align-top text-meta text-fg-muted">
                      %{Math.round(c.weight * 100)}
                    </Td>
                    {PALETTE_META.map((p) => {
                      const s = SCORES[p.id][c.key]!;
                      return (
                        <Td key={p.id} className="h-auto min-w-56 py-2.5 align-top">
                          <span className="num text-base font-semibold text-fg">{s.score}</span>
                          <span className="block text-meta leading-snug text-fg-secondary">{s.why}</span>
                        </Td>
                      );
                    })}
                  </Tr>
                ))}
                <Tr>
                  <Td className="font-semibold">Ağırlıklı toplam</Td>
                  <Td />
                  {PALETTE_META.map((p) => (
                    <Td key={p.id} className="num text-base font-semibold">
                      {fmt(weighted(p.id))}
                    </Td>
                  ))}
                </Tr>
              </tbody>
            </Table>
          </div>
          <div className="mt-4 rounded-card border border-line-subtle bg-surface p-4 text-sm leading-relaxed text-fg-secondary">
            <p className="font-medium text-fg">Faz 1.1 önerisi (Faz 1.2’de A seçildi)</p>
            <p className="mt-1">
              Sıralama: {ranked.map((p) => `${p.name} (${fmt(weighted(p.id))})`).join(", ")}. Şimdilik <strong className="font-medium text-fg">A</strong> ile devam edilmesi öneriliyor: geçiş maliyeti yok ve grafik/kontrast iyileştirmeleri doğrudan alınabilir. Kurumsal satış öne çıkacaksa <strong className="font-medium text-fg">B</strong> güçlü bir aday; ancak önce Matematik ders rengi ve bilgi mavisinin markadan ayrılması gerekir. <strong className="font-medium text-fg">C</strong>, başarı yeşiliyle çakıştığı için önerilmiyor.
            </p>
          </div>
        </section>

        {/* Ölçümler */}
        <section aria-labelledby="olcum" className="mt-12">
          <h2 id="olcum" className="text-xl font-semibold tracking-tight text-fg">
            Ölçümler
          </h2>
          <p className="mt-1 max-w-3xl text-meta text-fg-muted">
            <code className="text-xs">node tests/palettes.mjs src/app/globals.css --md</code> çıktısı. ΔE00: CIEDE2000 renk farkı; 12’nin altı “yakın” kabul edildi. Renk körlüğü simülasyonu Machado 2009 (şiddet 1,0).
          </p>
          <div className="mt-4 overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
            <Table label="Palet ölçümleri" caption="Kontrast, birincil düğme metni, grafik serisi ayrımı ve markaya en yakın anlamsal renkler">
              <thead>
                <tr>
                  <Th>Palet</Th>
                  <Th>Tema</Th>
                  <Th align="right">En düşük oran</Th>
                  <Th align="right">Başarısız</Th>
                  <Th align="right">Düğme metni</Th>
                  <Th>Grafik 1–4 en küçük ΔE00 (normal / protan / deutan / tritan)</Th>
                  <Th>Markaya en yakın anlamsal renk</Th>
                </tr>
              </thead>
              <tbody>
                {MEASUREMENTS.map((m) => (
                  <Tr key={`${m.palette}-${m.theme}`}>
                    <Td className="font-medium">{m.palette}</Td>
                    <Td className="text-meta">{m.theme}</Td>
                    <Td align="right" className="num text-meta">
                      {m.minRatio}
                    </Td>
                    <Td align="right" className="num text-meta">
                      {m.failed}
                    </Td>
                    <Td align="right" className="num text-meta">
                      {m.button}
                    </Td>
                    <Td className="num whitespace-nowrap text-meta">{m.series}</Td>
                    <Td className="text-meta text-fg-secondary">{m.nearest}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </section>

        {/* Kurallar */}
        <section aria-labelledby="kurallar" className="mt-12">
          <h2 id="kurallar" className="text-xl font-semibold tracking-tight text-fg">
            Hangi palet seçilirse seçilsin
          </h2>
          <ul className="mt-3 grid gap-2 text-sm text-fg-secondary md:grid-cols-2">
            {[
              "Başarı, uyarı, hata ve bilgi renkleri markadan bağımsız anlamsal token'lardır; palet değişse de değişmez.",
              "Ders renkleri anlamını korur: Matematik hep aynı renk, simge ve adla görünür.",
              "Renk tek başına bilgi taşımaz: durumlar simge ve metinle, grafik serileri işaretçi biçimi ve çizgi deseniyle de ayrılır.",
              "Her iki temada metin 4,5:1, büyük metin ve arayüz öğeleri 3:1 (WCAG 2.2 AA). tests/palettes.mjs her derlemede denetler.",
              "Grafik serileri renk körlüğü simülasyonunda da ayırt edilebilir olmalı (hedef ΔE00 ≥ 12).",
              "Seçilen palet yalnızca globals.css'teki token değerleriyle uygulanır; bileşen kodunda ham renk yoktur.",
            ].map((t) => (
              <li key={t} className="flex gap-2 rounded-lg border border-line-subtle bg-surface px-3 py-2.5">
                <Badge tone="neutral" size="sm" className="mt-0.5 shrink-0">
                  Kural
                </Badge>
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-meta text-fg-muted">
            Bileşen örneğini doğrudan açın:{" "}
            <Link href="/tasarim/renkler/ornek" className="font-medium text-link underline underline-offset-2">
              Palet örneği
            </Link>
          </p>
        </section>
      </div>
    </PublicShell>
  );
}
