"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { FAMILIES, FAMILY_BY_ID, type Cell, type FamilyId, type Group, type Row } from "./data";

/**
 * Paket karşılaştırması. İki düzen, aynı veri:
 * - 768 px ve üstü: gerçek tablo (satır başlığı + üç sütun). Başlık satırı kaydırırken üstte kalır.
 * - Telefonda: geniş tabloyu küçültmek yerine iki sütun. Sütun başlıkları birer seçim kutusudur; ziyaretçi hangi iki
 *   paketi karşılaştıracağını seçer. Özellik adı satırın üstünde tam genişlikte durur.
 *   JavaScript kapalıyken seçim kutuları çalışmaz: yerlerinde üç paketin adı durur ve satırlar üç sütun olur
 *   (@media (scripting: none)); böylece üçüncü paket de görünür.
 * Her hücrenin anlamı yalnızca renge ya da simgeye bağlı değildir: "Var", "Yok" ekran okuyucuya yazıyla söylenir.
 * Satır adı, prototipte o özelliğin örnek verili ekranına bağlanır.
 */
// scroll-mt: geri sekmeyle odaklanınca bağlantı yapışkan başlığın (geniş ekranda tablo başı, telefonda paket şeridi) altında kalmasın.
const ROW_LINK = "scroll-mt-[4.5rem] underline decoration-line-strong underline-offset-4 hover:decoration-current md:scroll-mt-12";

export function Comparison({ groups, caption }: { groups: readonly Group[]; caption: string }) {
  return (
    <div data-comparison="">
      <p className="text-meta text-fg-muted">Satır adındaki bağlantı, o özelliğin prototipteki örnek verili ekranını açar.</p>
      <WideTable groups={groups} caption={caption} />
      <PairList groups={groups} />
    </div>
  );
}

function WideTable({ groups, caption }: { groups: readonly Group[]; caption: string }) {
  return (
    <table className="mt-4 hidden w-full border-separate border-spacing-0 text-left md:table" data-comparison-table="">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className="sticky top-16 z-10 w-[31%] border-b border-line bg-surface py-3 pr-6 text-meta font-medium text-fg-secondary">
            Özellik
          </th>
          {FAMILIES.map((f) => (
            <th key={f.id} scope="col" className="sticky top-16 z-10 border-b border-line bg-surface py-3 pr-4 align-bottom text-body font-semibold text-fg">
              {f.name}
            </th>
          ))}
        </tr>
      </thead>
      {groups.map((g) => (
        <tbody key={g.id}>
          <tr>
            <th scope="colgroup" colSpan={4} className="pb-2 pt-8 text-meta font-semibold text-fg">
              {g.title}
            </th>
          </tr>
          {g.rows.map((r) => (
            <tr key={r.id} data-row={r.id}>
              <th scope="row" className="border-t border-line-subtle py-3.5 pr-6 align-top font-normal">
                <RowLabel row={r} />
              </th>
              {FAMILIES.map((f) => (
                <td key={f.id} className="border-t border-line-subtle py-3.5 pr-4 align-top text-body">
                  <CellView cell={r.cells[f.id]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

const OPTIONS = FAMILIES.map((f) => ({ value: f.id, label: f.name }));

function PairList({ groups }: { groups: readonly Group[] }) {
  const labelId = useId();
  const [pair, setPair] = useState<[FamilyId, FamilyId]>(["ogrenci", "kocluk"]);
  // Aynı paket iki sütunda olmasın: seçilen öteki sütundaysa sütunlar yer değiştirir.
  const pick = (side: 0 | 1, v: FamilyId) =>
    setPair((p) => {
      const other = p[side === 0 ? 1 : 0];
      if (v === other) return [p[1], p[0]];
      return side === 0 ? [v, p[1]] : [p[0], v];
    });

  // JavaScript kapalıyken gösterilen üçüncü sütun (seçili olmayan paket).
  const rest = FAMILIES.map((f) => f.id).filter((id) => !pair.includes(id));

  return (
    <div className="mt-4 md:hidden" data-comparison-pairs={pair.join(",")}>
      <p id={labelId} className="text-body font-medium text-fg noscript:hidden">
        Karşılaştırılacak iki paketi seç
      </p>
      <div className="sticky top-16 z-10 -mx-5 mt-2 grid grid-cols-2 gap-3 border-b border-line bg-surface px-5 py-3 noscript:grid-cols-3 sm:-mx-8 sm:px-8" data-pair-strip="">
        <div className="noscript:hidden">
          <Select value={pair[0]} onValueChange={(v) => pick(0, v as FamilyId)} options={OPTIONS} aria-label="Soldaki paket" aria-describedby={labelId} />
        </div>
        <div className="noscript:hidden">
          <Select value={pair[1]} onValueChange={(v) => pick(1, v as FamilyId)} options={OPTIONS} aria-label="Sağdaki paket" aria-describedby={labelId} />
        </div>
        {FAMILIES.map((f) => (
          <span key={f.id} aria-hidden className="hidden text-meta font-semibold text-fg noscript:block">
            {f.name}
          </span>
        ))}
      </div>
      {groups.map((g) => (
        <section key={g.id} aria-label={g.title}>
          <h3 className="mt-8 text-meta font-semibold text-fg">{g.title}</h3>
          <ul className="mt-2 divide-y divide-line-subtle border-y border-line-subtle">
            {g.rows.map((r) => (
              <li key={r.id} className="py-3.5" data-row={r.id}>
                <RowLabel row={r} />
                <dl className="mt-2.5 grid grid-cols-2 gap-3 noscript:grid-cols-3">
                  {[...pair, ...rest].map((id, k) => (
                    <div key={id} className={k < 2 ? undefined : "hidden noscript:block"}>
                      <dt className="sr-only">{FAMILY_BY_ID[id].name}</dt>
                      <dd className="text-body">
                        <CellView cell={r.cells[id]} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function RowLabel({ row: r }: { row: Row }) {
  return (
    <>
      <span className="block text-body font-medium text-fg">
        {r.href ? (
          <Link href={r.href} className={ROW_LINK}>
            {r.label}
            <span className="sr-only"> (örnek ekranı aç)</span>
          </Link>
        ) : (
          r.label
        )}
      </span>
      {r.hint ? <span className="mt-1 block text-meta text-fg-secondary">{r.hint}</span> : null}
    </>
  );
}

function CellView({ cell }: { cell: Cell }) {
  switch (cell.kind) {
    case "yes":
      return (
        <span className="flex gap-2 text-fg" data-cell="yes">
          <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />
          {cell.text ? <span>{cell.text}</span> : <span className="sr-only">Var</span>}
        </span>
      );
    case "no":
      return cell.text ? (
        <span className="text-fg-secondary" data-cell="no">
          {cell.text}
        </span>
      ) : (
        <span className="text-fg-muted" data-cell="no">
          <span aria-hidden>—</span>
          <span className="sr-only">Yok</span>
        </span>
      );
    case "planned":
      return (
        <span data-cell="planned">
          <Badge tone="outline" size="sm">
            Planlanıyor
          </Badge>
        </span>
      );
    case "text":
      return (
        <span className="text-fg" data-cell="text">
          {cell.text}
        </span>
      );
  }
}
