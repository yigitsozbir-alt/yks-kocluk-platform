import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";

export interface ColumnDatum {
  label: string;
  fullLabel: string;
  value: number;
  current?: boolean;
}

/**
 * Tek seriden sütun grafiği. Son değer etiketle gösterilir; tüm değerler ekran okuyucu tablosunda da verilir.
 * Renk tek başına anlam taşımaz.
 *
 * `format="percent"`: değerler 0–100 aralığında yüzde puanıdır ve Türkçe yazımla gösterilir (`%93`, Faz 1.3).
 * Yüzde için `unit="%"` kullanılmaz; `unit` yalnızca yüzde dışı birimler içindir.
 */
export function ColumnBars({
  data,
  max,
  height = 96,
  caption,
  unit = "",
  format,
  valueHeader,
}: {
  data: ColumnDatum[];
  max?: number;
  height?: number;
  caption: string;
  unit?: string;
  format?: "percent";
  valueHeader: string;
}) {
  const fmt = (v: number) => (format === "percent" ? formatPercent(v / 100) : `${v}${unit}`);
  const top = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="m-0">
      <div className="grid items-end gap-1.5" style={{ height, gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }} aria-hidden>
        {data.map((d) => (
          <div key={d.fullLabel} className="flex h-full flex-col justify-end">
            {d.current ? <span className="num mb-1 text-center text-caption font-semibold text-fg">{fmt(d.value)}</span> : null}
            <div className={cn("w-full rounded-bar", d.current ? "bg-chart-1" : "bg-chart-muted")} style={{ height: Math.max(4, (d.value / top) * (height - 22)) }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 grid gap-1.5 text-center text-caption" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }} aria-hidden>
        {data.map((d) => (
          <span key={d.fullLabel} className={cn("truncate", d.current ? "font-semibold text-fg" : "text-fg-muted")}>
            {d.label}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        {caption}
        <table>
          <thead>
            <tr>
              <th>Dönem</th>
              <th>{valueHeader}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.fullLabel}>
                <td>{d.fullLabel}</td>
                <td>{fmt(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}
