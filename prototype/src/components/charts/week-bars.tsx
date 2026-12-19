import { cn } from "@/lib/cn";

export interface DayBar {
  label: string;
  fullLabel: string;
  planned: number;
  done: number;
  today?: boolean;
  future?: boolean;
}

/** Görünür günlük sayı: "tamamlanan/planlanan"; görev yoksa "–". */
export function dayCountLabel(d: Pick<DayBar, "planned" | "done">): string {
  return d.planned ? `${d.done}/${d.planned}` : "–";
}

/**
 * Haftalık günlük çubuklar (Faz 1.3).
 * - Çubuğun yüksekliği o günün planlanan görev sayısıdır; sınırını yüzeye ≥ 3:1 kenar (`chart-track-edge`) verir (WCAG 1.4.11).
 * - İçteki dolgu (`chart-1`) tamamlanan paydır; iç zemin (`chart-track`) dekoratiftir, dolguyla ≥ 3:1.
 * - Gelecek günler kesikli kenarla, içi boş çizilir (renk dışı işaret). Görevsiz gün ince bir taban çizgisidir.
 * - Her günün altında "tamamlanan/planlanan" yazılır. Görünür sayılar ve gün adları `aria-hidden`'dır;
 *   ekran okuyucu aynı değerleri tablodan okur (iki kez okunmasın).
 */
export function WeekBars({ days, height = 72, caption }: { days: DayBar[]; height?: number; caption: string }) {
  const max = Math.max(1, ...days.map((d) => d.planned));
  return (
    <figure className="m-0">
      <div className="grid grid-cols-7 items-end gap-1.5" style={{ height }} aria-hidden>
        {days.map((d) => {
          const h = (d.planned / max) * (height - 4);
          const ratio = d.planned ? d.done / d.planned : 0;
          return (
            <div key={d.fullLabel} className="flex h-full flex-col justify-end">
              {d.planned ? (
                <div
                  data-track={d.future ? "gelecek" : "kenarli"}
                  className={cn(
                    "relative w-full overflow-hidden rounded-bar border border-chart-track-edge",
                    d.future ? "border-dashed bg-transparent" : "bg-chart-track",
                  )}
                  style={{ height: Math.max(6, h) }}
                >
                  {d.future ? null : <div className="absolute inset-x-0 bottom-0 rounded-bar bg-chart-1 transition-[height] duration-300" style={{ height: `${ratio * 100}%` }} />}
                </div>
              ) : (
                <div className="h-0.5 w-full rounded-full bg-chart-track-edge" />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5 text-center text-caption" aria-hidden>
        {days.map((d) => (
          <span key={d.fullLabel} data-day-count className={cn("num whitespace-nowrap tracking-tight", d.today ? "font-semibold text-fg" : d.future ? "text-fg-muted" : "text-fg-secondary")}>
            {dayCountLabel(d)}
          </span>
        ))}
      </div>
      <div className="mt-0.5 grid grid-cols-7 gap-1.5 text-center text-caption" aria-hidden>
        {days.map((d) => (
          <span key={d.fullLabel} className={cn(d.today ? "font-semibold text-fg" : "text-fg-muted")}>
            {d.label}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        {caption}
        <table>
          <thead>
            <tr>
              <th>Gün</th>
              <th>Planlanan görev</th>
              <th>Tamamlanan görev</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.fullLabel}>
                <td>{d.fullLabel}</td>
                <td>{d.planned}</td>
                <td>{d.done}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

/** Bir haftanın görevlerinden günlük çubuk verisi üretir. */
export function buildDayBars(weekTasks: { date: string; status: string }[], start: string, today: string): DayBar[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${start}T12:00:00+03:00`);
    d.setUTCDate(d.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const list = weekTasks.filter((t) => t.date === iso);
    const wd = new Intl.DateTimeFormat("tr-TR", { weekday: "long", timeZone: "Europe/Istanbul" }).format(d);
    const short = new Intl.DateTimeFormat("tr-TR", { weekday: "short", timeZone: "Europe/Istanbul" }).format(d);
    const dm = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" }).format(d);
    return {
      label: short.slice(0, 3),
      fullLabel: `${wd}, ${dm}`,
      planned: list.length,
      done: list.filter((t) => t.status === "tamamlandi").length,
      today: iso === today,
      future: iso > today,
    };
  });
}
