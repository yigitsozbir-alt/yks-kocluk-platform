"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { TrendPoint } from "@/components/charts/net-trend";

/**
 * Ana sayfadaki net grafiği: Recharts ilk yüklemeye girmesin diye grafik ayrı parça olarak, kutu ekrana
 * yaklaşınca yüklenir. Kutunun yüksekliği baştan sabittir (kayma yok). Grafik gelene kadar ekran okuyucu aynı
 * açıklamayı yer tutucudan okur.
 */
const NetTrendChart = dynamic(() => import("@/components/charts/net-trend").then((m) => m.NetTrendChart), { ssr: false });

export function LazyNetTrend({ data, height, label, yMax }: { data: TrendPoint[]; height: number; label: string; yMax?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ height }} className="w-full" data-lazy-chart={show ? "on" : "off"}>
      {show ? <NetTrendChart data={data} height={height} label={label} yMax={yMax} /> : <div role="img" aria-label={label} className="h-full w-full" />}
    </div>
  );
}
