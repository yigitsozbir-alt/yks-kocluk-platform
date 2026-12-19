"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw, Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Banner, type BannerTone } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Textarea } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { ProgressRing } from "@/components/ui/progress-ring";
import { RadioCards } from "@/components/ui/radio-cards";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SwitchField } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { SubjectChip } from "@/components/domain/subject";
import { ColumnBars } from "@/components/charts/column-bars";
import { Sparkline } from "@/components/charts/sparkline";
import { MultiTrendChart } from "@/components/charts/multi-trend";
import { SUBJECT_ORDER } from "@/data/subjects";
import { PublicShell, WRAP } from "./public-shell";
import { cn } from "@/lib/cn";
import { TYPE } from "@/lib/typography";

const SECTIONS = [
  ["renkler", "Renkler"],
  ["tipografi", "Tipografi"],
  ["olculer", "Ölçüler"],
  ["bilesenler", "Bileşenler"],
  ["formlar", "Formlar"],
  ["durumlar", "Durumlar"],
  ["grafikler", "Grafikler"],
] as const;

const COLOR_GROUPS: { title: string; note?: string; tokens: [string, string][] }[] = [
  { title: "Marka — Premium Indigo", note: "Yalnızca eylem, seçim ve odak için. Grafiklerde, ders ve durum renklerinde kullanılmaz.", tokens: [["--action-primary", "Birincil"], ["--action-primary-hover", "Üzerine gelme"], ["--action-primary-active", "Basılı"], ["--action-primary-subtle", "Hafif zemin"], ["--action-primary-subtle-line", "Hafif kenar"], ["--focus-ring", "Odak halkası"]] },
  { title: "Zemin ve yüzeyler", tokens: [["--bg-canvas", "Zemin"], ["--bg-surface", "Yüzey"], ["--bg-surface-raised", "Yükseltilmiş yüzey"], ["--bg-subtle", "Hafif"], ["--bg-hover", "Üzerine gelme"]] },
  { title: "Metin ve kenar", tokens: [["--text-primary", "Birincil metin"], ["--text-secondary", "İkincil metin"], ["--text-muted", "Soluk metin"], ["--text-link", "Bağlantı"], ["--border-default", "Kenar"], ["--border-strong", "Form kenarı"]] },
  { title: "Durum", note: "Başarı, uyarı, hata ve bilgi her zaman simge veya metinle birlikte kullanılır.", tokens: [["--feedback-success-solid", "Başarı"], ["--feedback-warning-solid", "Uyarı"], ["--feedback-danger-solid", "Hata"], ["--feedback-info-solid", "Bilgi"], ["--action-danger", "Tehlikeli eylem"]] },
  { title: "Veri serileri", note: "Markadan ve derslerden bağımsız. Sabit sırayla atanır; her serinin ayrıca işaretçi biçimi ve çizgi deseni vardır.", tokens: [["--chart-series-1", "Seri 1"], ["--chart-series-2", "Seri 2"], ["--chart-series-3", "Seri 3"], ["--chart-series-4", "Seri 4"], ["--chart-series-5", "Seri 5"], ["--chart-neutral", "Nötr / diğer"]] },
  { title: "Bağlam", note: "Panelin kime ait olduğunu üst çubukta küçük bir işaretle belirtir; ana arayüz rengi değildir.", tokens: [["--context-student", "Öğrenci"], ["--context-coach", "Koç"], ["--context-org", "Kurum"], ["--context-guardian", "Veli"]] },
];

const TYPE_SCALE: [string, string, string][] = [
  ["Sayfa başlığı", TYPE.pageTitle, "TYPE.pageTitle · text-xl → sm:text-2xl · 20/24 · 600"],
  ["Karşılama başlığı", TYPE.authTitle, "TYPE.authTitle · text-2xl → sm:text-title · 24/28 · 600"],
  ["Bölüm başlığı", "text-lg font-semibold", "text-lg · 18 · 600"],
  ["Kart başlığı", TYPE.cardTitle, "TYPE.cardTitle · text-body · 15 · 600"],
  ["Modal başlığı", TYPE.dialogTitle, "TYPE.dialogTitle · text-base · 16 · 600"],
  ["Gövde", "text-body", "text-body · 15 · 400"],
  ["Arayüz metni", "text-sm text-fg-secondary", "text-sm · 14 · 400"],
  ["Açıklama", "text-meta text-fg-muted", "text-meta · 13 · 400"],
  ["Rozet ve etiket", "text-xs font-medium text-fg-secondary", "text-xs · 12 · 500"],
  ["Grafik ekseni", "text-caption text-fg-muted", "text-caption · 11 · 400"],
  ["Rakam (tablo)", "text-2xl font-semibold tabular-nums", "Eşit genişlikli rakamlar (.num)"],
];

const CONTROL_SIZES: [string, string, string][] = [
  ["control-xs", "h-control-xs", "28 — sıkı bölümlü seçici"],
  ["control-sm", "h-control-sm", "32 — küçük düğme, tablo içi eylem"],
  ["control-md", "h-control-md", "36 — varsayılan düğme"],
  ["control-field", "h-control-field", "40 — giriş alanı, seçim kutusu, sekme"],
  ["control-lg", "h-control-lg", "44 — büyük düğme, telefonda birincil eylem"],
];

const RADII: [string, string, string][] = [
  ["bar", "rounded-bar", "4 — grafik çubuğu"],
  ["control", "rounded-control", "8 — düğme, giriş, rozet"],
  ["popover", "rounded-popover", "12 — menü, açılır pencere"],
  ["card", "rounded-card", "16 — kart, modal, bildirim"],
  ["sheet", "rounded-sheet", "20 — çekmece"],
];

const SHADOWS: [string, string, string][] = [
  ["card", "shadow-card", "Kart, dış çizgili düğme"],
  ["selected", "shadow-selected", "Bölümlü seçicide seçili öğe"],
  ["tooltip", "shadow-tooltip", "İpucu"],
  ["popover", "shadow-popover", "Menü, açılır pencere, bildirim"],
  ["dialog", "shadow-dialog", "Modal ve çekmece"],
];

export function DesignSystem() {
  return (
    <PublicShell>
      <div className={cn(WRAP, "py-10 sm:py-14")}>
        <header className="max-w-2xl">
          <p className="text-sm font-medium text-fg-secondary">Prototip · Faz 1.2 · tasarım sistemi donduruldu</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">Tasarım sistemi</h1>
          <p className="mt-3 text-body leading-relaxed text-fg-secondary">
            Bütün paneller aynı anlamsal renkleri, bileşenleri ve durum kalıplarını kullanır. Açık ve koyu tema aynı değişkenlerden üretilir; tema düğmesiyle karşılaştırabilirsin.
          </p>
          <p className="mt-3 text-meta text-fg-muted">
            Koyu temanın ilk sürümde olup olmayacağı <OpenDecision code="UX-Q3" note="Koyu tema UX belgesinde açık karar; prototipte tam desteklenir." />, bileşen temeli (Radix veya React Aria) <OpenDecision code="UX-Q4" note="Prototipte Radix kullanıldı; üretim için seçim açık." />.
          </p>
        </header>

        <nav aria-label="Bölümler" className="sticky top-16 z-10 -mx-5 mt-8 border-b border-line-subtle bg-canvas/95 px-5 backdrop-blur sm:-mx-8 sm:px-8">
          <ul className="flex gap-1 overflow-x-auto py-2">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-fg-secondary hover:bg-hover hover:text-fg">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-10 space-y-16">
          <Block id="renkler" title="Renkler" description="Bileşenler ham renk değil anlamsal değişken kullanır (src/styles/tokens.css). Birincil eylem rengi çivit; gradyan kullanılmaz.">
            <div className="space-y-8">
              <Banner tone="prototype" title="Renk kimliği: A — Premium Indigo (Faz 1.2)">
                Ürün sahibi kararıyla dondurulan varsayılan görünüm. Grafik renkleri markadan bağımsızdır; Matematik ve Geometri ders renkleri markadan uzaklaştırıldı.{" "}
                <Link href="/tasarim/renkler" className="font-medium text-link underline underline-offset-2">
                  Faz 1.1 karar kaydını aç
                </Link>
              </Banner>
              {COLOR_GROUPS.map((g) => (
                <div key={g.title}>
                  <h3 className="text-sm font-semibold text-fg">{g.title}</h3>
                  {g.note ? <p className="mt-1 text-meta text-fg-muted">{g.note}</p> : null}
                  <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {g.tokens.map(([v, label]) => (
                      <li key={v} className="overflow-hidden rounded-lg border border-line-subtle bg-surface">
                        <span className="block h-14 border-b border-line-subtle" style={{ background: `var(${v})` }} aria-hidden />
                        <span className="block px-3 py-2">
                          <span className="block text-sm font-medium text-fg">{label}</span>
                          <code className="block truncate text-xs text-fg-muted">{v}</code>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <h3 className="text-sm font-semibold text-fg">Dersler</h3>
                <p className="mt-1 text-meta text-fg-muted">Ders rengi tek başına anlam taşımaz; her yerde simge ve adla birlikte görünür. Sekiz rengin tümü renk körlüğüne karşı ayırt edilemez, bu yüzden ikincil kodlama zorunludur.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {SUBJECT_ORDER.map((s) => (
                    <SubjectChip key={s} id={s} />
                  ))}
                </div>
              </div>
            </div>
          </Block>

          <Block id="tipografi" title="Tipografi" description="Inter (değişken). Türkçe karakterler ve eşit genişlikli rakamlar desteklenir.">
            <Card>
              <CardBody className="divide-y divide-line-subtle py-0">
                {TYPE_SCALE.map(([name, cls, meta]) => (
                  <div key={name} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <span className={cn("min-w-0 text-fg", cls)}>{name === "Rakam (tablo)" ? "72,25 net" : `${name}: Haftalık plan`}</span>
                    <span className="shrink-0 text-xs text-fg-muted">{meta}</span>
                  </div>
                ))}
              </CardBody>
            </Card>
          </Block>

          <Block id="olculer" title="Ölçüler" description="Kontrol yükseklikleri, köşe yarıçapı ve gölge rolleri. Boşluklar 4 px ızgarasındadır; kart, sayfa ve pencere iç boşlukları duyarlı token'larla verilir.">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
              <Card>
                <CardHeader title="Kontrol yükseklikleri" level={3} />
                <CardBody className="space-y-2.5">
                  {CONTROL_SIZES.map(([name, cls, meta]) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className={cn("flex w-16 shrink-0 items-center justify-center rounded-control border border-line bg-subtle text-caption text-fg-muted", cls)} aria-hidden>
                        {name.replace("control-", "")}
                      </span>
                      <span className="min-w-0 text-meta text-fg-secondary">
                        <code className="text-fg">{cls}</code> · {meta}
                      </span>
                    </div>
                  ))}
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Köşe yarıçapı" level={3} />
                <CardBody className="space-y-2.5">
                  {RADII.map(([name, cls, meta]) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className={cn("size-9 shrink-0 border border-line-strong bg-subtle", cls)} aria-hidden />
                      <span className="min-w-0 text-meta text-fg-secondary">
                        <code className="text-fg">{cls}</code> · {meta}
                      </span>
                    </div>
                  ))}
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Gölge rolleri" level={3} />
                <CardBody className="space-y-3">
                  {SHADOWS.map(([name, cls, meta]) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className={cn("size-9 shrink-0 rounded-control border border-line-subtle bg-raised", cls)} aria-hidden />
                      <span className="min-w-0 text-meta text-fg-secondary">
                        <code className="text-fg">{cls}</code> · {meta}
                      </span>
                    </div>
                  ))}
                </CardBody>
              </Card>
            </div>
          </Block>

          <Block id="bilesenler" title="Bileşenler" description="Her kontrol üzerine gelme, basma ve klavye odağı durumlarına sahiptir; dokunma hedefleri mobilde en az 44 px.">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Düğmeler" level={3} />
                <CardBody className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button>Kaydet</Button>
                    <Button variant="secondary">Vazgeç</Button>
                    <Button variant="outline">Dışa aktar</Button>
                    <Button variant="ghost">Atla</Button>
                    <Button variant="danger">Sil</Button>
                    <Button variant="link">Ayrıntılar</Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm">Küçük</Button>
                    <Button size="md">Orta</Button>
                    <Button size="lg">Büyük</Button>
                    <Button loading>Kaydediliyor</Button>
                    <Button disabled>Devre dışı</Button>
                  </div>
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Rozetler ve kişiler" level={3} />
                <CardBody className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ["neutral", "Nötr"],
                        ["primary", "Birincil"],
                        ["success", "Tamamlandı"],
                        ["warning", "Dikkat"],
                        ["danger", "Gecikti"],
                        ["info", "Bilgi"],
                        ["student", "Öğrenci"],
                        ["coach", "Koç"],
                        ["org", "Kurum"],
                        ["guardian", "Veli"],
                        ["outline", "Çerçeve"],
                      ] as [BadgeTone, string][]
                    ).map(([t, l]) => (
                      <Badge key={t} tone={t}>
                        {l}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name="Elif Aksoy" size="md" tone="student" />
                    <Avatar name="Burak Aydın" size="md" tone="coach" />
                    <Avatar name="Kavşak Eğitim" size="md" tone="org" />
                    <Avatar name="Ayşe Aksoy" size="md" tone="guardian" />
                    <OpenDecision code="ÖRNEK" note="Belgelerde karara bağlanmamış konular arayüzde bu işaretle gösterilir." />
                  </div>
                </CardBody>
              </Card>
              <Card className="lg:col-span-2">
                <CardHeader title="Bildirim şeritleri" level={3} />
                <CardBody className="grid gap-3 md:grid-cols-2">
                  {(
                    [
                      ["info", "Bilgi", "Velin onayı bekleniyor."],
                      ["success", "Başarılı", "Deneme kaydedildi."],
                      ["warning", "Dikkat", "Koltuklar doldu; yeni ilişkiler bekler."],
                      ["danger", "Hata", "Kayıt yapılamadı. Bağlantını kontrol edip yeniden dene."],
                      ["neutral", "Not", "Bu ekran yalnızca senin içindir."],
                      ["prototype", "Prototip", "Bu işlem gerçekte yapılmaz."],
                    ] as [BannerTone, string, string][]
                  ).map(([tone, title, text]) => (
                    <Banner key={tone} tone={tone} title={title}>
                      {text}
                    </Banner>
                  ))}
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Sekmeler ve seçiciler" level={3} />
                <CardBody className="space-y-5">
                  <Tabs defaultValue="a">
                    <TabsList aria-label="Örnek sekmeler">
                      <TabsTrigger value="a">Plan</TabsTrigger>
                      <TabsTrigger value="b">Denemeler</TabsTrigger>
                      <TabsTrigger value="c">Notlar</TabsTrigger>
                    </TabsList>
                    <TabsContent value="a" className="pt-3 text-sm text-fg-secondary">Bu haftanın görevleri.</TabsContent>
                    <TabsContent value="b" className="pt-3 text-sm text-fg-secondary">TYT ve AYT sonuçları.</TabsContent>
                    <TabsContent value="c" className="pt-3 text-sm text-fg-secondary">Koç notları.</TabsContent>
                  </Tabs>
                  <SegmentedDemo />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="İlerleme" level={3} />
                <CardBody className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <ProgressRing value={7} max={11} label="Bugünkü görevler" valueText="11 görevden 7’si tamamlandı">
                    <span className="text-xl font-semibold tabular-nums text-fg">7/11</span>
                  </ProgressRing>
                  <div className="min-w-0 flex-1 space-y-4">
                    <ProgressBar value={64} label="Haftalık ilerleme" showLabel valueText="%64" />
                    <ProgressBar value={87} max={90} label="Koltuk kullanımı" showLabel valueText="87 / 90" tone="warning" />
                  </div>
                </CardBody>
              </Card>
            </div>
          </Block>

          <Block id="formlar" title="Formlar" description="Etiket her zaman görünür; hata metni alanın altında ve ekran okuyucuya bağlı. İlk hatalı alana odak taşınır.">
            <FormsDemo />
          </Block>

          <Block id="durumlar" title="Durumlar" description="Her veri alanı için boş, yükleniyor, hata ve başarı halleri tanımlıdır.">
            <StatesDemo />
          </Block>

          <Block id="grafikler" title="Grafikler" description="Grafik renkleri markadan ve derslerden bağımsızdır (chart-*). Renk tek başına anlam taşımaz: çok serili grafiklerde işaretçi biçimi ve çizgi deseni de değişir; her grafiğin ekran okuyucu için metin veya tablo karşılığı vardır.">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Haftalık tamamlama" level={3} />
                <CardBody>
                  <ColumnBars
                    caption="Son 5 haftanın görev tamamlama oranı (örnek)"
                    format="percent"
                    valueHeader="Tamamlama"
                    max={100}
                    data={[
                      { label: "9 Kas", fullLabel: "9 Kasım haftası", value: 72 },
                      { label: "16 Kas", fullLabel: "16 Kasım haftası", value: 81 },
                      { label: "23 Kas", fullLabel: "23 Kasım haftası", value: 64 },
                      { label: "30 Kas", fullLabel: "30 Kasım haftası", value: 78 },
                      { label: "7 Ara", fullLabel: "7 Aralık haftası", value: 58, current: true },
                    ]}
                  />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Satır içi eğilim" level={3} />
                <CardBody className="flex items-center gap-4">
                  <Sparkline values={[61.5, 63.25, 60, 66.75, 68.5, 71]} label="Son 6 TYT denemesinin toplam net eğilimi: 61,5’ten 71’e" width={160} height={44} />
                  <p className="text-sm text-fg-secondary">Koç listesinde öğrenci başına son denemelerin yönünü gösterir.</p>
                </CardBody>
              </Card>
              <Card className="lg:col-span-2">
                <CardHeader title="Çok serili eğilim" level={3} description="Seri 1–4: renk + işaretçi + çizgi deseni" />
                <CardBody>
                  <MultiTrendChart
                    height={220}
                    label="Örnek TYT bölüm netleri, 5 deneme: Türkçe 26'dan 31'e, Sosyal 11'den 14'e, Temel Matematik 18'den 25'e, Fen 9'dan 13'e"
                    series={[
                      { key: "tur", label: "Türkçe" },
                      { key: "sos", label: "Sosyal" },
                      { key: "mat", label: "Temel Matematik" },
                      { key: "fen", label: "Fen" },
                    ]}
                    data={[
                      { label: "D1", tur: 26, sos: 11, mat: 18, fen: 9 },
                      { label: "D2", tur: 28, sos: 12, mat: 19, fen: 10 },
                      { label: "D3", tur: 27, sos: 12.5, mat: 22, fen: 10.5 },
                      { label: "D4", tur: 30, sos: 13, mat: 23, fen: 12 },
                      { label: "D5", tur: 31, sos: 14, mat: 25, fen: 13 },
                    ]}
                  />
                </CardBody>
              </Card>
            </div>
          </Block>
        </div>
      </div>
    </PublicShell>
  );
}

function Block({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-32">
      <h2 id={`${id}-h`} className="text-xl font-semibold tracking-tight text-fg">
        {title}
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-fg-secondary">{description}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function SegmentedDemo() {
  const [v, setV] = useState<"gun" | "hafta">("hafta");
  return <Segmented label="Görünüm" value={v} onValueChange={setV} options={[{ value: "gun", label: "Gün" }, { value: "hafta", label: "Hafta" }]} />;
}

function FormsDemo() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | undefined>();
  const [field, setField] = useState("SAY");
  const [mode, setMode] = useState<"" | "a" | "b">("a");
  const [check, setCheck] = useState(true);
  const [sw, setSw] = useState(false);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
      <Card>
        <CardBody className="space-y-5 pt-5">
          <Field label="Deneme adı" required error={err} hint="Yayınevi ve numara yeterli.">
            {(a) => (
              <Input
                {...a}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErr(undefined);
                }}
                placeholder="Örneğin TYT Genel Deneme 4"
              />
            )}
          </Field>
          <Field label="Alan">{(a) => <Select {...a} value={field} onValueChange={setField} options={[{ value: "SAY", label: "Sayısal" }, { value: "EA", label: "Eşit ağırlık" }, { value: "SÖZ", label: "Sözel" }, { value: "DİL", label: "Yabancı dil" }]} />}</Field>
          <Field label="Not" optional>
            {(a) => <Textarea {...a} rows={3} placeholder="Kısa bir not" />}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                if (!name.trim()) return setErr("Deneme adını yaz.");
                toast({ title: "Kaydedildi", description: "Prototip: veri sayfa yenilenince sıfırlanır.", tone: "success" });
              }}
            >
              Doğrula ve kaydet
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary">İletişim kutusu</Button>
              </DialogTrigger>
              <DialogContent
                title="Görevi silmek istiyor musun?"
                description="Bu işlem geri alınamaz."
                footer={
                  <>
                    <DialogClose asChild>
                      <Button variant="secondary">Vazgeç</Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button variant="danger">Sil</Button>
                    </DialogClose>
                  </>
                }
              >
                <p className="text-sm text-fg-secondary">Odak kutunun içinde kalır; Escape ile kapanır ve odak açan düğmeye döner.</p>
              </DialogContent>
            </Dialog>
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardBody className="space-y-5 pt-5">
          <RadioCards
            label="Ödeme modu"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "a", label: "Kurum öder", description: "Koltuk kullanır" },
              { value: "b", label: "Platform dışı", description: "Ödeme takibi yapılmaz" },
            ]}
          />
          <Checkbox checked={check} onCheckedChange={setCheck} label="Aydınlatma metnini okudum." description="Okundu kaydı açık rıza değildir." />
          <SwitchField label="Gün sonu notları" description="Koçun enerji puanını ve kısa notunu görebilir." checked={sw} onCheckedChange={setSw} />
        </CardBody>
      </Card>
    </div>
  );
}

function StatesDemo() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const reload = () => {
    setFailed(false);
    setLoading(true);
    setTimeout(() => setLoading(false), 1200);
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">
      <Card>
        <CardHeader title="Boş" level={3} />
        <CardBody>
          <EmptyState compact icon={<Inbox />} title="Henüz deneme yok" description="İlk denemeni girince net grafiğin burada oluşur." action={<Button size="sm">Deneme ekle</Button>} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Arama sonucu yok" level={3} />
        <CardBody>
          <EmptyState compact icon={<Search />} title="“Kimya” için sonuç yok" description="Filtreleri temizleyip yeniden dene." action={<Button size="sm" variant="secondary">Filtreleri temizle</Button>} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Yükleniyor" level={3} action={<Button size="sm" variant="ghost" onClick={reload}><RefreshCw aria-hidden /> Yeniden yükle</Button>} />
        <CardBody>
          <div aria-busy={loading} aria-live="polite">
            {loading ? (
              <div className="space-y-3" aria-label="Yükleniyor">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-9 w-32" />
              </div>
            ) : (
              <p className="text-sm text-fg-secondary">İçerik hazır. Yükleme halini görmek için “Yeniden yükle”ye bas; iskelet, gerçek düzenin şeklini korur.</p>
            )}
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Hata ve başarı" level={3} />
        <CardBody className="space-y-3">
          {failed ? (
            <Banner tone="danger" role="alert" title="Plan yüklenemedi" action={<Button size="sm" variant="secondary" onClick={reload}>Yeniden dene</Button>}>
              Bağlantı kesildi. Girdiğin bilgiler kaybolmadı.
            </Banner>
          ) : (
            <p className="text-sm text-fg-secondary">Hata metni ne olduğunu ve ne yapılacağını söyler; teknik kod göstermez.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setFailed(true)}>
              <AlertTriangle aria-hidden /> Hata göster
            </Button>
            <Button size="sm" variant="secondary" onClick={() => toast({ title: "Görev tamamlandı", tone: "success", action: { label: "Geri al", onClick: () => undefined } })}>
              Başarı bildirimi
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
