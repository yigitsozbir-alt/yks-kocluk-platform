"use client";

import { useMemo, useState } from "react";
import { Archive, CalendarClock, NotebookPen, Trash2 } from "lucide-react";
import { useStore } from "@/state/store";
import { COACH_NOTE_RETENTION_DAYS, COACH_NOTE_RETENTION_LABEL, type RetentionItem } from "@/data/org";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { DEMO_TODAY, addDays, diffDays } from "@/lib/dates";
import { formatDateLong } from "@/lib/format";
import { ReauthNote, memberName } from "./shared";

/*
 * Denetim 5.6 — kurumun elindeki kayıtların saklama süresi ve süresi dolanların silinmesi (SECURITY §12.1, §12.2).
 * Faz 1.0'da kurumun, biten ilişkilerden kalan koç notlarını görebileceği ya da silebileceği bir ekran yoktu.
 *
 * Süreler öneridir: tablonun başlığı SECURITY §12.1'de "öneri" ve [HUKUK + AÇIK KARAR] etiketlidir. Bu ekran hiçbir
 * süreyi söz olarak yazmaz; her birinin yanında açık karar rozeti durur (kurum ekranında rozetler görünür).
 * Koç notlarının içeriği burada gösterilmez; yalnızca kaç not olduğu yazılır.
 */

const ACTOR = "Derya Şen";
const SOON_DAYS = 30;

type Status = "expired" | "soon" | "later";
interface Row extends RetentionItem {
  due: string;
  /** Silinme tarihine kalan gün; sıfır ya da eksi ise süre dolmuştur */
  left: number;
  status: Status;
  coachName: string;
}

const STATUS: Record<Status, { label: string; tone: "danger" | "warning" | "neutral" }> = {
  expired: { label: "Süresi doldu", tone: "danger" },
  soon: { label: `${SOON_DAYS} gün içinde`, tone: "warning" },
  later: { label: "Süresi dolmadı", tone: "neutral" },
};

/** Öteki kayıt türleri: salt bilgi. Değerler SECURITY §12.1'deki öneri tablosundan gelir. */
const OTHER_RULES: { record: string; keep: string; then: string; code: string; note: string; proposal?: boolean }[] = [
  { record: "Koçluk mesajları", keep: "İlişki süresi + 1 yıl", proposal: true, then: "İçerik temizlenir; kimlik takma adla kalır.", code: "Q-11", note: "Koçluk mesajlarının saklama süresi açık karar; kurum içi ve destek sohbetleri için süre henüz hiç belirlenmedi." },
  { record: "Davetler", keep: "Sonuçlandıktan 90 gün sonra", proposal: true, then: "Satır silinir; denetim kaydı kalır.", code: "§12.1", note: "Saklama tablosunun tamamı öneridir; hukuk incelemesiyle kesinleşecek." },
  { record: "Denetim kaydı", keep: "2 yıl", proposal: true, then: "Aylık bölümler hâlinde kaldırılır.", code: "S-Q3", note: "Denetim kaydının saklama süresi hukuk görüşüyle kesinleşecek." },
  { record: "Faturalar", keep: "Vergi ve ticaret mevzuatındaki süre", then: "Silinir.", code: "HUKUK", note: "Sürenin kaç yıl olduğunu mali müşavir ve hukukçu belirleyecek." },
];

export function RetentionView() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const days = state.orgSettings.coachNoteRetentionDays;
  const [target, setTarget] = useState<Row[] | null>(null);

  const rows = useMemo<Row[]>(
    () =>
      state.retention
        .map((r) => {
          const due = addDays(r.endedAt, days);
          const left = diffDays(due, DEMO_TODAY);
          const status: Status = left <= 0 ? "expired" : left <= SOON_DAYS ? "soon" : "later";
          return { ...r, due, left, status, coachName: memberName(state, r.coachId) };
        })
        .sort((a, b) => a.due.localeCompare(b.due)),
    [state, days],
  );
  const expired = rows.filter((r) => r.status === "expired");

  const purge = (list: Row[]) => {
    const notes = list.reduce((a, r) => a + r.noteCount, 0);
    dispatch({ type: "retention/purge", ids: list.map((r) => r.id), actor: ACTOR });
    setTarget(null);
    toast({ title: `${notes} koç notu silindi (prototip)`, description: "İşlem denetim kaydına yazıldı. Prototipte gerçek bir veri yoktur.", tone: "success" });
  };

  return (
    <div>
      <PageHeader title="Saklama ve silme" description="Kurumun tuttuğu kayıtların ne kadar süre saklanacağı ve süresi dolanların silinmesi. Yapılan her silme denetim kaydına yazılır." />

      <div className="space-y-6">
        <Banner tone="prototype" title="Önizleme">
          Bu ekrandaki süreler öneridir; hukuk incelemesinden ve sizin kararınızdan sonra kesinleşecek. Liste örnek veridir: silme işlemi yalnızca bu sekmedeki örnek satırları kaldırır.
        </Banner>

        <Card>
          <CardHeader title="Koç notlarının saklama süresi" icon={<NotebookPen />} description="Koçların kurum adına tuttuğu notlar, koçluk ilişkisi bittikten sonra bu süre kadar saklanır; süre dolunca silinir." />
          <CardBody className="space-y-3">
            <Field label="İlişki bittikten sonra" className="max-w-xs">
              {(a) => (
                <Select
                  {...a}
                  value={String(days)}
                  onValueChange={(v) => {
                    const next = Number(v);
                    if (next === days) return;
                    dispatch({ type: "retention/setCoachNoteDays", days: next, actor: ACTOR });
                    toast({ title: `Saklama süresi: ${COACH_NOTE_RETENTION_LABEL[next]}`, description: "Değişiklik denetim kaydına yazıldı (prototip).", tone: "success" });
                  }}
                  options={COACH_NOTE_RETENTION_DAYS.map((d) => ({ value: String(d), label: COACH_NOTE_RETENTION_LABEL[d] ?? `${d} gün` }))}
                />
              )}
            </Field>
            <p className="text-meta leading-relaxed text-fg-muted">
              Seçenekler ve üst sınır öneridir. Önizlemede yeni süre aşağıdaki listeye hemen uygulanır.{" "}
              <OpenDecision code="Q-09" note="Koç notlarının saklama süresi, platformun üst sınırı (öneri: ilişki bitişi + 2 yıl) ve süre değişikliğinin daha önce biten ilişkilere uygulanıp uygulanmayacağı açık karar." />
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={
              <span data-focus-fallback="" tabIndex={-1} className="outline-none">
                Biten ilişkilerden kalan koç notları
              </span>
            }
            icon={<CalendarClock />}
            description="Silinme tarihi, ilişkinin bittiği güne saklama süresi eklenerek bulunur. Notların içeriği burada gösterilmez."
            action={
              expired.length > 0 ? (
                <Button variant="outline" size="sm" className="text-danger! hover:text-danger!" data-retention-bulk="" onClick={() => setTarget(expired)}>
                  <Trash2 aria-hidden /> Süresi dolanları sil ({expired.length})
                </Button>
              ) : null
            }
            className="flex-col sm:flex-row"
          />
          {rows.length === 0 ? (
            <CardBody>
              <EmptyState compact icon={<Archive />} title="Saklama süresi bekleyen koç notu yok" description="İlişki bittiğinde o ilişkiye ait notlar burada listelenir." />
            </CardBody>
          ) : (
            <>
              <div className="hidden border-t border-line-subtle md:block">
                <Table label="Biten ilişkilerden kalan koç notları">
                  <thead>
                    <tr>
                      <Th>Öğrenci</Th>
                      <Th>Koç</Th>
                      <Th>İlişki bitişi</Th>
                      <Th align="right">Not</Th>
                      <Th>Silinme tarihi</Th>
                      <Th>Durum</Th>
                      <Th>
                        <span className="sr-only">İşlem</span>
                      </Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <Tr key={r.id} data-retention-row={r.id} data-retention-status={r.status}>
                        <Td className="whitespace-nowrap font-medium">{r.studentName}</Td>
                        <Td className="whitespace-nowrap text-meta text-fg-secondary">{r.coachName}</Td>
                        <Td className="whitespace-nowrap text-meta text-fg-secondary">{formatDateLong(r.endedAt)}</Td>
                        <Td align="right" className="num">
                          {r.noteCount}
                        </Td>
                        <Td className="whitespace-nowrap text-meta text-fg-secondary">{formatDateLong(r.due)}</Td>
                        <Td>
                          <StatusCell row={r} />
                        </Td>
                        <Td align="right">
                          <DeleteButton row={r} onPick={() => setTarget([r])} />
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </div>
              <ul className="divide-y divide-line-subtle border-t border-line-subtle md:hidden">
                {rows.map((r) => (
                  <li key={r.id} className="space-y-2 px-4 py-3.5" data-retention-row={r.id} data-retention-status={r.status}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-fg">{r.studentName}</p>
                      <Badge tone={STATUS[r.status].tone} size="sm">
                        {STATUS[r.status].label}
                      </Badge>
                    </div>
                    <p className="text-meta text-fg-secondary">
                      {r.coachName} · {r.noteCount} not
                    </p>
                    <p className="text-meta text-fg-muted">
                      İlişki bitişi: {formatDateLong(r.endedAt)}
                      <br />
                      Silinme tarihi: {formatDateLong(r.due)} ({leftText(r)})
                    </p>
                    <DeleteButton row={r} onPick={() => setTarget([r])} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card>
          <CardHeader title="Öteki kayıtlar" icon={<Archive />} description="Bu kayıtların süresi kurum ayarı değildir; platform genelinde belirlenir." />
          <ul className="divide-y divide-line-subtle border-t border-line-subtle">
            {OTHER_RULES.map((o) => (
              <li key={o.record} className="grid gap-1 px-4 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4 sm:px-5">
                <p className="text-sm font-medium text-fg">{o.record}</p>
                <div className="space-y-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg">
                    {o.keep}
                    {o.proposal ? (
                      <Badge tone="outline" size="sm">
                        Öneri
                      </Badge>
                    ) : null}
                    <OpenDecision code={o.code} note={o.note} />
                  </p>
                  <p className="text-meta text-fg-muted">Süre dolunca: {o.then}</p>
                </div>
              </li>
            ))}
            <li className="grid gap-1 px-4 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4 sm:px-5">
              <p className="text-sm font-medium text-fg">Öğrenci verileri</p>
              <p className="text-sm leading-relaxed text-fg-secondary">Planlar, görevler ve denemeler kurumda saklanmaz; öğrencinin kendi hesabındadır. İlişki bitince kurumun ve koçun erişimi kapanır, veriler öğrencide kalır.</p>
            </li>
          </ul>
        </Card>

        <p className="flex items-start gap-2 text-meta leading-relaxed text-fg-muted">
          <Archive className="mt-0.5 size-4 shrink-0" aria-hidden />
          Gerçek üründe süresi dolan kayıtlar zamanlanmış bir işle silinir; iş her çalışmadan önce bir ön sayım yapar ve yasal saklama kaydı olan kayıtları atlar. Prototipte zamanlanmış iş yoktur.
        </p>
      </div>

      {target ? <PurgeDialog rows={target} onClose={() => setTarget(null)} onConfirm={() => purge(target)} /> : null}
    </div>
  );
}

function leftText(r: Row) {
  if (r.left === 0) return "bugün doldu";
  return r.left < 0 ? `${-r.left} gün önce doldu` : `${r.left} gün kaldı`;
}

function StatusCell({ row }: { row: Row }) {
  return (
    <span className="flex flex-col items-start gap-0.5">
      <Badge tone={STATUS[row.status].tone} size="sm">
        {STATUS[row.status].label}
      </Badge>
      <span className="whitespace-nowrap text-xs text-fg-muted">{leftText(row)}</span>
    </span>
  );
}

function DeleteButton({ row, onPick }: { row: Row; onPick: () => void }) {
  return (
    <Button variant="secondary" size="sm" aria-label={`Şimdi sil: ${row.studentName}`} data-retention-delete={row.id} onClick={onPick}>
      Şimdi sil
    </Button>
  );
}

function PurgeDialog({ rows, onClose, onConfirm }: { rows: Row[]; onClose: () => void; onConfirm: () => void }) {
  const notes = rows.reduce((a, r) => a + r.noteCount, 0);
  const single = rows.length === 1 ? rows[0]! : null;
  const early = rows.filter((r) => r.status !== "expired");
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        modalStrict
        title={single ? "Koç notlarını sil" : "Süresi dolan koç notlarını sil"}
        description={
          single
            ? `${single.studentName} ile biten ilişkiye ait ${notes} koç notu kalıcı olarak silinir.`
            : `${rows.length} sona ermiş ilişkiye ait toplam ${notes} koç notu kalıcı olarak silinir.`
        }
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button variant="danger" data-retention-confirm="" onClick={onConfirm}>
              Notları sil
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm">
          {early.length > 0 ? (
            <Banner tone="warning" title="Saklama süresi henüz dolmadı">
              Bu notlar {formatDateLong(early[0]!.due)} tarihinde kendiliğinden silinecekti. Şimdi silerseniz geri getirilemez.
            </Banner>
          ) : null}
          {single ? null : (
            <ul className="list-disc space-y-1 pl-5 text-fg-secondary">
              {rows.map((r) => (
                <li key={r.id}>
                  {r.studentName} · {r.noteCount} not
                </li>
              ))}
            </ul>
          )}
          <p className="leading-relaxed text-fg-secondary">Silinen notlar geri getirilemez. İşlem, kimin yaptığıyla birlikte denetim kaydına yazılır; notların içeriği kayda yazılmaz.</p>
          <ReauthNote />
        </div>
      </DialogContent>
    </Dialog>
  );
}
