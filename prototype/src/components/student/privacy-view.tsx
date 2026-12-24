"use client";

import Link from "next/link";
import { useState } from "react";
import { Bot, ChevronRight, Clock, HandHeart, History, Lock } from "lucide-react";
import { scopeState } from "@/state/access";
import { useStore } from "@/state/store";
import { COACHES, ELIF, GUARDIAN_AYSE } from "@/data/elif";
import { SCOPE_META, SCOPE_ORDER } from "@/data/scopes";
import type { Relationship, ScopeKey } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, Section } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { SwitchField } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { DataRightsList } from "@/components/account/data-rights";
import { relativeTime } from "@/lib/dates";

const ACTOR = "Elif Aksoy (öğrenci)";

type Pending = { rel: Relationship; scope: ScopeKey; next: "on" | "off" } | null;

/** Koça bilgi gösteren bir paylaşım değil, senin adına iş yapma izni: "artık göremez" demek yanlış olurdu. */
const isTask = (scope: ScopeKey) => scope === "exams.write";

export function PrivacyView() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [pending, setPending] = useState<Pending>(null);
  const rels = state.relationships.filter((r) => r.studentId === ELIF.id && r.status !== "ended");
  const history = state.audit.filter((a) => a.actor === ACTOR || a.actor.includes("(veli)")).slice(0, 6);

  const apply = () => {
    if (!pending) return;
    const { rel, scope, next } = pending;
    const withdrawn = next === "off" && scopeState(rel, scope) === "pending_guardian";
    dispatch({ type: "scope/set", relationshipId: rel.id, scope, value: next, requiresGuardian: ELIF.minor, actor: ACTOR });
    setPending(null);
    if (withdrawn) {
      toast({ title: "İstek geri çekildi", description: `“${SCOPE_META[scope].label}” kapalı kalır.`, tone: "success" });
    } else if (next === "off") {
      toast({ title: `${SCOPE_META[scope].label} kapatıldı`, description: isTask(scope) ? "Koçun artık senin adına deneme giremez." : "Koçun bu bilgiyi artık göremez.", tone: "success" });
    } else {
      toast({ title: "Veli onayı istendi", description: `${GUARDIAN_AYSE.name} onaylayana kadar paylaşım kapalı kalır (prototip: bildirim gönderilmedi).`, tone: "info" });
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Gizlilik ve veri" description="Verilerin senin. Kimin neyi gördüğünü buradan değiştirebilirsin; daraltmak her zaman anında geçerli olur." back={{ href: "/ogrenci/daha-fazla", label: "Daha fazla", mobileOnly: true }} />

      <div className="space-y-8">
        {rels.map((rel, i) => {
          const coach = COACHES[rel.coachId];
          return (
            // İlk koçun bölümü "#paylasim" bağlantılarının hedefidir; ikinci bir koç eklenince kimlik tekrarlanmaz.
            <Section key={rel.id} id={i === 0 ? "paylasim" : `paylasim-${rel.coachId}`} title={`${coach?.name ?? "Koç"} ile paylaştıkların`} description={`${coach?.orgName ?? ""} · ${rel.status === "active" ? "" : "Koçluk başlayınca geçerli olur; o zamana kadar koçun yalnızca adını görür. "}Açmak yeni onay ister; kapatmak hemen geçerli olur.`}>
              <Card>
                <ul className="divide-y divide-line-subtle">
                  {SCOPE_ORDER.map((k) => {
                    const meta = SCOPE_META[k];
                    const value = scopeState(rel, k);
                    const locked = !!meta.required || !!meta.unavailable;
                    return (
                      <li key={k} className="px-4 py-3.5 sm:px-5">
                        <SwitchField
                          label={meta.label}
                          description={meta.student}
                          checked={value !== "off"}
                          disabled={locked}
                          onCheckedChange={(v) => setPending({ rel, scope: k, next: v ? "on" : "off" })}
                          meta={
                            meta.required ? (
                              <Badge tone="neutral" size="sm" icon={<Lock />}>
                                İlişki için zorunlu
                              </Badge>
                            ) : meta.unavailable ? (
                              <Badge tone="neutral" size="sm" icon={<Bot />}>
                                Üretimde kapalı
                              </Badge>
                            ) : value === "pending_guardian" ? (
                              <Badge tone="warning" size="sm" icon={<Clock />}>
                                Veli onayı bekliyor · koç henüz {isTask(k) ? "giremez" : "göremez"}
                              </Badge>
                            ) : k === "history.past_exams" ? (
                              <OpenDecision code="J2" note="İlişki öncesi deneme sonuçlarının varsayılan olarak kapalı kalıp kalmayacağı açık karardır." />
                            ) : null
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
              </Card>
              <p className="text-meta leading-relaxed text-fg-muted">
                18 yaşından küçük olduğun için paylaşımı genişletmek velinin onayını gerektirir. <OpenDecision code="Q-04" note="Hangi işlemlerin veli onayı gerektirdiği ve yaş sınırı hukuk görüşüyle kesinleşecek." />
              </p>
            </Section>
          );
        })}

        <Section title="Veli erişimi" id="veli">
          <Link href="/ogrenci/veliler" className="flex items-center gap-3 rounded-card border border-line-subtle bg-surface p-4 shadow-card transition-colors hover:bg-hover">
            <span className="flex size-9 items-center justify-center rounded-lg bg-ctx-guardian-bg text-ctx-guardian" aria-hidden>
              <HandHeart className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-fg">
                {GUARDIAN_AYSE.name} ({GUARDIAN_AYSE.relation.toLocaleLowerCase("tr-TR")}) · sınırlı özet
              </span>
              <span className="block text-meta text-fg-muted">Mesajlarını, gün sonu notlarını ve yapay zekâ sohbetlerini göremez.</span>
            </span>
            <ChevronRight className="size-4 text-fg-muted" aria-hidden />
          </Link>
        </Section>

        <Section title="Yapay zekâ" id="yz">
          <Banner tone="neutral" title="Yapay zekâ özellikleri üretimde kapalı">
            Hukuk, gizlilik ve güvenlik incelemesi tamamlanmadan hiçbir verin bir yapay zekâ servisine gönderilmez. Asistan ekranı yalnızca tasarım önizlemesidir.{" "}
            <Link href="/ogrenci/asistan" className="font-medium text-link underline underline-offset-2 hover:decoration-2">
              Önizlemeyi gör
            </Link>
          </Banner>
        </Section>

        <Section title="Son değişiklikler" id="gecmis" description="Paylaşım ayarlarındaki değişiklikler kayıt altına alınır.">
          {history.length === 0 ? (
            <p className="flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-4 text-sm text-fg-muted">
              <History className="size-4" aria-hidden /> Bu oturumda henüz değişiklik yapılmadı.
            </p>
          ) : (
            <ol className="divide-y divide-line-subtle rounded-card border border-line-subtle bg-surface">
              {history.map((a) => (
                <li key={a.id} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <span className="flex-1 text-sm text-fg">
                    {a.action} · <span className="text-fg-secondary">{a.target}</span>
                  </span>
                  <span className="text-meta text-fg-muted">
                    {a.actor} · {relativeTime(a.at)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section title="Verilerin" id="veri" description="Aydınlatma metni, kullanım koşulları, verilerini indirme ve hesabını silme.">
          <Card>
            <DataRightsList ctx="student" />
          </Card>
        </Section>
      </div>

      <ScopeConfirmDialog pending={pending} onCancel={() => setPending(null)} onConfirm={apply} />
    </div>
  );
}

function ScopeConfirmDialog({ pending, onCancel, onConfirm }: { pending: Pending; onCancel: () => void; onConfirm: () => void }) {
  const meta = pending ? SCOPE_META[pending.scope] : undefined;
  const coach = pending ? COACHES[pending.rel.coachId]?.name : "";
  const narrowing = pending?.next === "off";
  const task = !!pending && isTask(pending.scope);
  const wasPending = pending ? scopeState(pending.rel, pending.scope) === "pending_guardian" : false;
  return (
    <Dialog open={!!pending} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent
        size="sm"
        title={narrowing ? (wasPending ? "İsteği geri çek" : task ? "Deneme girme iznini kapat" : `${meta?.label} paylaşımını kapat`) : "Velinin onayı gerekiyor"}
        description={
          narrowing
            ? wasPending
              ? `Veliye giden onay isteği iptal edilir; ${task ? "izin" : "paylaşım"} kapalı kalır.`
              : task
                ? `${coach} artık senin adına deneme giremez. Girdiği denemeler sende kalır.`
                : `${coach} bu bilgiyi artık göremez. Daha önce gördükleri koçun ekranından kalkar.${pending?.scope === "progress.read" ? " İşaretlediğin ya da not yazdığın görevler onda yalnızca “kilitli” görünür; ne girdiğini göremez." : ""}`
            : `${task ? "Bu izni" : `${meta?.label} paylaşımını`} açmak için ${GUARDIAN_AYSE.name} adlı veline onay isteği gider. Onaylanana kadar ${coach} ${task ? "senin adına deneme giremez" : "bu bilgiyi göremez"}.`
        }
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button variant={narrowing ? "danger" : "primary"} onClick={onConfirm}>
              {narrowing ? (wasPending ? "İsteği geri çek" : "Kapat") : "Onay iste"}
            </Button>
          </>
        }
      />
    </Dialog>
  );
}
