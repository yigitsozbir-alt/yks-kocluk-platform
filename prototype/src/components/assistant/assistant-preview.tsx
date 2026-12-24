"use client";

import { ArrowRight, Ban, Bot, Check, Lock, Pencil, Sparkles, X } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { SubjectChip } from "@/components/domain/subject";
import { OpenDecision } from "@/components/domain/open-decision";
import type { SubjectId } from "@/data/types";

/** Tasarım kuralı: her yapay zekâ çıktısında bu etiket bulunur. */
export function AIBadge() {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-info-line bg-info-bg px-2 text-xs font-medium text-info">
      <Sparkles className="size-3.5" aria-hidden />
      Yapay zekâ önerisi — hata yapabilir
    </span>
  );
}

interface DiffRow {
  kind: "add" | "move" | "remove";
  subject: SubjectId;
  text: string;
  from?: string;
  to?: string;
}

const STUDENT_DIFF: DiffRow[] = [
  { kind: "move", subject: "fiz", text: "Elektrik akımı — 20 soru", from: "Salı", to: "Perşembe" },
  { kind: "add", subject: "fiz", text: "Elektrik akımı formül tekrarı — 25 dk", to: "Çarşamba" },
  { kind: "remove", subject: "geo", text: "Çember tekrarı — 30 dk (geçen hafta tamamlandı)", from: "Cuma" },
];

const COACH_DIFF: DiffRow[] = [
  { kind: "add", subject: "kim", text: "Mol kavramı — 30 soru", to: "Salı" },
  { kind: "move", subject: "bio", text: "Hücre bölünmeleri tekrarı", from: "Pazartesi", to: "Perşembe" },
];

const KIND = {
  add: { label: "Eklenecek", cls: "text-success", icon: "+" },
  move: { label: "Taşınacak", cls: "text-info", icon: "↔" },
  remove: { label: "Çıkarılacak", cls: "text-danger", icon: "−" },
} as const;

function Diff({ rows }: { rows: DiffRow[] }) {
  return (
    <ul className="divide-y divide-line-subtle rounded-lg border border-line-subtle" aria-label="Önerilen değişiklikler">
      {rows.map((r, i) => (
        <li key={i} className="flex flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3">
          <span className={`num w-24 shrink-0 text-xs font-semibold ${KIND[r.kind].cls}`}>
            <span aria-hidden>{KIND[r.kind].icon} </span>
            {KIND[r.kind].label}
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <SubjectChip id={r.subject} />
            <span className={`text-sm ${r.kind === "remove" ? "text-fg-muted line-through" : "text-fg"}`}>{r.text}</span>
          </span>
          <span className="flex items-center gap-1 text-meta text-fg-muted">
            {r.from ? <span>{r.from}</span> : null}
            {r.from && r.to ? <ArrowRight className="size-3.5" aria-label="sonra" /> : null}
            {r.to ? <span className="font-medium text-fg-secondary">{r.to}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function DisabledActions({ editLabel = "Düzenleyerek kabul et" }: { editLabel?: string }) {
  return (
    <CardFooter className="flex-wrap">
      <Button size="sm" disabled aria-describedby="yz-kapali">
        <Check aria-hidden /> Kabul et
      </Button>
      <Button size="sm" variant="secondary" disabled aria-describedby="yz-kapali">
        <Pencil aria-hidden /> {editLabel}
      </Button>
      <Button size="sm" variant="ghost" disabled aria-describedby="yz-kapali">
        <X aria-hidden /> Reddet
      </Button>
      <span className="ml-auto inline-flex items-center gap-1 text-xs text-fg-muted">
        <Lock className="size-3.5" aria-hidden /> Önizlemede devre dışı
      </span>
    </CardFooter>
  );
}

export function AssistantPreview({ role }: { role: "student" | "coach" }) {
  const student = role === "student";
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={student ? "Asistan" : "Koç asistanı"}
        eyebrow={<span className="inline-flex items-center gap-1.5"><Bot className="size-3.5" aria-hidden /> Tasarım önizlemesi</span>}
        description={student ? "Planını toparlamana ve deneme sonuçlarını anlamana yardım edecek bir asistan nasıl görünebilir?" : "Öğrenci özeti, plan taslağı ve mesaj taslağı nasıl görünebilir?"}
        back={{ href: student ? "/ogrenci/daha-fazla" : "/koc/daha-fazla", label: "Daha fazla", mobileOnly: true }}
      />

      <Banner tone="warning" role="status" title="Üretimde kapalı" className="mb-6">
        <p id="yz-kapali">
          Bu ekran hiçbir yapay zekâ servisine bağlı değildir. Aşağıdaki yanıtlar önceden yazılmış örnek metinlerdir; hiçbir veri gönderilmez. Yapay zekâ özellikleri hukuk, gizlilik ve güvenlik onayı alınmadan gerçek kullanıcılara açılmaz
          {student ? "; 18 yaşından küçük kullanıcılar için en geç açılacak kademedir." : "; reşit olmayan öğrencilerin verisiyle en geç açılacak kademedir."}
        </p>
        <p className="mt-1.5 empty:hidden">
          <OpenDecision code="UX §4.8" note="Tasarım belgesinde kapalı özelliklerin arayüzde görünmemesi öngörülüyor. Bu önizleme, ürün sahibinin vizyonu değerlendirebilmesi için prototipte etiketli olarak gösteriliyor." />
        </p>
      </Banner>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-5">
          {/* Örnek sohbet */}
          <div className="flex justify-end">
            <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-body text-on-primary sm:max-w-[70%]">
              <span className="sr-only">Örnek soru: </span>
              {student ? "Bu hafta fizikte geride kaldım, planı nasıl toparlarım?" : "Bu öğrencinin haftasını kısaca özetle ve fen için plan taslağı öner."}
            </p>
          </div>

          <Card as="article">
            <CardHeader title={student ? "Plan önerisi" : "Öğrenci özeti"} action={<AIBadge />} />
            <CardBody className="space-y-4">
              {student ? (
                <p className="text-body leading-relaxed text-fg">
                  Bu hafta fizik görevlerinin 2’sinden 1’ini tamamladın. Perşembe günün daha boş görünüyor; elektrik akımı setini oraya taşıyıp çarşambaya kısa bir formül tekrarı eklemeyi öneriyorum. Geometrideki çember tekrarını geçen hafta zaten bitirmişsin.
                </p>
              ) : (
                <ul className="list-disc space-y-1.5 pl-5 text-body leading-relaxed text-fg">
                  <li>Haftalık tamamlama şu ana kadar %62; matematikte istikrarlı.</li>
                  <li>Son TYT’de fen neti 10,75 (+0,50); süre yetmediğini belirtmiş.</li>
                  <li>Dikkat gerektiren bir durum yok.</li>
                </ul>
              )}
              <p className="text-meta text-fg-muted">Buradaki sayılar örnektir. Gerçek üründe sayıları sistem hesaplar; yapay zekâ yalnızca açıklar ve öneri yapar.</p>
              <Diff rows={student ? STUDENT_DIFF : COACH_DIFF} />
            </CardBody>
            <DisabledActions />
          </Card>

          {!student ? (
            <Card as="article">
              <CardHeader title="Mesaj taslağı" action={<AIBadge />} />
              <CardBody>
                <p className="rounded-lg bg-subtle px-3.5 py-3 text-body leading-relaxed text-fg">
                  Merhaba, bu hafta matematikteki düzenin çok iyi. Fen bölümünde süreyi rahatlatmak için perşembeye kısa bir set ekledim; denemeden sonra birlikte bakalım.
                </p>
                <p className="mt-2 text-meta text-fg-muted">Taslak hiçbir zaman otomatik gönderilmez; kopyalayıp düzenler ve kendin gönderirsin. Mesaj geçmişi yapay zekâya gönderilmez.</p>
              </CardBody>
              <DisabledActions editLabel="Mesaj kutusuna kopyala" />
            </Card>
          ) : null}

          <div className="rounded-card border border-line-subtle bg-surface p-3">
            <label htmlFor="yz-soru" className="sr-only">
              Asistana soru yaz (devre dışı)
            </label>
            <div className="flex items-end gap-2">
              <Textarea id="yz-soru" autoGrow disabled placeholder="Asistan üretimde kapalı" aria-describedby="yz-kapali" />
              <Button disabled aria-label="Gönder (devre dışı)" className="h-11">
                <Ban aria-hidden />
              </Button>
            </div>
          </div>
        </div>

        <aside className="space-y-4" aria-label="Asistan kuralları">
          <Card>
            <CardHeader title="Açıldığında nasıl çalışacak" level={3} />
            <CardBody>
              <ul className="space-y-2.5 text-sm text-fg-secondary">
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> Öneri yalnızca {student ? "sen" : "sen ve öğrencinin izni"} onaylarsa uygulanır.
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> Ad, e-posta gibi kimlik bilgileri gönderilmez.
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {student ? "Sohbetlerini yalnızca sen görürsün; velin ve koçun göremez." : "Öğrencinin “Yapay zekâ asistanı” paylaşımını açması gerekir."}
                </li>
                <li className="flex gap-2">
                  <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Psikolojik danışmanlık, tıbbi tavsiye, öğrenciler arası kıyaslama yapmaz.
                </li>
              </ul>
            </CardBody>
          </Card>
          {student ? (
            <p className="px-1 text-meta leading-relaxed text-fg-muted">
              Kendini kötü hissediyorsan bir yetişkinle konuş. Acil bir durumda <strong className="text-fg">112</strong>’yi ara.
            </p>
          ) : (
            <p className="px-1 text-meta leading-relaxed text-fg-muted">
              “Yapay zekâ asistanı” paylaşımını açmayan öğrenci için asistan kullanılamaz; 18 yaşından küçükler için en geç açılır.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
