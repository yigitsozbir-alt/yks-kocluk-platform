"use client";

import { CreditCard, Receipt, Scale, Wallet } from "lucide-react";
import { useStore } from "@/state/store";
import { COACHES, ELIF } from "@/data/elif";
import { PageHeader } from "@/components/shell/page-header";
import { Banner } from "@/components/ui/banner";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { OpenDecision } from "@/components/domain/open-decision";
import { REL_STATUS } from "@/components/org/shared";
import { NoAccessControlNote } from "./shared";

const PAYER: Record<string, string> = {
  org_pays: "Kurum",
  student_pays: "Öğrenci ya da veli",
  offline: "Platform dışında anlaşılır",
};

export function GuardianBilling() {
  const { state } = useStore();
  const rels = state.relationships.filter((r) => r.studentId === "elif" && r.status !== "ended");
  const first = ELIF.name.split(" ")[0];
  const yours = rels.filter((r) => r.billing === "student_pays").length;
  return (
    <div>
      <PageHeader title="Faturalama" description="Kimin neyi ödediği ve ödeyicisi olduğunuz abonelikler. Prototipte ödeme alınmaz, fiyat gösterilmez." />
      <NoAccessControlNote className="mb-4" />
      <Banner tone="info" title="Ödemek, veri erişimi vermez" className="mb-6">
        Bir aboneliğin ödeyicisi olmanız, {first}’in verilerini görmenizi sağlamaz. Görebildikleriniz yalnızca bağ seviyenize ve {first}’in paylaşım tercihlerine bağlıdır.
      </Banner>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader title="Ödeme sorumluluğu" icon={<Scale />} description={`${first}’in koçluk ilişkileri ve her birinin ödeyicisi`} />
          <ul className="divide-y divide-line-subtle border-t border-line-subtle">
            {rels.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
                <span className="min-w-0">
                  <span className="block font-medium text-fg">{COACHES[r.coachId]?.orgName ?? "—"}</span>
                  <span className="block text-meta text-fg-muted">
                    Koç: {COACHES[r.coachId]?.name ?? "—"} · {REL_STATUS[r.status].label}
                  </span>
                </span>
                <span className="shrink-0 text-right text-meta">
                  <span className="block text-fg-muted">Ödeyen</span>
                  <span className="block font-medium text-fg">{PAYER[r.billing]}</span>
                </span>
              </li>
            ))}
          </ul>
          <CardBody className="border-t border-line-subtle pt-3 text-meta text-fg-secondary sm:pt-4">
            {yours ? `${yours} ilişkide ödeme öğrenci/veli tarafında; abonelik onayı istenirse “Onaylar” sayfasında görünür.` : "Sizden istenen bir ödeme yok: kurumun ödediği koçlukta veliden ücret alınmaz."}{" "}
            <OpenDecision code="BM-Q1" note="Koç–öğrenci faturalama alternatifleri (koç öder, öğrenci/veli öder, platform dışı) açık karar." />
          </CardBody>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Abonelikleriniz" icon={<Wallet />} />
            <EmptyState
              compact
              icon={<Receipt />}
              title="Ödeyicisi olduğunuz abonelik yok"
              description={`${first} sizden bir abonelik onayı isterse “Onaylar” sayfasında görünür. Fiyatlar henüz belirlenmedi.`}
            />
          </Card>
          <Card>
            <CardHeader title="Ödeme yöntemi ve faturalar" icon={<CreditCard />} />
            <CardBody className="space-y-2 text-sm text-fg-secondary">
              <p>Kayıtlı ödeme yönteminiz ve faturanız yok.</p>
              <p className="text-meta text-fg-muted">
                Ödeme altyapısı prototipte bağlı değil; kart bilgisi istenmez ve saklanmaz. <OpenDecision code="Fiyat" note="Bireysel abonelik ve kurum koltuğu fiyatları sahip kararıdır; prototipte hiçbir fiyat gösterilmez." />
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
