"use client";

import { useId, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { SwitchControl } from "@/components/ui/switch";
import { SCOPE_META } from "@/data/scopes";
import type { ScopeKey } from "@/data/types";
import { SampleTag } from "./device-frame";

/**
 * Güven bölümündeki denenebilir örnek: öğrencinin Gizlilik ekranındaki paylaşım anahtarlarının küçük bir kopyası.
 * Etiketler ve açıklamalar panelin kendisiyle aynı kaynaktan (SCOPE_META) gelir; başlangıç değerleri paneldeki
 * varsayılanlardır. Hiçbir şey kaydedilmez.
 */
const KEYS = ["plans.manage", "progress.read", "exams.read", "reflections.read"] as const satisfies readonly ScopeKey[];
type Key = (typeof KEYS)[number];
const DEFAULTS: Record<Key, boolean> = { "plans.manage": true, "progress.read": true, "exams.read": true, "reflections.read": false };

const lower = (s: string) => s.toLocaleLowerCase("tr-TR");
const joinTr = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ve ${xs[xs.length - 1]}`);

export function SharingDemo() {
  const id = useId();
  const [on, setOn] = useState(DEFAULTS);
  const shown = KEYS.filter((k) => on[k]).map((k) => lower(SCOPE_META[k].label));
  const hidden = KEYS.filter((k) => !on[k]).map((k) => lower(SCOPE_META[k].label));
  const summary = [shown.length ? `Koçun görür: ${joinTr(shown)}.` : "", hidden.length ? `Koçun görmez: ${joinTr(hidden)}.` : ""].filter(Boolean).join(" ");

  return (
    <div className="relative rounded-card border border-line bg-surface p-5 shadow-md sm:p-6" data-sharing-demo="">
      <SampleTag className="-top-2.5 right-5" />
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-on-primary-subtle" aria-hidden>
          <ShieldCheck className="size-5" />
        </span>
        <div>
          <h3 className="text-lg font-semibold text-fg">Burak Aydın ile paylaşımın</h3>
          <p className="text-meta text-fg-secondary">Anahtarları dene: koçun yalnızca açık olanları görür.</p>
        </div>
      </div>
      <ul className="mt-4 divide-y divide-line-subtle border-y border-line-subtle">
        {KEYS.map((k) => (
          <li key={k} className="flex items-center justify-between gap-4 py-3">
            <div>
              <p id={`${id}-${k}`} className="text-body font-medium text-fg">
                {SCOPE_META[k].label}
              </p>
              <p className="mt-0.5 text-meta text-fg-secondary">{SCOPE_META[k].student}</p>
            </div>
            <SwitchControl checked={on[k]} onCheckedChange={(v) => setOn((s) => ({ ...s, [k]: v }))} labelledBy={`${id}-${k}`} />
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-4 text-body text-fg" data-sharing-summary="">
        {summary}
      </p>
      <p className="mt-2 text-meta text-fg-muted">Bu örnek bir şey kaydetmez. Gerçek ayar, öğrenci panelinde Gizlilik ekranındadır.</p>
    </div>
  );
}
