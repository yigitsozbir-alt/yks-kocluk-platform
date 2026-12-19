"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Building2, Check, GraduationCap, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioCards } from "@/components/ui/radio-cards";
import { cn } from "@/lib/cn";
import { FAMILIES, FAMILY_IDS, type Family, type FamilyId, type Item } from "./data";

/**
 * Paket ailesi seçici: ziyaretçi durumunu seçer ("Tek başıma çalışacağım" …), altında yalnızca o ailenin karar
 * paneli görünür. Kart dizisi değil: seçim satırı + tek ayrıntılı panel (proje kuralı 4).
 *
 * Adresle açma: #paket-ogrenci, #paket-kocluk, #paket-kurum. Üç boş çapa seçicinin hemen üstündedir; tarayıcı
 * oraya kaydırır, bu bileşen de aileyi seçer. Seçim değişince adres güncellenir (geçmişe yeni kayıt eklenmez),
 * böylece bağlantı paylaşılabilir. Sunucudan ilk aile seçili gelir.
 * JavaScript kapalıyken seçim kutuları çalışmaz: gizlenir ve üç ailenin paneli alt alta görünür
 * (@media (scripting: none)). Seçili olmayan paneller JavaScript açıkken görünmez ve erişilebilirlik ağacında yoktur.
 */
const ICON: Record<FamilyId, ReactNode> = {
  ogrenci: <GraduationCap />,
  kocluk: <Users />,
  kurum: <Building2 />,
};

const HASH = /^#paket-(ogrenci|kocluk|kurum)$/;
const TEXT_LINK = "font-medium text-link underline underline-offset-4 hover:decoration-2";

export function FamilyPicker({ headingId }: { headingId: string }) {
  const [id, setId] = useState<FamilyId>("ogrenci");

  const fromHash = useCallback(() => {
    const m = HASH.exec(window.location.hash);
    if (m) setId(m[1] as FamilyId);
  }, []);
  useEffect(() => {
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [fromHash]);

  const choose = (v: FamilyId) => {
    setId(v);
    window.history.replaceState(window.history.state, "", `#paket-${v}`);
  };

  return (
    <div data-family-picker="">
      {FAMILY_IDS.map((f) => (
        <span key={f} id={`paket-${f}`} aria-hidden className="block" />
      ))}
      <div className="noscript:hidden">
        <RadioCards
          value={id}
          onValueChange={choose}
          label="Durumun"
          describedBy={`${headingId}-aciklama`}
          columns="grid-cols-1 md:grid-cols-3"
          options={FAMILIES.map((f) => ({ value: f.id, label: f.name, description: f.situation, icon: ICON[f.id] }))}
        />
      </div>
      {FAMILIES.map((f) => (
        <div key={f.id} className={f.id === id ? "block" : "hidden noscript:block noscript:mt-16"}>
          <FamilyPanel family={f} />
        </div>
      ))}
    </div>
  );
}

function FamilyPanel({ family: f }: { family: Family }) {
  return (
    <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16" data-family-panel={f.id}>
      <div>
        <h3 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{f.name}</h3>
        <p className="mt-3 max-w-2xl text-lead leading-relaxed text-fg">{f.benefit}</p>
        <p className="mt-3 max-w-2xl text-body text-fg-secondary">
          <span className="font-medium text-fg">Kimin için: </span>
          {f.forWhom}
        </p>

        <ItemList title={f.coachIncludes ? "Öğrenci olarak neler alırsın" : "Neler dahil"} items={f.includes} />
        {f.coachIncludes ? <ItemList title="Koçun kullandıkları" items={f.coachIncludes} /> : null}

        {f.notIncluded ? (
          <div className="mt-8">
            <h4 className="text-body font-semibold text-fg">Bu sürümde yok</h4>
            <ul className="mt-3 space-y-2">
              {f.notIncluded.map((t) => (
                <li key={t} className="flex gap-2.5 text-body text-fg-secondary">
                  <span aria-hidden className="w-4 shrink-0 text-center text-fg-muted">
                    –
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-8">
          <h4 className="flex flex-wrap items-center gap-2 text-body font-semibold text-fg">
            Planlanıyor
            <Badge tone="outline" size="sm">
              Pakete dahil değil
            </Badge>
          </h4>
          <ul className="mt-3 space-y-2">
            {f.planned.map((t) => (
              <li key={t} className="flex gap-2.5 text-body text-fg-muted">
                <span aria-hidden className="w-4 shrink-0 text-center">
                  –
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <aside aria-label={`${f.name}: ödeme ve başlangıç`} className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-card border border-line bg-surface p-6 shadow-sm sm:p-7">
          <dl className="divide-y divide-line-subtle">
            <Fact term="Kim öder">{f.payer}</Fact>
            <Fact
              term={
                <span className="flex flex-wrap items-center gap-2">
                  Ödeme dönemi
                  <Badge tone="outline" size="sm">
                    Öneri
                  </Badge>
                </span>
              }
            >
              {f.period}
            </Fact>
            <Fact term="Fiyat">Henüz belirlenmedi</Fact>
          </dl>
          {f.privacyNote ? <p className="mt-4 border-t border-line-subtle pt-4 text-body text-fg-secondary">{f.privacyNote}</p> : null}
          <Button asChild size="lg" className="mt-6 w-full">
            <Link href={f.cta.href}>{f.cta.label}</Link>
          </Button>
          {f.secondaryCta ? (
            <p className="mt-4 text-body text-fg-secondary">
              {f.secondaryCta.lead}{" "}
              <Link href={f.secondaryCta.href} className={cn(TEXT_LINK, "inline-flex min-h-11 items-center")}>
                {f.secondaryCta.label}
              </Link>
            </p>
          ) : null}
          <p className="mt-4 text-meta text-fg-muted">Bu önizlemede ödeme alınmaz; hesap oluşturmak bir şey kaydetmez.</p>
        </div>
      </aside>
    </div>
  );
}

function Fact({ term, children }: { term: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 first:pt-0 last:pb-0">
      <dt className="text-meta font-medium text-fg-secondary">{term}</dt>
      <dd className="text-body text-fg">{children}</dd>
    </div>
  );
}

/** Kapsam listesi: her madde, prototipte varsa, kendi ekranına bağlanır (ziyaretçi iddiayı kendisi doğrular). */
function ItemList({ title, items }: { title: string; items: readonly Item[] }) {
  return (
    <div className="mt-8">
      <h4 className="text-body font-semibold text-fg">{title}</h4>
      <ul className="mt-3 space-y-2.5">
        {items.map((it) => (
          <li key={it.text} className="flex gap-2.5 text-body text-fg">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />
            <span>
              {it.href ? (
                <Link href={it.href} className="underline decoration-line-strong underline-offset-4 hover:decoration-current">
                  {it.text}
                  <span className="sr-only"> (örnek ekranı aç)</span>
                </Link>
              ) : (
                it.text
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
