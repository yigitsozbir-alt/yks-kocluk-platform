"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type MouseEvent } from "react";
import { Checkbox as C } from "radix-ui";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  FlaskConical,
  LayoutGrid,
  Lock,
  MessageCircle,
  Minus,
  Rows3,
  Search,
  Send,
  ShieldQuestion,
  TrendingDown,
  TrendingUp,
  UserPlus,
  UserRoundX,
  X,
} from "lucide-react";
import { useStore } from "@/state/store";
import { DEMO_COACH } from "@/state/access";
import { CURRENT_WEEK, FLAG_RULES, coachTasks, tasksInWeek, type Flag, type FlagKind } from "@/state/selectors";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea, Field } from "@/components/ui/input";
import { Popover } from "@/components/ui/popover";
import { ProgressBar } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { Sparkline } from "@/components/charts/sparkline";
import { WeekBars, buildDayBars } from "@/components/charts/week-bars";
import { OpenDecision } from "@/components/domain/open-decision";
import { cn } from "@/lib/cn";
import { DEMO_TODAY, relativeTime } from "@/lib/dates";
import { formatNet, formatPercent, formatSignedNet, matchesSearch, trCollator } from "@/lib/format";
import { EXTRA_ROSTER, ROSTER } from "@/data/roster";
import type { StudentProfile } from "@/data/types";
import { MSG_LABEL, useCoachRows, type CoachRow, type MsgStatus } from "./rows";

type StatusFilter = "all" | "flagged" | "unread" | "pending";
type SortKey = "attention" | "name" | "grade" | "field" | "net" | "delta" | "completion" | "activity" | "message";
type Dir = "asc" | "desc";
type View = "cards" | "table";

const FIELD_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit ağırlık", SÖZ: "Sözel", DİL: "Dil" };
const FLAG_ICON: Record<FlagKind, typeof Clock> = { idle: Clock, lowCompletion: CircleAlert, netDrop: TrendingDown, skipStreak: UserRoundX };
const GRADE_RANK: Record<string, number> = { "11": 0, "12": 1, Mezun: 2 };
const MSG_RANK: Record<MsgStatus, number> = { unread: 0, awaiting: 1, ok: 2, none: 3, closed: 4 };
const PAGE_SIZES = [25, 50, 100] as const;

/** İlk tıklamada en yararlı yön: dikkat ve mesajda "önce eylem gerektiren", tamamlama/etkinlikte "önce geride kalan". */
const DEFAULT_DIR: Record<SortKey, Dir> = { attention: "desc", name: "asc", grade: "asc", field: "asc", net: "desc", delta: "asc", completion: "asc", activity: "asc", message: "asc" };
const SORT_LABEL: Record<SortKey, string> = {
  attention: "Dikkat",
  name: "Ad",
  grade: "Sınıf",
  field: "Alan",
  net: "Son TYT",
  delta: "Net değişimi",
  completion: "Haftalık tamamlama",
  activity: "Son etkinlik",
  message: "Mesaj durumu",
};

const SORT_PRESETS = [
  { value: "attention:desc", label: "Önce dikkat gerektiren" },
  { value: "message:asc", label: "Önce yanıt bekleyen mesaj" },
  { value: "completion:asc", label: "Tamamlama (düşükten)" },
  { value: "delta:asc", label: "Net değişimi (düşüştekiler önce)" },
  { value: "net:desc", label: "Son TYT (yüksekten)" },
  { value: "activity:asc", label: "Son etkinlik (en eski önce)" },
  { value: "name:asc", label: "Ada göre (A–Z)" },
];

/** Tablo başlığıyla seçilen ve hazır listede olmayan sıralama da seçicide görünsün. */
function sortOptions(sort: { key: SortKey; dir: Dir }) {
  const v = `${sort.key}:${sort.dir}`;
  return SORT_PRESETS.some((o) => o.value === v) ? SORT_PRESETS : [...SORT_PRESETS, { value: v, label: `${SORT_LABEL[sort.key]} (${sort.dir === "asc" ? "artan" : "azalan"})` }];
}

export function subLine(p: StudentProfile) {
  return `${p.grade === "Mezun" ? "Mezun" : `${p.grade}. sınıf`} · ${FIELD_LABEL[p.field] ?? p.field}`;
}

const attentionScore = (r: CoachRow) => r.flags.length * 10 + (r.unread > 0 ? 3 : 0) + (!r.active ? 1 : 0);

/** Boş değerler (koçluk başlamadı, paylaşım kapalı, deneme yok) yönden bağımsız olarak hep sonda. */
function sortRows(rows: CoachRow[], key: SortKey, dir: Dir) {
  const byName = (a: CoachRow, b: CoachRow) => trCollator.compare(a.s.name, b.s.name);
  const k = dir === "asc" ? 1 : -1;
  const by = <T,>(get: (r: CoachRow) => T | null, diff: (x: T, y: T) => number) => (a: CoachRow, b: CoachRow) => {
    const x = get(a);
    const y = get(b);
    if (x === null && y === null) return byName(a, b);
    if (x === null) return 1;
    if (y === null) return -1;
    return diff(x, y) * k || byName(a, b);
  };
  const num = (get: (r: CoachRow) => number | null) => by(get, (x, y) => x - y);
  const cmp: Record<SortKey, (a: CoachRow, b: CoachRow) => number> = {
    attention: num(attentionScore),
    name: (a, b) => byName(a, b) * k,
    grade: num((r) => (r.profile ? (GRADE_RANK[r.profile.grade] ?? 9) : null)),
    field: by((r) => (r.profile ? (FIELD_LABEL[r.profile.field] ?? "") : null), (x, y) => trCollator.compare(x, y)),
    net: num((r) => (r.canExams ? r.lastNet : null)),
    delta: num((r) => (r.canExams ? r.delta : null)),
    completion: num((r) => r.completion),
    activity: num((r) => (r.activityAt ? Date.parse(r.activityAt) : null)),
    message: num((r) => MSG_RANK[r.msg]),
  };
  return [...rows].sort(cmp[key]);
}

export function CoachHome() {
  const router = useRouter();
  const { state, dispatch } = useStore();
  const rows = useCoachRows();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [grade, setGrade] = useState("all");
  const [field, setField] = useState("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: Dir }>({ key: "attention", dir: "desc" });
  const [view, setView] = useState<View>("cards");
  const [selectedId, setSelectedId] = useState<string>("elif");
  const [pageSize, setPageSize] = useState<number>(25);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);

  const counts = useMemo(
    () => ({
      flagged: rows.filter((r) => r.flags.length > 0).length,
      unread: rows.filter((r) => r.unread > 0).length,
      awaiting: rows.filter((r) => r.msg === "unread" || r.msg === "awaiting").length,
      pending: rows.filter((r) => !r.active).length,
      avg: (() => {
        const xs = rows.flatMap((r) => (r.completion === null ? [] : [r.completion]));
        return xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null;
      })(),
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const f = rows.filter((r) => {
      if (status === "flagged" && r.flags.length === 0) return false;
      if (status === "unread" && r.unread === 0) return false;
      if (status === "pending" && r.active) return false;
      if (grade !== "all" && r.profile?.grade !== grade) return false;
      if (field !== "all" && r.profile?.field !== field) return false;
      return query ? matchesSearch([r.s.name, ...(r.profile?.targets ?? [])].join(" "), query) : true;
    });
    return sortRows(f, sort.key, sort.dir);
  }, [rows, status, grade, field, sort, query]);

  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pageCount);
  const pageRows = visible.slice((current - 1) * pageSize, current * pageSize);
  const selected = pageRows.find((r) => r.s.id === selectedId) ?? pageRows[0];
  const filtered = !!query || status !== "all" || grade !== "all" || field !== "all";
  const pickedRows = rows.filter((r) => picked.has(r.s.id));

  // Filtre/sıralama değişince ilk sayfaya dön.
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setGrade("all");
    setField("all");
    setPage(1);
  };
  const toggleSort = (key: SortKey) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: DEFAULT_DIR[key] }));
    setPage(1);
  };

  const onCardClick = (e: MouseEvent, id: string) => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      e.preventDefault();
      setSelectedId(id);
    }
  };

  // Sistemin bugün atadığı öğrenciler ("Öğrenci arıyorum" açıkken öğrenci "Bana koç atansın" dedi).
  const newlyAssigned = rows.filter((r) => r.rel?.origin === "auto" && r.rel.since === DEMO_TODAY && !state.dismissedAutoNotices.includes(r.rel.id));

  const statusFilters: { value: StatusFilter; label: string; count: number }[] = [
    { value: "all", label: "Tümü", count: rows.length },
    { value: "flagged", label: "Dikkat gerektiren", count: counts.flagged },
    { value: "unread", label: "Okunmamış mesaj", count: counts.unread },
    { value: "pending", label: "Veli onayı bekleyen", count: counts.pending },
  ];

  return (
    <div>
      <PageHeader
        title="Öğrenciler"
        description={(() => {
          // Sistemin atadığı öğrenci bireyseldir (kurum koltuğu kullanmaz): kurumdan gelenlerle ayrı sayılır.
          const bireysel = rows.filter((r) => r.rel && r.rel.orgId !== "kavsak").length;
          return bireysel
            ? `${rows.length} öğrenci (${rows.length - bireysel} Kavşak Eğitim, ${bireysel} bireysel)`
            : `${rows.length} öğrenci · Kavşak Eğitim`;
        })()}
        actions={
          <Button asChild>
            <Link href="/koc/davetler">
              <UserPlus aria-hidden /> Öğrenci davet et
            </Link>
          </Button>
        }
      />

      {newlyAssigned.length ? (
        <div className="mb-4 space-y-3" data-auto-assigned>
          {newlyAssigned.map((r) => (
            <Banner
              key={r.rel!.id}
              tone="info"
              title="Yeni öğrenci atandı"
              action={
                <>
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/koc/ogrenciler/${r.s.id}`}>Öğrenciyi aç</Link>
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Kapat: ${r.s.name} atama uyarısı`} onClick={() => dispatch({ type: "coach/dismissAutoNotice", relationshipId: r.rel!.id })}>
                    Kapat
                  </Button>
                </>
              }
            >
              {r.s.name}{r.profile ? ` (${subLine(r.profile).replace(" · ", ", ")})` : ""} koç istedi; “Öğrenci arıyorum” açık olduğu için sana atandı. {r.active ? "Koçluk başladı." : "Koçluk, velisi onay verince başlar."}
            </Banner>
          ))}
        </div>
      ) : null}

      {/* Prototip: kadro ölçeği. 25 = gerçekçi örnek, 100 = yoğun liste denemesi. */}
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-dashed border-line px-3 py-2 text-meta text-fg-secondary">
        <FlaskConical className="size-4 shrink-0 text-fg-muted" aria-hidden />
        <span>Örnek ölçek (yalnızca prototip):</span>
        <Segmented
          size="sm"
          label="Örnek ölçek"
          value={state.coachScale}
          onValueChange={(v) => {
            dispatch({ type: "coach/scale", scale: v });
            setPage(1);
            setPicked(new Set());
          }}
          options={[
            { value: "base", label: `${ROSTER.length} öğrenci` },
            { value: "large", label: `${ROSTER.length + EXTRA_ROSTER.length} öğrenci` },
          ]}
        />
        <span className="text-xs text-fg-muted">Ek {EXTRA_ROSTER.length} öğrenci sentetiktir; sayfa yenilenince varsayılana döner ve kurum ekranlarındaki sayıları değiştirmez.</span>
      </div>

      {/* Eyleme dönüşen sayılar; tıklanınca filtreler */}
      <div className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line-subtle bg-line-subtle sm:grid-cols-4">
        <Stat label="Bu hafta ort. tamamlama" value={counts.avg === null ? "—" : formatPercent(counts.avg)} />
        <Stat label="Dikkat gerektiren" value={String(counts.flagged)} onClick={() => reset(setStatus)(status === "flagged" ? "all" : "flagged")} active={status === "flagged"} tone={counts.flagged ? "warning" : undefined} />
        <Stat label="Okunmamış sohbet" value={String(counts.unread)} onClick={() => reset(setStatus)(status === "unread" ? "all" : "unread")} active={status === "unread"} />
        <Stat label="Veli onayı bekleyen" value={String(counts.pending)} onClick={() => reset(setStatus)(status === "pending" ? "all" : "pending")} active={status === "pending"} />
      </div>

      {/* Araç çubuğu */}
      <div className="mb-3 flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
            <Input type="search" value={query} onChange={(e) => reset(setQuery)(e.target.value)} placeholder="Ad veya hedef ara" aria-label="Öğrenci ara" className="pl-9" />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Duruma göre süz">
            {statusFilters.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={status === f.value}
                onClick={() => reset(setStatus)(f.value)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-meta font-medium transition-colors",
                  status === f.value ? "border-transparent bg-inverse text-fg-inverse" : "border-line bg-surface text-fg-secondary hover:bg-subtle hover:text-fg",
                )}
              >
                {f.label}
                <span className={cn("num text-xs", status === f.value ? "opacity-80" : "text-fg-muted")}>{f.count}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <div className="sm:w-36">
            <Select
              aria-label="Sınıf"
              size="sm"
              value={grade}
              onValueChange={reset(setGrade)}
              options={[
                { value: "all", label: "Tüm sınıflar" },
                { value: "11", label: "11. sınıf" },
                { value: "12", label: "12. sınıf" },
                { value: "Mezun", label: "Mezun" },
              ]}
            />
          </div>
          <div className="sm:w-40">
            <Select
              aria-label="Alan"
              size="sm"
              value={field}
              onValueChange={reset(setField)}
              options={[{ value: "all", label: "Tüm alanlar" }, ...Object.entries(FIELD_LABEL).map(([value, label]) => ({ value, label }))]}
            />
          </div>
          <div className="col-span-2 flex items-center gap-2 sm:col-span-1 sm:w-auto">
            <div className="min-w-0 flex-1 sm:w-56 sm:flex-none">
              <Select
                aria-label="Sıralama"
                size="sm"
                value={`${sort.key}:${sort.dir}`}
                onValueChange={(v) => {
                  const [key, dir] = v.split(":") as [SortKey, Dir];
                  setSort({ key, dir });
                  setPage(1);
                }}
                options={sortOptions(sort)}
              />
            </div>
            <Segmented
              label="Görünüm"
              size="sm"
              value={view}
              onValueChange={setView}
              className="max-md:hidden"
              options={[
                { value: "cards", label: "Kart", icon: <LayoutGrid aria-hidden />, iconOnly: true },
                { value: "table", label: "Tablo", icon: <Rows3 aria-hidden />, iconOnly: true },
              ]}
            />
          </div>
          {filtered ? (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="col-span-2 justify-self-start sm:col-span-1">
              <X aria-hidden /> Filtreleri temizle
            </Button>
          ) : null}
        </div>
      </div>

      <p className="mb-3 text-meta text-fg-muted" aria-live="polite">
        {visible.length === rows.length ? `${rows.length} öğrenci` : `${rows.length} öğrenciden ${visible.length} tanesi gösteriliyor`}
        {pageCount > 1 ? ` · sayfa ${current}/${pageCount}` : ""}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-card border border-dashed border-line">
          <EmptyState
            icon={<Search />}
            title="Bu ölçütlere uyan öğrenci yok"
            description="Aramayı veya filtreleri değiştir."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Filtreleri temizle
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* Tablo yalnızca md ve üstünde; telefonda kartlar */}
          {view === "table" ? (
            <div className="max-md:hidden">
              {picked.size ? (
                <BulkBar
                  count={picked.size}
                  pageAllPicked={pageRows.every((r) => picked.has(r.s.id))}
                  total={visible.length}
                  allPicked={visible.every((r) => picked.has(r.s.id))}
                  onPickAll={() => setPicked(new Set(visible.map((r) => r.s.id)))}
                  onClear={() => setPicked(new Set())}
                  onMessage={() => setBulkOpen(true)}
                />
              ) : null}
              <StudentTable
                rows={pageRows}
                onOpen={(id) => router.push(`/koc/ogrenciler/${id}`)}
                sort={sort}
                onSort={toggleSort}
                picked={picked}
                onPick={(id, v) =>
                  setPicked((p) => {
                    const n = new Set(p);
                    if (v) n.add(id);
                    else n.delete(id);
                    return n;
                  })
                }
                onPickPage={(v) =>
                  setPicked((p) => {
                    const n = new Set(p);
                    pageRows.forEach((r) => (v ? n.add(r.s.id) : n.delete(r.s.id)));
                    return n;
                  })
                }
              />
            </div>
          ) : null}
          <div className={cn(view === "table" && "md:hidden")}>
            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" aria-label="Öğrenci listesi">
                {pageRows.map((r) => (
                  <li key={r.s.id}>
                    <StudentCard row={r} selected={selected?.s.id === r.s.id} onClick={(e) => onCardClick(e, r.s.id)} />
                  </li>
                ))}
              </ul>
              {selected ? <PreviewPanel row={selected} /> : null}
            </div>
          </div>
          <Pagination page={current} pageCount={pageCount} pageSize={pageSize} total={visible.length} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
        </>
      )}

      <p className="mt-6 text-meta leading-relaxed text-fg-muted">
        Dikkat işaretleri yapay zekâ değil, sabit kurallarla hesaplanır: {FLAG_RULES.idleDays}+ gün etkinlik yok, haftalık tamamlama %{FLAG_RULES.lowCompletion * 100} altı, son iki denemede {FLAG_RULES.netDrop}+ net düşüş, art arda {FLAG_RULES.skipStreak}+ atlanan görev.{" "}
        <OpenDecision code="Eşikler" note="Eşik değerleri örnektir; üretimde koç veya kurum tarafından ayarlanabilir olması önerilir." />
      </p>

      <BulkMessageDialog open={bulkOpen} onOpenChange={setBulkOpen} rows={pickedRows} onSent={() => setPicked(new Set())} />
    </div>
  );
}

function Stat({ label, value, onClick, active, tone }: { label: string; value: string; onClick?: () => void; active?: boolean; tone?: "warning" }) {
  const inner = (
    <>
      <span className="block text-meta text-fg-muted">{label}</span>
      <span className={cn("num mt-1 block text-xl font-semibold", tone === "warning" ? "text-warning" : "text-fg")}>{value}</span>
    </>
  );
  return onClick ? (
    <div className={cn("bg-surface", active && "bg-subtle")}>
      <button type="button" onClick={onClick} aria-pressed={active} className="block h-full w-full px-4 py-3 text-left transition-colors hover:bg-hover">
        {inner}
      </button>
    </div>
  ) : (
    <div className="bg-surface px-4 py-3">{inner}</div>
  );
}

export function FlagChip({ flag }: { flag: Flag }) {
  const Icon = FLAG_ICON[flag.kind];
  return (
    <Popover
      align="start"
      trigger={
        <button type="button" className="inline-flex h-6 items-center gap-1 rounded-md border border-warning-line bg-warning-bg px-1.5 text-xs font-medium text-warning hover:brightness-95" aria-label={`Dikkat: ${flag.label}. Ayrıntı için aç`}>
          <Icon className="size-3.5" aria-hidden />
          {flag.label}
        </button>
      }
    >
      <p className="font-medium text-fg">{flag.label}</p>
      <p className="mt-1 text-meta leading-relaxed text-fg-secondary">{flag.detail}</p>
      <p className="mt-2 text-xs text-fg-muted">Kural tabanlı işaret; bir değerlendirme veya tahmin değildir.</p>
    </Popover>
  );
}

/** Tabloda satır yüksekliği sabit kalsın: tek işaret doğrudan, birden çoğu tek düğmede toplanır. */
function FlagCell({ row: r }: { row: CoachRow }) {
  const { flags } = r;
  const { name } = r.s;
  // İşaretlerin çoğu ilerlemeden türer: ilerleme kapalıyken "—" yazmak "sorun yok" gibi okunurdu.
  if (!flags.length) return <span className="text-meta text-fg-muted">{r.active && !r.canProgress ? <Closed /> : "—"}</span>;
  if (flags.length === 1) return <FlagChip flag={flags[0]!} />;
  return (
    <Popover
      align="end"
      trigger={
        <button type="button" className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-md border border-warning-line bg-warning-bg px-1.5 text-xs font-medium text-warning hover:brightness-95" aria-label={`${name}: ${flags.length} dikkat işareti. Ayrıntı için aç`}>
          <CircleAlert className="size-3.5" aria-hidden />
          {flags.length} işaret
        </button>
      }
    >
      <ul className="space-y-2.5">
        {flags.map((f) => {
          const Icon = FLAG_ICON[f.kind];
          return (
            <li key={f.kind} className="flex gap-2">
              <Icon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              <div>
                <p className="font-medium text-fg">{f.label}</p>
                <p className="text-meta leading-relaxed text-fg-secondary">{f.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-fg-muted">Kural tabanlı işaretler; değerlendirme veya tahmin değildir.</p>
    </Popover>
  );
}

export function DeltaText({ delta }: { delta: number | null }) {
  if (delta === null) return <span className="text-fg-muted">—</span>;
  const up = delta > 0.005;
  const down = delta < -0.005;
  const Icon = up ? TrendingUp : down ? TrendingDown : null;
  return (
    <span className={cn("num inline-flex items-center gap-1 font-medium", up ? "text-success" : down ? "text-danger" : "text-fg-secondary")}>
      {Icon ? <Icon className="size-3.5" aria-hidden /> : null}
      {formatSignedNet(delta)}
      <span className="sr-only">{up ? " artış" : down ? " düşüş" : " değişim yok"}</span>
    </span>
  );
}

/** Mesaj durumu: metin + simge; renk tek başına anlam taşımaz. */
export function MsgPill({ row: r }: { row: CoachRow }) {
  if (r.msg === "none") return <span className="text-meta text-fg-muted">—</span>;
  if (r.msg === "closed")
    return (
      <span className="inline-flex items-center gap-1 text-meta text-fg-muted">
        <Lock className="size-3.5" aria-hidden /> Kapalı<span className="sr-only"> (mesaj paylaşımı kapalı)</span>
      </span>
    );
  if (r.msg === "unread")
    return (
      <Badge tone="primary" size="sm" icon={<MessageCircle />}>
        <span className="num">{r.unread}</span> okunmamış
      </Badge>
    );
  if (r.msg === "awaiting")
    return (
      <Badge tone="info" size="sm">
        Yanıt bekliyor
      </Badge>
    );
  return <span className="text-meta text-fg-secondary">{MSG_LABEL.ok}</span>;
}

function StudentCard({ row: r, selected, onClick }: { row: CoachRow; selected: boolean; onClick: (e: MouseEvent) => void }) {
  const flagged = r.flags.length > 0;
  return (
    <Link
      href={`/koc/ogrenciler/${r.s.id}`}
      onClick={onClick}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "relative block h-full overflow-hidden rounded-card border bg-surface p-3.5 shadow-card transition-colors hover:border-line-strong",
        selected ? "lg:border-primary lg:outline-1 lg:outline-primary" : "border-line-subtle",
      )}
    >
      {flagged ? <span className="absolute inset-y-0 left-0 w-[3px] bg-warning-solid" aria-hidden /> : null}
      <div className="flex items-start gap-3">
        <Avatar name={r.s.name} size="md" tone="student" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 truncate font-semibold text-fg">{r.s.name}</p>
            <span className="shrink-0">
              <MsgPill row={r} />
            </span>
          </div>
          {r.profile ? (
            <p className="truncate text-meta text-fg-muted">
              {subLine(r.profile)} · {r.profile.targets[0]}
            </p>
          ) : null}
        </div>
      </div>

      {!r.active ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-subtle px-3 py-2 text-meta text-fg-secondary">
          <ShieldQuestion className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          Veli onayı bekleniyor. Onaylanana kadar öğrencinin verisini göremezsin.
        </div>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-meta">
            <div>
              <dt className="text-fg-muted">Bu hafta</dt>
              <dd className="num mt-0.5 font-semibold text-fg">{r.canProgress ? (r.completion !== null ? formatPercent(r.completion) : "—") : <Closed />}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">Son TYT</dt>
              <dd className="num mt-0.5 font-semibold text-fg">{r.canExams ? (r.lastNet !== null ? formatNet(r.lastNet) : "—") : <Closed />}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">Değişim</dt>
              <dd className="mt-0.5">{r.canExams ? <DeltaText delta={r.delta} /> : <span className="text-fg-muted">—</span>}</dd>
            </div>
          </dl>
          {r.completion !== null ? <ProgressBar value={r.completion * 100} label={`${r.s.name} haftalık tamamlama`} size="sm" className="mt-2.5" tone={r.completion < FLAG_RULES.lowCompletion ? "warning" : "primary"} /> : null}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {r.flags.map((f) => (
              <span key={f.kind} onClick={(e) => e.preventDefault()}>
                <FlagChip flag={f} />
              </span>
            ))}
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-fg-muted">
              <Clock className="size-3" aria-hidden />
              <span className="sr-only">Son etkinlik: </span>
              {r.activityAt ? (
                relativeTime(r.activityAt)
              ) : (
                <>
                  Kapalı<span className="sr-only"> (paylaşım açık değil)</span>
                </>
              )}
            </span>
          </div>
        </>
      )}
    </Link>
  );
}

function Closed() {
  return (
    <span className="inline-flex items-center gap-1 font-normal text-fg-muted">
      <Lock className="size-3" aria-hidden /> Kapalı<span className="sr-only"> (paylaşım açık değil)</span>
    </span>
  );
}

function PreviewPanel({ row: r }: { row: CoachRow }) {
  const { state } = useStore();
  const weekTasks = tasksInWeek({ tasks: coachTasks(state, DEMO_COACH, r.s.id, "progress.read") }, r.s.id, CURRENT_WEEK);
  return (
    <aside aria-label={`${r.s.name} önizlemesi`} className="sticky top-20 hidden rounded-card border border-line-subtle bg-surface shadow-card lg:block">
      <div className="flex items-start gap-3 border-b border-line-subtle p-4">
        <Avatar name={r.s.name} size="lg" tone="student" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-fg">{r.s.name}</h2>
          {r.profile ? (
            <>
              <p className="text-meta text-fg-muted">{subLine(r.profile)}</p>
              <p className="text-meta text-fg-muted">
                {r.profile.targets.join(", ")} · {r.profile.targetYear} YKS
              </p>
            </>
          ) : null}
          {r.profile?.minor ? (
            <Badge tone="neutral" size="sm" className="mt-1.5">
              18 yaş altı
            </Badge>
          ) : null}
        </div>
      </div>

      {!r.active ? (
        <p className="p-4 text-sm text-fg-secondary">Bu öğrencinin velisi henüz ilişkiyi onaylamadı. Onaylanınca profili, planı, ilerlemesi ve denemeleri burada görünür.</p>
      ) : (
        <div className="space-y-5 p-4">
          {r.flags.length ? (
            <section aria-label="Dikkat işaretleri" className="space-y-2">
              {r.flags.map((f) => {
                const Icon = FLAG_ICON[f.kind];
                return (
                  <div key={f.kind} className="flex gap-2 rounded-lg border border-warning-line bg-warning-bg px-3 py-2 text-meta">
                    <Icon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                    <div>
                      <p className="font-medium text-fg">{f.label}</p>
                      <p className="text-fg-secondary">{f.detail}</p>
                    </div>
                  </div>
                );
              })}
            </section>
          ) : null}

          {r.canProgress ? (
            <section aria-labelledby="pv-hafta">
              <div className="mb-2 flex items-baseline justify-between">
                <h3 id="pv-hafta" className="text-meta font-medium text-fg-secondary">
                  Bu hafta
                </h3>
                <span className="num text-meta font-semibold text-fg">{r.completion !== null ? formatPercent(r.completion) : "—"}</span>
              </div>
              <WeekBars days={buildDayBars(weekTasks, CURRENT_WEEK, DEMO_TODAY)} height={56} caption={`${r.s.name} bu hafta günlük tamamlama`} />
            </section>
          ) : (
            <p className="text-meta text-fg-muted">İlerleme paylaşımı kapalı.</p>
          )}

          <section aria-labelledby="pv-deneme">
            <h3 id="pv-deneme" className="mb-2 text-meta font-medium text-fg-secondary">
              TYT denemeleri
            </h3>
            {r.canExams && r.tytNets.length ? (
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="num text-xl font-semibold text-fg">{r.lastNet !== null ? formatNet(r.lastNet) : "—"}</p>
                  <p className="text-meta">
                    <DeltaText delta={r.delta} /> <span className="text-fg-muted">önceki denemeye göre</span>
                  </p>
                </div>
                <Sparkline values={r.tytNets} label={`Son ${r.tytNets.length} TYT neti: ${r.tytNets.map((n) => formatNet(n)).join(", ")}`} width={120} height={40} />
              </div>
            ) : (
              <p className="text-meta text-fg-muted">{r.canExams ? "Henüz tam deneme yok." : "Deneme sonuçları paylaşıma açık değil."}</p>
            )}
          </section>

          <div className="flex items-center justify-between gap-3 text-meta">
            <span className="text-fg-muted">Mesaj</span>
            <MsgPill row={r} />
          </div>
          <p className="text-meta text-fg-muted">Son etkinlik: {r.activityAt ? relativeTime(r.activityAt) : <Closed />}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line-subtle p-3">
        <Button asChild size="sm">
          <Link href={`/koc/ogrenciler/${r.s.id}`}>
            Ayrıntı <ArrowRight aria-hidden />
          </Link>
        </Button>
        {r.canPlan ? (
          <Button asChild size="sm" variant="secondary">
            <Link href={`/koc/ogrenciler/${r.s.id}?sekme=plan`}>
              <CalendarDays aria-hidden /> Plan
            </Link>
          </Button>
        ) : null}
        {r.thread && r.canMessage ? (
          <Button asChild size="sm" variant="ghost">
            <Link href={`/koc/mesajlar/${r.thread.id}`}>
              <MessageCircle aria-hidden /> Mesaj
            </Link>
          </Button>
        ) : null}
      </div>
    </aside>
  );
}

/** Tablo seçim kutusu: görünür etiketi yok, adı aria-label ile verilir; "kısmi" durumu destekler. */
function PickBox({ checked, onChange, label }: { checked: boolean | "indeterminate"; onChange: (v: boolean) => void; label: string }) {
  return (
    <C.Root
      checked={checked}
      onCheckedChange={(v) => onChange(v === true)}
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
      className="relative inline-flex size-[18px] shrink-0 items-center justify-center rounded-checkbox border border-line-strong bg-surface text-on-primary after:absolute after:-inset-[13px] after:content-[''] hover:border-fg-muted data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary"
    >
      <C.Indicator>{checked === "indeterminate" ? <Minus className="size-3.5" strokeWidth={3} aria-hidden /> : <Check className="size-3.5" strokeWidth={3} aria-hidden />}</C.Indicator>
    </C.Root>
  );
}

function StudentTable({
  rows,
  onOpen,
  sort,
  onSort,
  picked,
  onPick,
  onPickPage,
}: {
  rows: CoachRow[];
  onOpen: (id: string) => void;
  sort: { key: SortKey; dir: Dir };
  onSort: (k: SortKey) => void;
  picked: Set<string>;
  onPick: (id: string, v: boolean) => void;
  onPickPage: (v: boolean) => void;
}) {
  const s = (k: SortKey) => (sort.key === k ? sort.dir : "none") as Dir | "none";
  const nPicked = rows.filter((r) => picked.has(r.s.id)).length;
  const head = nPicked === 0 ? false : nPicked === rows.length ? true : "indeterminate";
  return (
    <div className="overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
      <Table label="Öğrenci tablosu" caption="Koçun öğrencileri: sınıf, alan, son TYT neti, net değişimi, haftalık tamamlama, son etkinlik, mesaj durumu ve dikkat işaretleri. Sütun başlıklarıyla sıralanır.">
        <thead>
          <tr>
            <Th className="w-10">
              <PickBox checked={head} onChange={onPickPage} label="Bu sayfadaki tüm öğrencileri seç" />
            </Th>
            <Th sort={s("name")} onSort={() => onSort("name")}>
              Öğrenci
            </Th>
            <Th sort={s("grade")} onSort={() => onSort("grade")}>
              Sınıf
            </Th>
            <Th sort={s("field")} onSort={() => onSort("field")}>
              Alan
            </Th>
            <Th align="right" sort={s("net")} onSort={() => onSort("net")}>
              Son TYT
            </Th>
            <Th align="right" sort={s("delta")} onSort={() => onSort("delta")}>
              Değişim
            </Th>
            <Th sort={s("completion")} onSort={() => onSort("completion")}>
              Bu hafta
            </Th>
            <Th sort={s("activity")} onSort={() => onSort("activity")}>
              Son etkinlik
            </Th>
            <Th sort={s("message")} onSort={() => onSort("message")}>
              Mesaj
            </Th>
            <Th sort={s("attention")} onSort={() => onSort("attention")}>
              Dikkat
            </Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const on = picked.has(r.s.id);
            return (
              <Tr key={r.s.id} interactive onClick={() => onOpen(r.s.id)} className={cn(on && "bg-primary-subtle")} aria-selected={on || undefined}>
                <Td className="w-10">
                  <PickBox checked={on} onChange={(v) => onPick(r.s.id, v)} label={`Seç: ${r.s.name}`} />
                </Td>
                <Td>
                  <Link href={`/koc/ogrenciler/${r.s.id}`} className="flex items-center gap-2.5 font-medium text-fg hover:underline" onClick={(e) => e.stopPropagation()}>
                    <Avatar name={r.s.name} size="xs" tone="student" />
                    <span className="whitespace-nowrap">{r.s.name}</span>
                  </Link>
                </Td>
                {!r.profile ? (
                  <Td colSpan={5} className="text-meta text-fg-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldQuestion className="size-4 text-warning" aria-hidden /> Veli onayı bekleniyor; veriler görünmez
                    </span>
                  </Td>
                ) : (
                  <>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">{r.profile.grade === "Mezun" ? "Mezun" : `${r.profile.grade}.`}</Td>
                    <Td className="whitespace-nowrap text-meta text-fg-secondary">{FIELD_LABEL[r.profile.field]}</Td>
                    <Td align="right" className="num">
                      {r.canExams ? r.lastNet !== null ? formatNet(r.lastNet) : <span className="text-fg-muted">—</span> : <Closed />}
                    </Td>
                    <Td align="right" className="text-meta">
                      {r.canExams ? <DeltaText delta={r.delta} /> : <span className="text-fg-muted">—</span>}
                    </Td>
                    <Td>
                      {r.completion !== null ? (
                        <div className="flex min-w-32 items-center gap-2">
                          <ProgressBar value={r.completion * 100} label={`${r.s.name} haftalık tamamlama`} size="sm" className="flex-1" tone={r.completion < FLAG_RULES.lowCompletion ? "warning" : "primary"} />
                          <span className="num w-9 text-right text-meta">{formatPercent(r.completion)}</span>
                        </div>
                      ) : r.canProgress ? (
                        <span className="text-fg-muted">—</span>
                      ) : (
                        <span className="text-meta">
                          <Closed />
                        </span>
                      )}
                    </Td>
                  </>
                )}
                <Td className="whitespace-nowrap text-meta text-fg-secondary">{r.activityAt ? relativeTime(r.activityAt) : r.active ? <Closed /> : <span className="text-fg-muted">—</span>}</Td>
                <Td className="whitespace-nowrap">
                  <MsgPill row={r} />
                </Td>
                <Td onClick={(e) => e.stopPropagation()}>
                  <FlagCell row={r} />
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    </div>
  );
}

function BulkBar({ count, pageAllPicked, total, allPicked, onPickAll, onClear, onMessage }: { count: number; pageAllPicked: boolean; total: number; allPicked: boolean; onPickAll: () => void; onClear: () => void; onMessage: () => void }) {
  return (
    <div role="region" aria-label="Toplu işlemler" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card border border-primary-subtle-line bg-primary-subtle px-4 py-2.5 text-meta">
      <span className="font-medium text-fg" aria-live="polite">
        {count} öğrenci seçildi
      </span>
      {pageAllPicked && !allPicked ? (
        <button type="button" onClick={onPickAll} className="font-medium text-link underline-offset-2 hover:underline">
          Filtreye uyan {total} öğrencinin tümünü seç
        </button>
      ) : null}
      <div className="ml-auto flex flex-wrap gap-2">
        <Button size="sm" onClick={onMessage}>
          <Send aria-hidden /> Toplu mesaj
        </Button>
        <Button size="sm" variant="ghost" onClick={onClear}>
          Seçimi temizle
        </Button>
      </div>
    </div>
  );
}

/** Toplu mesaj: her öğrencinin kendi sohbetine ayrı mesaj olarak gider; mesaj paylaşımı kapalı veya ilişkisi etkin olmayanlar atlanır. */
function BulkMessageDialog({ open, onOpenChange, rows, onSent }: { open: boolean; onOpenChange: (v: boolean) => void; rows: CoachRow[]; onSent: () => void }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ok = rows.filter((r) => r.canMessage);
  const skipped = rows.length - ok.length;

  const send = () => {
    if (!text.trim()) {
      setError("Mesaj boş olamaz.");
      return;
    }
    ok.forEach((r) => dispatch({ type: "message/send", threadId: r.thread!.id, from: "coach", text: text.trim() }));
    onOpenChange(false);
    setText("");
    onSent();
    toast({
      title: `${ok.length} öğrenciye mesaj gönderildi`,
      description: skipped ? `${skipped} öğrenci atlandı (mesaj paylaşımı kapalı ya da ilişki etkin değil).` : "Her öğrenci mesajı kendi sohbetinde görür; diğer alıcıları görmez.",
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) setError(null);
      }}
    >
      <DialogContent
        title="Toplu mesaj"
        description="Mesaj, her öğrencinin seninle olan sohbetine ayrı ayrı gönderilir. Öğrenciler birbirini görmez."
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Vazgeç
            </Button>
            <Button onClick={send} disabled={!ok.length}>
              <Send aria-hidden /> {ok.length} öğrenciye gönder
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-meta text-fg-secondary">
            Alıcı: <span className="font-medium text-fg">{ok.length}</span> öğrenci
            {skipped ? (
              <>
                {" "}
                · <span className="font-medium text-fg">{skipped}</span> öğrenci atlanacak (mesaj paylaşımı kapalı ya da veli onayı bekleniyor)
              </>
            ) : null}
          </p>
          <Field label="Mesaj" required error={error ?? undefined} hint={`${text.length}/500 karakter. Kişisel veri veya not paylaşma; herkese aynı metin gider.`}>
            {(a) => (
              <Textarea
                {...a}
                value={text}
                maxLength={500}
                onChange={(e) => {
                  setText(e.target.value);
                  setError(null);
                }}
                placeholder="Örn. Cumartesi deneme sonrası analiz için sonuçlarını girmeyi unutma."
              />
            )}
          </Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Pagination({ page, pageCount, pageSize, total, onPage, onPageSize }: { page: number; pageCount: number; pageSize: number; total: number; onPage: (n: number) => void; onPageSize: (n: number) => void }) {
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);
  return (
    <nav aria-label="Sayfalama" className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-meta text-fg-secondary">
        <span className="num">
          {from}–{to} / {total}
        </span>
        <span aria-hidden>·</span>
        <label htmlFor="sayfa-boyutu" className="text-fg-muted">
          Sayfa başına
        </label>
        <div className="w-20">
          <Select id="sayfa-boyutu" size="sm" value={String(pageSize)} onValueChange={(v) => onPageSize(Number(v))} options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))} />
        </div>
      </div>
      {pageCount > 1 ? (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => onPage(page - 1)}>
            <ChevronLeft aria-hidden /> Önceki
          </Button>
          {pages.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onPage(n)}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Sayfa ${n}`}
              className={cn("num inline-flex size-9 items-center justify-center rounded-md text-meta font-medium", n === page ? "bg-inverse text-fg-inverse" : "text-fg-secondary hover:bg-subtle hover:text-fg")}
            >
              {n}
            </button>
          ))}
          <Button size="sm" variant="ghost" disabled={page === pageCount} onClick={() => onPage(page + 1)}>
            Sonraki <ChevronRight aria-hidden />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
