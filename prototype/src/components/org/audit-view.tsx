"use client";

import { useMemo, useState } from "react";
import { Download, Lock, Search } from "lucide-react";
import { useStore } from "@/state/store";
import { auditOf } from "@/state/selectors";
import { ORG_KAVSAK } from "@/data/elif";
import { AUDIT_CATEGORY_LABEL } from "@/data/org";
import type { AuditEvent } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { daysSince } from "@/lib/dates";
import { formatDayMonth, formatTime, matchesSearch } from "@/lib/format";
import { writeCsv } from "@/lib/tablo/csv";

type Range = "7" | "30" | "all";

export function AuditView() {
  const { state } = useStore();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | AuditEvent["category"]>("all");
  const [result, setResult] = useState<"all" | AuditEvent["result"]>("all");
  const [range, setRange] = useState<Range>("30");

  const rows = useMemo(
    () =>
      auditOf(state, ORG_KAVSAK.id)
        .filter((e) => (cat === "all" ? true : e.category === cat))
        .filter((e) => (result === "all" ? true : e.result === result))
        .filter((e) => (range === "all" ? true : daysSince(e.at) <= Number(range)))
        .filter((e) => !q || matchesSearch(`${e.actor} ${e.action} ${e.target}`, q)),
    [state, cat, result, range, q],
  );

  const exportCsv = () => {
    const lines = rows.map((e) => [e.at, e.actor, e.action, e.target, AUDIT_CATEGORY_LABEL[e.category], e.result === "basarili" ? "Başarılı" : "Reddedildi"]);
    const blob = new Blob([writeCsv([["Zaman", "Kişi", "İşlem", "Hedef", "Kategori", "Sonuç"], ...lines])], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "denetim-kaydi-ornek.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: `${rows.length} kayıt dışa aktarıldı`, description: "Dosya yalnızca bu cihazda oluşturuldu; içerik sentetiktir.", tone: "success" });
  };

  return (
    <div>
      <PageHeader
        title="Denetim kaydı"
        description="Kurumdaki yönetim işlemleri ve erişim denemeleri. Kayıtlar değiştirilemez ve silinemez."
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
            <Download aria-hidden /> CSV olarak indir
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_11rem_11rem]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Kayıtlarda ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kişi, işlem veya hedef ara" className="pl-9" />
        </label>
        <Select aria-label="Kategori" value={cat} onValueChange={(v) => setCat(v as typeof cat)} options={[{ value: "all", label: "Tüm kategoriler" }, ...Object.entries(AUDIT_CATEGORY_LABEL).map(([value, label]) => ({ value, label }))]} />
        <Select
          aria-label="Sonuç"
          value={result}
          onValueChange={(v) => setResult(v as typeof result)}
          options={[
            { value: "all", label: "Tüm sonuçlar" },
            { value: "basarili", label: "Başarılı" },
            { value: "reddedildi", label: "Reddedildi" },
          ]}
        />
        <Select
          aria-label="Zaman aralığı"
          value={range}
          onValueChange={(v) => setRange(v as Range)}
          options={[
            { value: "7", label: "Son 7 gün" },
            { value: "30", label: "Son 30 gün" },
            { value: "all", label: "Tümü" },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Search />} title="Bu filtrelerle kayıt yok" description="Zaman aralığını genişlet veya filtreleri temizle." />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-card border border-line-subtle bg-surface md:block">
            <Table label="Denetim kaydı">
              <thead>
                <tr>
                  <Th>Zaman</Th>
                  <Th>Kişi</Th>
                  <Th>İşlem</Th>
                  <Th>Kategori</Th>
                  <Th>Sonuç</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <Tr key={e.id}>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">
                      <span className="num">
                        {formatDayMonth(e.at)} · {formatTime(e.at)}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-meta">{e.actor}</Td>
                    <Td>
                      <span className="block text-sm">{e.action}</span>
                      <span className="block text-xs text-fg-muted">{e.target}</span>
                    </Td>
                    <Td>
                      <Badge tone="outline" size="sm">
                        {AUDIT_CATEGORY_LABEL[e.category]}
                      </Badge>
                    </Td>
                    <Td>
                      <ResultBadge r={e.result} />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
          <ol className="space-y-2 md:hidden">
            {rows.map((e) => (
              <li key={e.id} className="rounded-card border border-line-subtle bg-surface p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-fg">{e.action}</p>
                  <ResultBadge r={e.result} />
                </div>
                <p className="mt-0.5 text-meta text-fg-secondary">{e.target}</p>
                <p className="mt-1.5 text-xs text-fg-muted">
                  <span className="num">
                    {formatDayMonth(e.at)} · {formatTime(e.at)}
                  </span>{" "}
                  · {e.actor} · {AUDIT_CATEGORY_LABEL[e.category]}
                </p>
              </li>
            ))}
          </ol>
        </>
      )}

      <p className="mt-6 flex items-start gap-2 text-meta text-fg-muted">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        Gerçek üründe kayıtlar zincirleme mühürlenir ve bütünlüğü düzenli olarak doğrulanır. Prototipte mühürleme yoktur; liste örnek veridir ve yeni işlemler yalnızca bu sekmede eklenir.
      </p>
    </div>
  );
}

function ResultBadge({ r }: { r: AuditEvent["result"] }) {
  return r === "basarili" ? (
    <Badge tone="success" size="sm">
      Başarılı
    </Badge>
  ) : (
    <Badge tone="danger" size="sm">
      Reddedildi
    </Badge>
  );
}
