"use client";

/**
 * Koçun haftalık planı için dosya işlemleri: dosyadan yükleme (Excel, CSV, PDF), Excel'e aktarma, boş şablon
 * ve "Tablo" görünümü (satır satır düzenleme). Dosya okuma kodu yalnızca kullanıldığında yüklenir
 * (`import("@/lib/tablo")`); dosya cihazdan çıkmaz.
 */
import { memo, startTransition, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, Download, FileUp, Pencil, Plus, Trash2, TriangleAlert, X } from "lucide-react";
import { useStore } from "@/state/store";
import { DEMO_COACH } from "@/state/access";
import { CURRENT_WEEK, coachTasks } from "@/state/selectors";
import { hasStudentRecord } from "@/state/task-guard";
import { awaiting, dotted, weekExportTasks } from "@/state/week-export";
import { SUBJECTS, SUBJECT_ORDER, TASK_TYPES } from "@/data/subjects";
import type { SubjectId, Task, TaskType } from "@/data/types";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { RadioCards } from "@/components/ui/radio-cards";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { SubjectChip } from "@/components/domain/subject";
import { STATUS_LABEL, taskName, taskRecord } from "@/components/domain/task-row";
import { cn } from "@/lib/cn";
import { DEMO_TODAY, addDays, weekDays, weekStart } from "@/lib/dates";
import { formatDayMonthShort, formatDuration, formatWeekday, formatWeekdayShort } from "@/lib/format";
import type { Field, IssueField, ProgramRow, ReadErrorCode, ReadResult } from "@/lib/tablo";

/* ---------------- Ortak ---------------- */

const DAY_NAMES = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const SUBJECT_LIST: SubjectId[] = [...SUBJECT_ORDER, "genel"];
const TYPE_LIST: TaskType[] = ["konu", "soru", "tekrar", "deneme"];

function labels() {
  return { subjects: SUBJECT_LIST.map((s) => SUBJECTS[s].name), types: TYPE_LIST.map((t) => TASK_TYPES[t].label), days: DAY_NAMES };
}

function slug(s: string): string {
  return s
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function saveFile(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.slice()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Haftanın koç görevlerini (taslaklar dahil) Excel dosyası olarak indirir. Öğrencinin kendi görevleri katılmaz;
 * öğrenci ilerlemesini paylaşmıyorsa Durum sütunu boş kalır.
 */
export async function downloadWeekXlsx(tasks: Task[], studentName: string, start: string, share: { progress: boolean }): Promise<number> {
  const list = weekExportTasks(tasks, share);
  if (!list.length) return 0;
  const { buildWeekXlsx } = await import("@/lib/tablo");
  const bytes = buildWeekXlsx(list, labels(), `Program ${dotted(start).slice(0, 5)}`);
  saveFile(bytes, `haftalik-program-${slug(studentName)}-${start}.xlsx`);
  return list.length;
}

export async function downloadTemplateXlsx() {
  const { buildTemplateXlsx } = await import("@/lib/tablo");
  saveFile(buildTemplateXlsx(labels()), "haftalik-program-sablonu.xlsx");
}

/* ---------------- Dosyadan yükleme ---------------- */

const ERRORS: Record<ReadErrorCode, { title: string; text: string }> = {
  xls: { title: "Eski Excel dosyası (.xls) okunamıyor", text: "Excel'de Dosya → Farklı Kaydet'i seç, türü “Excel Çalışma Kitabı (.xlsx)” yapıp yeniden yükle." },
  xlsb: { title: "Excel ikili çalışma kitabı (.xlsb) okunamıyor", text: "Excel'de Dosya → Farklı Kaydet'i seç, türü “Excel Çalışma Kitabı (.xlsx)” yapıp yeniden yükle." },
  ods: { title: "OpenDocument (.ods) dosyası okunamıyor", text: "Dosyayı .xlsx ya da .csv olarak kaydedip yeniden yükle." },
  sifreli: { title: "Excel dosyası parolalı", text: "Parolalı dosya okunamaz. Excel'de parolayı kaldırıp kaydet, sonra yeniden yükle." },
  resim: { title: "Bu bir resim dosyası", text: "Fotoğraftaki yazı okunmaz. Programı Excel'e yazıp yükle ya da Tablo görünümünde gir." },
  buyuk: { title: "Dosya 5 MB'tan büyük", text: "Yalnızca program sayfasını ayrı bir dosyaya kaydedip yükle." },
  bos: { title: "Dosyada görev satırı yok", text: "Başlık satırının altına görevleri yazıp yeniden yükle. Boş şablon işini kolaylaştırır." },
  "baslik-yok": { title: "Dosyada program bulunamadı", text: "Başlık satırında en az Ders ve Konu sütunu olmalı (Gün ya da Tarih de önerilir). Boş şablonu indirip kullanabilirsin." },
  "csv-bozuk": { title: "CSV dosyası düzgün okunamadı", text: "Açılan bir tırnak işareti kapanmıyor; dosyanın geri kalanı yanlış okunurdu. Dosyayı Excel'de açıp yeniden CSV olarak kaydet ya da .xlsx yükle." },
  "cok-gorev": { title: "Dosyada çok fazla görev var", text: "Bir yüklemede en çok 300 görev alınır. Yalnızca bu haftanın ve gelecek haftanın programını yükle." },
  "pdf-metin-yok": { title: "Bu PDF'te okunabilir metin yok", text: "Taranmış ya da fotoğraftan oluşmuş olabilir; bu tür PDF okunmaz. Programı Excel'e yazıp yükle ya da Tablo görünümünde gir." },
  "pdf-sifreli": { title: "PDF parolalı", text: "Parolasını kaldırıp kaydet, sonra yeniden yükle." },
  bozuk: { title: "Dosya açılamadı", text: "Dosya bozuk olabilir. Programı yeniden kaydedip dene." },
  desteklenmiyor: { title: "Bu dosya türü okunamıyor", text: "Excel (.xlsx), CSV ya da PDF yükleyebilirsin." },
  tarayici: { title: "Tarayıcın bu dosyayı açamıyor", text: "Tarayıcını güncelle ya da dosyayı CSV olarak kaydedip yükle." },
};

/** Hata metni; satır numarası ya da görev sayısı varsa eklenir (dosya içeriği gösterilmez). */
function errorText(code: ReadErrorCode, detail?: number): string {
  if (code === "csv-bozuk" && detail) return `${detail}. satırda açılan tırnak işareti kapanmıyor; dosyanın geri kalanı yanlış okunurdu. Dosyayı Excel'de açıp yeniden CSV olarak kaydet ya da .xlsx yükle.`;
  if (code === "cok-gorev" && detail) return `Dosyadan ${detail} görev okundu; bir yüklemede en çok 300 görev alınır. Yalnızca bu haftanın ve gelecek haftanın programını yükle.`;
  return ERRORS[code].text;
}

type Phase =
  | { k: "secim" }
  | { k: "okunuyor"; file: string }
  | { k: "hata"; file: string; code: ReadErrorCode; detail?: number }
  /** importId: bu önizlemeden oluşacak görevlerin kimlik öneki; aynı önizleme iki kez atanamaz. */
  | {
      k: "sonuc";
      file: string;
      res: ReadResult;
      importId: string;
      /**
       * Önizleme ekranının kimliği: aynı sayfada sütun ya da birim seçimi değişince korunur. Böylece koçun az önce
       * değiştirdiği seçim kutusu yerinde kalır (odak kaybolmaz); yalnızca satır listesi yeniden kurulur.
       */
      view: string;
    };

type Lib = typeof import("@/lib/tablo");
type Unit = "dk" | "saat";
/** Koçun istediği yorum: okunan sayfa, sütun eşleşmesi (yoksa kendiliğinden), birimi yazılmamış sürelerin birimi. */
type Want = { sheet: number; mapping: (Field | null)[] | undefined; unit: Unit | undefined };

/** Bu ekranda planlanabilen son gün: gelecek haftanın pazarı. */
const LAST_DAY = addDays(CURRENT_WEEK, 13);
/** Önizlemede satır düzeltilirken seçilebilen günler: bugünden gelecek haftanın sonuna. */
const PLAN_DAYS: string[] = (() => {
  const out: string[] = [];
  for (let d = DEMO_TODAY; d <= LAST_DAY; d = addDays(d, 1)) out.push(d);
  return out;
})();

/** Önizlemede koçun düzelttiği alanlar; düzeltilen satırın seçim bekleyen alanı kalmaz. */
type RowFix = Pick<ProgramRow, "date" | "subject" | "type" | "topic" | "targetQuestions" | "targetMinutes">;

interface PreviewRow {
  /** `res.rows` içindeki sıra; düzeltme ve seçim bu anahtarla tutulur. */
  i: number;
  row: ProgramRow;
  fixed: boolean;
  /** Dosyada aynı görev daha önce geçti: o satırın numarası. */
  dupFile?: number;
  /** Planda (kalan görevlerde) aynı görev var: görevin durumu ya da, öğrenci ilerlemesini paylaşmıyorsa, boş metin. */
  dupPlan?: string;
  include: boolean;
}

export function ProgramUploadDialog({ progress, open, onOpenChange, studentId, name, start, onImported }: { progress: boolean; open: boolean; onOpenChange: (v: boolean) => void; studentId: string; name: string; start: string; onImported: (dates: string[]) => void }) {
  const { state, dispatch, nextId } = useStore();
  const toast = useToast();
  const [phase, setPhase] = useState<Phase>({ k: "secim" });
  const [mode, setMode] = useState<"replace" | "append">("replace");
  const [dragging, setDragging] = useState(false);
  const [fixes, setFixes] = useState<Record<number, RowFix>>({});
  const [include, setInclude] = useState<Record<number, boolean>>({});
  const [editing, setEditing] = useState<number | null>(null);
  const [mapping, setMapping] = useState<(Field | null)[] | undefined>(undefined);
  const [unit, setUnit] = useState<Unit | undefined>(undefined);
  const [reErr, setReErr] = useState<string | null>(null);
  // Uygulanmakta olan seçim (büyük tablo arka planda yeniden yorumlanırken). Bu sürede atama düğmeleri kapalıdır.
  const [pending, setPending] = useState<Want | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const firstPhase = useRef(true);
  const libRef = useRef<Lib | null>(null);
  /** Süren okuma: pencere kapanınca ya da başka dosya seçilince durdurulur, sonucu yazılmaz. */
  const job = useRef<{ cancel: () => void } | null>(null);
  const token = useRef(0);
  /** Bu önizleme atandı ya da taslağa eklendi: ikinci tıklama (çift tık, yeniden gönderme) bir şey yapmaz. */
  const applied = useRef(false);
  const days = weekDays(start);
  const firstDay = days.find((d) => d >= DEMO_TODAY) ?? days[0]!;
  const ctx = { weekStart: start, today: DEMO_TODAY, lastDay: LAST_DAY };
  const outcomeId = useId();

  const resetPreview = () => {
    setFixes({});
    setInclude({});
    setEditing(null);
    setReErr(null);
  };

  const stopReading = () => {
    token.current++;
    job.current?.cancel();
    job.current = null;
  };

  const close = (v: boolean) => {
    onOpenChange(v);
    if (!v) {
      stopReading();
      setPhase({ k: "secim" });
      setMode("replace");
      setMapping(undefined);
      setUnit(undefined);
      setPending(null);
      resetPreview();
    }
  };

  // Öğrenci sayfasından çıkılırsa süren okuma durur.
  useEffect(() => () => stopReading(), []);

  const read = async (file: File) => {
    stopReading();
    const my = token.current;
    setPhase({ k: "okunuyor", file: file.name });
    setMapping(undefined);
    setUnit(undefined);
    setPending(null);
    resetPreview();
    try {
      const lib = await import("@/lib/tablo");
      libRef.current = lib;
      if (file.size > lib.MAX_BYTES) throw new lib.ReadError("buyuk");
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (my !== token.current) return;
      const { startRead } = await import("@/lib/tablo/arka-plan");
      if (my !== token.current) return;
      const j = startRead(file.name, bytes, ctx);
      job.current = j;
      const res = await j.promise;
      if (my !== token.current) return;
      job.current = null;
      applied.current = false;
      // Büyük önizlemenin çizimi bölünebilir olsun (yavaş cihazda tek uzun görev olmasın); bu sırada "okunuyor" görünür.
      const importId = nextId("t");
      startTransition(() => setPhase({ k: "sonuc", file: file.name, res, importId, view: importId }));
    } catch (e) {
      if (my !== token.current) return;
      job.current = null;
      const err = e as { code?: ReadErrorCode; detail?: number };
      setPhase({ k: "hata", file: file.name, code: err.code && err.code in ERRORS ? err.code : "bozuk", detail: err.detail });
    }
  };

  const pick = () => inputRef.current?.click();

  // Okuma başlayınca ya da bitince odaklı düğme kaybolur; odak pencerenin içinde kalsın.
  useEffect(() => {
    if (firstPhase.current) {
      firstPhase.current = false;
      return;
    }
    bodyRef.current?.focus({ preventScroll: true });
  }, [phase.k]);

  const result = phase.k === "sonuc" ? phase.res : null;
  const lib = libRef.current;

  /**
   * Koç sayfayı, sütun eşleşmesini ya da süre birimini değiştirdi: aynı tablo yeniden yorumlanır (dosya yeniden
   * okunmaz). Büyük tablo arka planda yorumlanır; sonuç gelene dek seçim ekranda görünür, atama düğmeleri kapalıdır.
   * Bu sırada yapılan yeni seçim öncekinin üstüne eklenir, eski iş durdurulur.
   */
  const reinterpret = async (next: Partial<Want>) => {
    if (phase.k !== "sonuc" || !lib) return;
    const cur = phase;
    const want: Want = { ...(pending ?? { sheet: cur.res.sheet, mapping, unit }), ...next };
    stopReading();
    const my = token.current;
    setPending(want);
    setReErr(null);
    try {
      // Önce "Seçim uygulanıyor" ekrana gelsin; büyük tablonun arka plana gönderilmesi ayrı bir adımda başlar.
      await new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      if (my !== token.current) return;
      const { startInterpret } = await import("@/lib/tablo/arka-plan");
      if (my !== token.current) return;
      const j = startInterpret(cur.res.source, { sheet: want.sheet, mapping: want.mapping, minutesUnit: want.unit }, ctx);
      job.current = j;
      const res = await j.promise;
      if (my !== token.current) return;
      job.current = null;
      const sameSheet = want.sheet === cur.res.sheet;
      // Yalnızca süre birimi değiştiyse satırlar aynıdır: koçun düzeltmeleri ve seçimleri korunur.
      const sameRows = sameSheet && want.mapping === mapping && res.rows.length === cur.res.rows.length && res.rows.every((r, i) => r.source === cur.res.rows[i]!.source);
      const importId = nextId("t");
      applied.current = false;
      startTransition(() => {
        if (sameRows) setEditing(null);
        else resetPreview();
        setMapping(want.mapping);
        setUnit(want.unit);
        setPending(null);
        setPhase({ k: "sonuc", file: cur.file, res, importId, view: sameSheet ? cur.view : importId });
      });
    } catch (e) {
      if (my !== token.current) return;
      job.current = null;
      setPending(null);
      const err = e as { code?: ReadErrorCode; detail?: number };
      const code = err.code && err.code in ERRORS ? err.code : "bozuk";
      setReErr(`${ERRORS[code].title}. ${errorText(code, err.detail)}`);
    }
  };

  // Önizleme satırları yalnızca girdileri değişince yeniden hesaplanır: "Seçim uygulanıyor" gibi durum değişiklikleri satırları yeniden çizdirmez.
  // Karşılaştırma yalnızca koçun görebildiği görevlerle yapılır: önceki koçluğun görevi "zaten planda" diye ele verilmez.
  const tasks = useMemo(() => coachTasks(state, DEMO_COACH, studentId), [state, studentId]);
  const { replaceable, removeIds, preview } = useMemo(() => {
    // Düzeltmeler uygulanmış satırlar
    const effective = (result?.rows ?? []).map((row, i) => {
      const fix = fixes[i];
      return { i, row: fix ? { ...row, ...fix, issues: [] } : row, fixed: !!fix };
    });
    const weeks = new Set(effective.map((p) => weekStart(p.row.date ?? firstDay)));
    const replaceable = result
      ? // Yalnızca öğrencinin hiçbir şey girmediği görevler değiştirilebilir: işaret, sonuç, süre ya da not olan görev kalır.
        tasks.filter((t) => t.source === "coach" && !t.removedAt && !hasStudentRecord(t) && t.date >= DEMO_TODAY && weeks.has(weekStart(t.date)))
      : [];
    const removeIds = replaceable.length && mode === "replace" ? replaceable.map((t) => t.id) : [];

    // Yinelenenler: dosyada daha önce geçen ve planda kalacak görevlerle aynı olanlar kendiliğinden eklenmez.
    const preview: PreviewRow[] = [];
    if (result && lib) {
      const removed = new Set(removeIds);
      const plan = new Map<string, Task>();
      for (const t of tasks) if (!t.removedAt && !removed.has(t.id)) plan.set(lib.taskKey(t), t);
      const seen = new Map<string, number>();
      for (const p of effective) {
        // Karşılaştırma, görevin plana yazılacağı biçimle yapılır (günü belli olmayan ilk güne, dersi belli olmayan "genel" olarak konur);
        // böylece aynı dosya "Yanına ekle" ile yeniden yüklenince seçim bekleyen taslaklar da yinelenmez.
        const key = lib.taskKey({ ...p.row, date: p.row.date ?? firstDay, subject: p.row.subject ?? "genel" });
        const first = seen.get(key);
        if (first === undefined) seen.set(key, p.row.source);
        const same = plan.get(key);
        const dupPlan = !same ? undefined : same.draft ? "taslak" : progress ? STATUS_LABEL[same.status].toLocaleLowerCase("tr-TR") : "";
        const def = first === undefined && !same;
        preview.push({ ...p, dupFile: first, dupPlan, include: include[p.i] ?? def });
      }
    }
    return { replaceable, removeIds, preview };
  }, [result, lib, fixes, include, tasks, mode, firstDay, progress]);
  const onInclude = useCallback((i: number, v: boolean) => setInclude((s) => ({ ...s, [i]: v })), []);
  const onEdit = useCallback((i: number) => setEditing(i), []);
  const included = preview.filter((p) => p.include);
  const ready = included.filter((p) => !p.row.issues.length);
  const waiting = included.length - ready.length;

  const apply = (assign: boolean) => {
    if (phase.k !== "sonuc" || applied.current || editing !== null) return;
    if (!included.length || (assign && !ready.length)) return;
    applied.current = true;
    const res = phase.res;
    const tasks: Task[] = included.map((p, n) => ({
      id: `${phase.importId}-${n}`,
      studentId,
      date: p.row.date ?? firstDay,
      subject: p.row.subject ?? "genel",
      type: p.row.type,
      title: p.row.title,
      topic: p.row.topic,
      description: p.row.description,
      targetQuestions: p.row.targetQuestions,
      targetMinutes: p.row.targetMinutes,
      status: "bekliyor",
      source: "coach",
      draft: !assign || p.row.issues.length > 0,
      review: p.row.issues.length ? p.row.issues.map((i) => i.text) : undefined,
    }));
    // Tek adım: eski görevlerin kalkması ve yenilerin eklenmesi birlikte olur ya da hiç olmaz.
    dispatch({ type: "task/import", studentId, removeIds, tasks, kind: res.kind, assigned: assign ? ready.length : 0 });
    const extra = [waiting ? `${waiting}\u00a0taslak seçim bekliyor.` : "", removeIds.length ? `${removeIds.length}\u00a0eski görev kaldırıldı.` : ""].filter(Boolean).join(" ");
    if (assign) toast({ title: "Plan atandı", description: `${ready.length}\u00a0görev ${name} planına eklendi. ${extra}`.trim(), tone: "success" });
    else toast({ title: `${tasks.length} görev taslak olarak eklendi`, description: `Atayana kadar öğrenci görmez. ${extra}`.trim(), tone: "success" });
    onImported(tasks.map((t) => t.date));
    close(false);
  };

  const focusRow = (i: number) => requestAnimationFrame(() => bodyRef.current?.querySelector<HTMLElement>(`[data-satir="${i}"] [data-duzelt]`)?.focus());

  // Sonuç ekranında alt bilgi, düğmenin ne yapacağını düğmenin hemen üstünde söyler: kaç görev gider, kaçı kalkar.
  const left = preview.filter((p) => !p.include).length;
  // Telefonda alt bölüm kısa kalır: aynı sayılar tek satırda. Uzun cümle ekran okuyucuya düğmenin açıklaması olarak kalır.
  const shortOutcome = `${[ready.length ? `${ready.length}\u00a0görev atanır` : "Atanmaya hazır görev yok", waiting ? `${waiting}\u00a0satır taslak kalır` : "", left ? `${left}\u00a0satır eklenmez` : ""].filter(Boolean).join(", ")}.`;
  const footer =
    phase.k === "sonuc" ? (
      <div className="w-full space-y-3 max-sm:space-y-2">
        <p aria-hidden className="text-sm text-fg-secondary sm:hidden">
          {shortOutcome}
        </p>
        <div id={outcomeId} className="space-y-0.5 text-sm">
          <p className="text-fg-secondary max-sm:sr-only">
            {ready.length ? `“${ready.length}\u00a0görevi ata” öğrenciye ${ready.length}\u00a0görev gönderir.` : "Atanmaya hazır görev yok."}
            {waiting ? ` ${waiting}\u00a0satır seçim beklediği için taslak olarak kalır.` : ""}
            {left ? ` ${left}\u00a0satır eklenmez.` : ""}
          </p>
          {removeIds.length ? (
            <p className="font-medium text-fg">Bu haftalardaki {removeIds.length}{"\u00a0"}eski koç görevi kaldırılır.</p>
          ) : replaceable.length ? (
            <p className="text-fg-secondary">Hiçbir görev kaldırılmaz.</p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="secondary" onClick={() => apply(false)} disabled={!included.length || editing !== null || pending !== null} aria-describedby={outcomeId} className="max-sm:h-control-lg max-sm:min-h-control-lg">
            Taslak olarak ekle
          </Button>
          <Button onClick={() => apply(true)} disabled={!ready.length || editing !== null || pending !== null} aria-describedby={outcomeId} className="max-sm:h-control-lg max-sm:min-h-control-lg">
            {ready.length ? `${ready.length} görevi ata` : "Görev ata"}
          </Button>
        </div>
      </div>
    ) : (
      <DialogClose asChild>
        <Button variant="secondary" className="max-sm:h-control-lg max-sm:min-h-control-lg">
          Vazgeç
        </Button>
      </DialogClose>
    );

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        size="lg"
        phone="sheet"
        title="Dosyadan program yükle"
        // Önizlemede açıklama kısa kalır: satırlar ilk ekrana sığsın, dosya türleri zaten seçilmiş.
        description={
          phase.k === "sonuc"
            ? `${name} için. Gün adı yazılı görevler ${formatDayMonthShort(start).replace(" ", "\u00a0")} haftasına yerleşir.`
            : `${name} için. Yalnızca gün adı yazılı görevler ${formatDayMonthShort(start)} haftasına, tarihli görevler kendi gününe yerleşir. Excel (.xlsx), CSV ya da PDF yükleyebilirsin.`
        }
        footer={footer}
        // Satır düzenlenirken Escape yalnızca düzenlemeyi kapatır; önizleme kaybolmaz.
        onEscapeKeyDown={(e) => {
          if (editing !== null) e.preventDefault();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv,.pdf,.xls,.txt,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          data-testid="program-dosya"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void read(f);
          }}
        />
        <div ref={bodyRef} tabIndex={-1} className="outline-none">
        {phase.k === "secim" ? (
          <div className="space-y-4">
            <div
              className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-6 text-center", dragging ? "border-primary bg-primary-subtle" : "border-line-strong bg-subtle")}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void read(f);
              }}
            >
              <FileUp className="size-6 text-fg-muted" aria-hidden />
              <p className="text-sm text-fg-secondary">Dosyayı buraya bırak ya da seç.</p>
              <Button onClick={pick} className="max-sm:h-control-lg max-sm:min-h-control-lg max-sm:w-full">
                Dosya seç
              </Button>
            </div>
            <div className="space-y-1.5 text-sm text-fg-secondary">
              <p className="font-medium text-fg">Dosya nasıl olmalı</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Her satır bir görev: Gün ya da Tarih, Ders, Konu; istersen Tür, Soru sayısı, Süre, Açıklama.</li>
                <li>Günler sütun başlığı da olabilir (Pazartesi … Pazar); her hücre bir görev olur.</li>
                <li>PDF’in metin içermesi gerekir. Taranmış ya da fotoğraftan oluşan PDF okunmaz.</li>
                <li>Dosya seçmek görev atamaz. Önce önizlemeyi görürsün; anlaşılamayan hücre tahmin edilmez, düzeltmen istenir.</li>
              </ul>
            </div>
            <div className="flex flex-col gap-3 border-t border-line-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-meta text-fg-muted">Dosya bu cihazda okunur; hiçbir yere gönderilmez.</p>
              <Button variant="secondary" size="sm" onClick={() => void downloadTemplateXlsx()}>
                <Download aria-hidden /> Boş şablonu indir
              </Button>
            </div>
          </div>
        ) : null}

        {phase.k === "okunuyor" ? (
          <p role="status" className="py-6 text-center text-sm text-fg-secondary [overflow-wrap:anywhere]">
            “{phase.file}” okunuyor…
          </p>
        ) : null}

        {phase.k === "hata" ? (
          <div className="space-y-4">
            <Banner tone="danger" role="alert" title={ERRORS[phase.code].title}>
              {errorText(phase.code, phase.detail)}
            </Banner>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={pick}>Başka dosya seç</Button>
              <Button variant="secondary" onClick={() => void downloadTemplateXlsx()}>
                <Download aria-hidden /> Boş şablonu indir
              </Button>
            </div>
          </div>
        ) : null}

        {phase.k === "sonuc" && lib ? (
          <UploadSummary
            key={phase.view}
            rowsKey={phase.importId}
            file={phase.file}
            res={phase.res}
            lib={lib}
            preview={preview}
            replaceable={replaceable.length}
            mode={mode}
            onMode={setMode}
            firstDay={firstDay}
            unit={unit}
            pending={pending}
            reErr={reErr}
            editing={editing}
            onPick={pick}
            onSheet={(sheet) => void reinterpret({ sheet, mapping: undefined })}
            onUnit={(u) => void reinterpret({ unit: u })}
            onColumn={(index, f) => {
              // Henüz uygulanmakta olan bir eşleşme varsa yeni seçim onun üstüne yapılır.
              const base = pending?.mapping;
              const m: (Field | null)[] = [];
              for (const c of phase.res.columns ?? []) m[c.index] = c.index === index ? f : base ? (base[c.index] ?? null) : c.field;
              void reinterpret({ mapping: m });
            }}
            onInclude={onInclude}
            onEdit={onEdit}
            onCancelEdit={(i) => {
              setEditing(null);
              focusRow(i);
            }}
            onSaveEdit={(i, fix) => {
              setFixes((f) => ({ ...f, [i]: fix }));
              setInclude((s) => ({ ...s, [i]: true }));
              setEditing(null);
              focusRow(i);
            }}
          />
        ) : null}
        {phase.k === "sonuc" ? (
          <p role="status" className="sr-only">
            {pending ? "Seçim uygulanıyor." : ""}
          </p>
        ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Kontrol edilmesi gereken bilgi, ilgili alanın yanında: satır sorunlarıyla aynı simge. */
function WarnLine({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-1.5 text-sm text-fg-secondary", className)}>
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="sr-only">Uyarı: </span>
        {children}
      </span>
    </p>
  );
}

function ColumnMapping({ res, lib, open, warnings, pendingMapping, onColumn }: { res: ReadResult; lib: Lib; open: boolean; warnings: string[]; pendingMapping?: (Field | null)[]; onColumn: (index: number, f: Field | null) => void }) {
  const columns = res.columns ?? [];
  const amb = new Set(res.ambiguous);
  const options = [...(Object.keys(lib.FIELD_LABEL) as Field[]).map((f) => ({ value: f, label: lib.FIELD_LABEL[f] })), { value: "yok", label: "Kullanma" }];
  return (
    <details open={open || undefined} className="rounded-lg border border-line-subtle px-3 py-2">
      <summary className="cursor-pointer text-sm text-fg-secondary">
        Sütun eşleşmesi{amb.size ? `: ${[...amb].map((f) => lib.FIELD_LABEL[f]).join(", ")} için seçim gerekiyor` : ""}
      </summary>
      {warnings.map((w) => (
        <WarnLine key={w} className="mt-2">
          {w}
        </WarnLine>
      ))}
      <p className="mt-2 text-meta text-fg-muted">Her sütunun ne olduğunu seç. Bir bilgi için yalnızca bir sütun seçilebilir; Açıklama ve Kaynak birden çok sütundan birleşir.</p>
      <ul className="mt-2 space-y-2">
        {columns.map((c) => {
          const head = c.header || "Başlıksız";
          // Uygulanmakta olan seçim beklerken de görünür kalır.
          const field = pendingMapping ? (pendingMapping[c.index] ?? null) : c.field;
          return (
            <li key={c.index} className="grid grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_12rem] sm:gap-3">
              <span className="text-sm text-fg [overflow-wrap:anywhere]">
                {head} <span className="text-fg-muted">({c.index + 1}. sütun)</span>
              </span>
              <Select
                size="sm"
                aria-label={`${head} (${c.index + 1}. sütun)`}
                aria-invalid={!pendingMapping && c.field && amb.has(c.field) ? true : undefined}
                value={field ?? "yok"}
                onValueChange={(v) => onColumn(c.index, v === "yok" ? null : (v as Field))}
                options={options}
              />
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** Önizlemede bir karede çizilen satır sayısı. */
const PREVIEW_BATCH = 40;

function UploadSummary({
  rowsKey,
  file,
  res,
  lib,
  preview,
  replaceable,
  mode,
  onMode,
  firstDay,
  unit,
  pending,
  reErr,
  editing,
  onPick,
  onSheet,
  onUnit,
  onColumn,
  onInclude,
  onEdit,
  onCancelEdit,
  onSaveEdit,
}: {
  rowsKey: string;
  file: string;
  res: ReadResult;
  lib: Lib;
  preview: PreviewRow[];
  replaceable: number;
  mode: "replace" | "append";
  onMode: (m: "replace" | "append") => void;
  firstDay: string;
  unit?: Unit;
  pending: Want | null;
  reErr: string | null;
  editing: number | null;
  onPick: () => void;
  onSheet: (i: number) => void;
  onUnit: (u: Unit) => void;
  onColumn: (index: number, f: Field | null) => void;
  onInclude: (i: number, v: boolean) => void;
  onEdit: (i: number) => void;
  onCancelEdit: (i: number) => void;
  onSaveEdit: (i: number, fix: RowFix) => void;
}) {
  const review = preview.filter((p) => p.row.issues.length).length;
  const dups = preview.filter((p) => p.dupFile !== undefined || p.dupPlan !== undefined).length;
  // "Seçim gereken" süzgeci düzeltilen satırları da gösterir: koç düzelttiği satırı gözden kaybetmez.
  const [filter, setFilter] = useState<"tumu" | "secim">("tumu");
  const list = filter === "secim" ? preview.filter((p) => p.row.issues.length || p.fixed) : preview;
  // Sütun eşleşmesi seçim isterse satırların üstünde durur; koç seçimi yaptıktan sonra da yerinde kalır (odak kaybolmaz).
  const [mappingTop, setMappingTop] = useState(res.ambiguous.length > 0);
  if (!mappingTop && res.ambiguous.length > 0) setMappingTop(true);
  // Sayı ile birimi arasında bölünmez boşluk: telefonda sayı satır sonunda, birimi sonraki satırda kalmaz.
  const counts = [`${res.rows.length}\u00a0görev okundu`, review ? `${review}\u00a0satırda seçim gerekiyor` : "", dups ? `${dups}\u00a0satır yinelenen` : "", res.skipped.length ? `${res.skipped.length}\u00a0satır atlandı` : ""].filter(Boolean);
  const SKIP_SHOWN = 50;
  const sheetSelect = res.source.sheets.length > 1;
  const mappingShown = res.layout === "satir" && !!res.columns?.length && !(pending && pending.sheet !== res.sheet);
  const mappingFirst = mappingShown && mappingTop;
  const notes = [...(res.sourceNote && !sheetSelect ? [res.sourceNote] : []), ...res.notes];
  // "Kontrol etmen gerekenler" kutusu yok: her uyarı ilgili alanın yanında durur. Sütun uyarıları eşleşme bloğunda,
  // dosya ve sayfa uyarıları dosya adının altında, seçim yönergesi satır süzgecinin yanında.
  const mapWarnings = mappingShown ? res.warnings.filter((w) => res.ambiguous.some((f) => w.startsWith(`${lib.FIELD_LABEL[f]} için `))) : [];
  const fileWarnings = res.warnings.filter((w) => !mapWarnings.includes(w));
  const mappingEl = mappingShown ? <ColumnMapping res={res} lib={lib} open={mappingTop} warnings={mapWarnings} pendingMapping={pending?.mapping} onColumn={onColumn} /> : null;
  return (
    <div className="space-y-4">
      {/* Düğme dosya adı satırının yanında durur; sayım satırı tam genişlikte akar (telefonda bir satır kazanır). */}
      <div className="flow-root">
        <Button variant="ghost" size="sm" onClick={onPick} className="float-right -my-1.5 -mr-2.5 ml-3">
          Başka dosya seç
        </Button>
        <div role="status">
          <p className="text-sm font-medium text-fg [overflow-wrap:anywhere]">{file}</p>
          <p className="mt-1.5 text-sm text-fg-secondary">{counts.join(", ")}.</p>
        </div>
        {fileWarnings.length ? (
          <div className="mt-2 space-y-1">
            {fileWarnings.map((w) => (
              <WarnLine key={w}>{w}</WarnLine>
            ))}
          </div>
        ) : null}
      </div>
      {pending ? <p className="text-sm text-fg-secondary">Seçim uygulanıyor; önizleme birazdan yenilenir.</p> : null}
      {reErr ? (
        <Banner tone="danger" role="alert" title="Seçim uygulanamadı">
          {reErr}
        </Banner>
      ) : null}
      {sheetSelect ? (
        <div className="space-y-1.5">
          {res.sourceNote ? <p className="text-meta text-fg-muted">{res.sourceNote}</p> : null}
          <div className="flex items-center gap-3">
            <span className="shrink-0 text-sm text-fg-secondary">Okunan sayfa</span>
            <Select
              aria-label="Okunan sayfa"
              className="min-w-0 flex-1 sm:w-72 sm:flex-none"
              value={String(pending?.sheet ?? res.sheet)}
              onValueChange={(v) => onSheet(Number(v))}
              options={res.source.sheets.map((s, i) => ({ value: String(i), label: s.program ? s.name : `${s.name} (başlık bulunamadı)` }))}
            />
          </div>
        </div>
      ) : null}
      {res.unitless > 0 || unit ? (
        <div className="flex items-center gap-3">
          <span className="min-w-0 flex-1 text-sm text-fg-secondary sm:flex-none">{res.unitless ? `${res.unitless}\u00a0satırda süre birimi yazılmamış. Bu sayılar:` : "Birimi yazılmamış süreler:"}</span>
          <Select aria-label="Birimi yazılmamış sürelerin birimi" className="w-32 shrink-0 sm:w-40" value={(pending ? pending.unit : unit) ?? ""} placeholder="Birim seç" onValueChange={(v) => onUnit(v as Unit)} options={[{ value: "dk", label: "Dakika" }, { value: "saat", label: "Saat" }]} />
        </div>
      ) : null}
      {mappingFirst ? mappingEl : null}
      {replaceable ? (
        // Kaç eski görevin kalkacağı onay düğmesinin üstünde yazar; seçenekler kısa kalır ve telefonda yan yana durur.
        <RadioCards
          label="Bu haftadaki görevler"
          columns="grid-cols-2"
          value={mode}
          onValueChange={onMode}
          options={[
            { value: "replace", label: "Dosyadakilerle değiştir", description: "Bekleyen koç görevleri ve taslaklar kaldırılır; öğrencinin işaretlediği ya da not yazdığı görevler kalır." },
            { value: "append", label: "Yanına ekle", description: "Hiçbir görev kaldırılmaz." },
          ]}
        />
      ) : null}
      {review || filter === "secim" ? (
        <div className="space-y-2">
          <Segmented
            label="Gösterilen satırlar"
            size="sm"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: "tumu", label: `Tümü (${preview.length})` },
              { value: "secim", label: `Seçim gereken (${review})` },
            ]}
          />
          {review ? <WarnLine>Seçim gereken satırları “Düzelt” ile tamamla. Düzeltilmeyenler taslak olarak eklenir; öğrenciye gitmez.</WarnLine> : null}
        </div>
      ) : null}
      {preview.length === 0 ? <p className="text-sm text-fg-muted">Bu dosyada eklenebilecek görev yok; atlanan satırlara bak.</p> : null}
      {filter === "secim" && list.length === 0 ? <p className="text-sm text-fg-muted">Seçim gereken satır kalmadı.</p> : null}
      <PreviewRows
        // Yeni sonuçta ya da süzgeç değişince yalnızca satır listesi baştan kurulur ve yine parça parça çizilir.
        key={`${rowsKey}:${filter}`}
        list={list}
        busy={pending !== null}
        editing={editing}
        firstDay={firstDay}
        onInclude={onInclude}
        onEdit={onEdit}
        onCancelEdit={onCancelEdit}
        onSaveEdit={onSaveEdit}
      />
      {mappingFirst ? null : mappingEl}
      {notes.length ? (
        <ul className="space-y-1 text-meta text-fg-muted">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
      {res.skipped.length ? (
        <details className="rounded-lg border border-line-subtle px-3 py-2 text-sm">
          <summary className="cursor-pointer text-fg-secondary">{res.skipped.length}{"\u00a0"}satır atlandı</summary>
          <ul className="mt-2 space-y-1 text-xs text-fg-muted">
            {res.skipped.slice(0, SKIP_SHOWN).map((s, k) => (
              <li key={`${s.source}-${k}`} className="[overflow-wrap:anywhere]">
                {s.source}. satır: {s.reason}. {s.text}
              </li>
            ))}
            {res.skipped.length > SKIP_SHOWN ? <li>ve {res.skipped.length - SKIP_SHOWN} satır daha.</li> : null}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

/** Önizleme satırları, güne göre. Büyük dosyada satırlar kare kare, parça parça çizilir: yüzlerce satırı tek seferde çizmek yavaş cihazda ekranı dondurur. */
function PreviewRows({
  list,
  busy,
  editing,
  firstDay,
  onInclude,
  onEdit,
  onCancelEdit,
  onSaveEdit,
}: {
  list: PreviewRow[];
  busy: boolean;
  editing: number | null;
  firstDay: string;
  onInclude: (i: number, v: boolean) => void;
  onEdit: (i: number) => void;
  onCancelEdit: (i: number) => void;
  onSaveEdit: (i: number, fix: RowFix) => void;
}) {
  const [shown, setShown] = useState(PREVIEW_BATCH);
  useEffect(() => {
    if (shown >= list.length) return;
    const id = requestAnimationFrame(() => startTransition(() => setShown((n) => n + PREVIEW_BATCH)));
    return () => cancelAnimationFrame(id);
  }, [shown, list.length]);
  const groups = new Map<string, PreviewRow[]>();
  const sorted = [...list].sort((a, b) => (a.row.date ?? "9").localeCompare(b.row.date ?? "9") || a.row.source - b.row.source);
  for (const p of sorted.slice(0, shown)) {
    const k = p.row.date ?? "";
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  return (
    <div className="space-y-3" aria-busy={shown < list.length || busy || undefined}>
      {[...groups.entries()].map(([day, rows]) => (
        <section key={day || "gunsuz"} aria-label={day ? `${formatWeekday(day)} ${formatDayMonthShort(day)}` : "Günü belli olmayanlar"}>
          <p className="text-xs font-medium text-fg-muted">{day ? `${formatWeekday(day)} ${formatDayMonthShort(day)}` : `Günü belli olmayanlar (düzeltilmezse ${formatWeekday(firstDay)} gününe taslak olarak konur)`}</p>
          <ul className="divide-y divide-line-subtle">
            {rows.map((p) =>
              editing === p.i ? (
                <EditRow
                  key={p.i}
                  layout="stack"
                  focusFirst
                  initial={fixInitial(p.row)}
                  days={PLAN_DAYS}
                  onCancel={() => onCancelEdit(p.i)}
                  onSave={(d) => onSaveEdit(p.i, { date: d.date, subject: d.subject as SubjectId, type: d.type as TaskType, topic: d.topic.trim(), targetQuestions: d.type === "soru" || d.type === "deneme" ? Number(d.q) : undefined, targetMinutes: Number(d.m) })}
                />
              ) : (
                <PreviewItem key={p.i} p={p} editingOther={editing !== null} onInclude={onInclude} onEdit={onEdit} />
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Düzeltme formunun başlangıcı: seçim bekleyen alan boş gelir, koç kendisi seçer (tahmin edilmez). */
function fixInitial(r: ProgramRow): RowDraft {
  const has = (f: IssueField) => r.issues.some((x) => x.field === f);
  return {
    date: has("date") ? "" : (r.date ?? ""),
    subject: has("subject") ? "" : (r.subject ?? ""),
    type: has("type") ? "" : r.type,
    topic: has("topic") ? "" : r.topic,
    q: has("questions") || r.targetQuestions === undefined ? "" : String(r.targetQuestions),
    m: has("minutes") ? "" : String(r.targetMinutes),
  };
}

// Yeni parça eklenince önceki satırlar yeniden çizilmez (aynı satır nesnesi ve aynı işleyiciler).
const PreviewItem = memo(function PreviewItem({ p, editingOther, onInclude, onEdit }: { p: PreviewRow; editingOther: boolean; onInclude: (i: number, v: boolean) => void; onEdit: (i: number) => void }) {
  const r = p.row;
  const name = (r.title ?? r.topic) || "Konu yazılmamış";
  const metaId = `onizleme-${p.i}`;
  const pendingField = (f: IssueField) => r.issues.some((x) => x.field === f);
  const meta = [pendingField("type") ? "Tür seçilmedi" : TASK_TYPES[r.type].short, r.targetQuestions ? `${r.targetQuestions} soru` : "", pendingField("minutes") ? "süre seçilmedi" : formatDuration(r.targetMinutes)].filter(Boolean).join(" · ");
  return (
    <li data-satir={p.i} className="py-2">
      <div className="flex items-start gap-2">
        <Checkbox
          className="min-w-0 flex-1"
          checked={p.include}
          onCheckedChange={(v) => onInclude(p.i, v)}
          describedBy={metaId}
          label={
            <span className={cn("flex flex-wrap items-center gap-1.5", !p.include && "text-fg-muted")}>
              {r.subject && !pendingField("subject") ? <SubjectChip id={r.subject} /> : <span className="inline-flex h-6 items-center rounded-md border border-dashed border-line-strong px-1.5 text-xs text-fg-muted">Ders yok</span>}
              <span className="[overflow-wrap:anywhere]">{name}</span>
              {r.issues.length ? (
                <Badge tone="warning" size="sm">
                  Seçim gerekiyor
                </Badge>
              ) : null}
            </span>
          }
        />
        {!p.include ? null : r.issues.length ? (
          <Button data-duzelt variant="secondary" size="sm" aria-label={`${name}: düzelt`} disabled={editingOther} onClick={() => onEdit(p.i)}>
            Düzelt
          </Button>
        ) : (
          <IconButton data-duzelt size="sm" label={`${name}: düzenle`} icon={<Pencil />} disabled={editingOther} onClick={() => onEdit(p.i)} />
        )}
      </div>
      <div id={metaId} className="pl-8">
        <p className="text-xs text-fg-muted">
          {meta}
          {r.description ? <span className="[overflow-wrap:anywhere]"> · {r.description}</span> : null}
        </p>
        {r.issues.map((iss) => (
          <p key={iss.text} className="mt-0.5 flex items-start gap-1 text-xs text-fg-secondary">
            <TriangleAlert className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
            <span>{iss.text}</span>
          </p>
        ))}
        {p.dupFile !== undefined ? <p className="mt-0.5 text-xs text-fg-secondary">Dosyada {p.dupFile}. satırla aynı{p.include ? "; yine de eklenecek." : "; eklenmeyecek."}</p> : null}
        {p.dupPlan !== undefined ? (
          <p className="mt-0.5 text-xs text-fg-secondary">
            Planda zaten var{p.dupPlan ? ` (${p.dupPlan})` : ""}{p.include ? "; yine de eklenecek." : "; eklenmeyecek."}
          </p>
        ) : null}
        {p.fixed ? <p className="mt-0.5 text-xs text-fg-muted">Düzelttin.</p> : null}
        {r.hints.map((h) => (
          <p key={h} className="mt-0.5 text-xs text-fg-muted">
            {h}
          </p>
        ))}
      </div>
    </li>
  );
});

/* ---------------- Tablo görünümü ---------------- */

const GRID = "lg:grid lg:grid-cols-[8.5rem_9.5rem_8.5rem_minmax(9rem,1fr)_5.5rem_6rem_6.5rem_5rem] lg:items-center lg:gap-3";

interface RowDraft {
  /** Boş: gün seçilmedi (dosyadan gelen ve günü anlaşılmayan satır). */
  date: string;
  subject: SubjectId | "";
  type: TaskType | "";
  topic: string;
  q: string;
  m: string;
}

interface RowErrors {
  date?: string;
  type?: string;
  subject?: string;
  topic?: string;
  q?: string;
  m?: string;
}

/** Haftanın görevleri satır satır. Taslaklar yerinde düzenlenir; "Satır ekle" yeni taslak açar. Geçmiş haftada ikisi de yoktur. */
export function WeekTable({
  progress,
  tasks,
  start,
  studentId,
  readOnly,
  onOpenTask,
  onRemoveTask,
}: {
  /** Öğrenci ilerlemesini paylaşıyor mu: kapalıysa görevlerin durumu yazılmaz. */
  progress: boolean;
  tasks: Task[];
  start: string;
  studentId: string;
  /** Geçmiş hafta: satır eklenmez ve düzenlenmez; öğrencinin girdiği kayıt satırda görünür. */
  readOnly: boolean;
  onOpenTask?: (t: Task) => void;
  /** Taslağın çöp kutusu: onay penceresini açar (useCoachTaskRemoval). */
  onRemoveTask: (t: Task) => void;
}) {
  const { dispatch, nextId } = useStore();
  const days = weekDays(start);
  const selectable = days.filter((d) => d >= DEMO_TODAY);
  const [editing, setEditing] = useState<Set<string>>(new Set());
  const [fresh, setFresh] = useState<string[]>([]);
  const addRef = useRef<HTMLButtonElement>(null);
  const sorted = [...tasks].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted.filter((t) => t.source === "coach").at(-1);

  const stopEdit = (id: string) =>
    setEditing((s) => {
      const n = new Set(s);
      n.delete(id);
      return n;
    });

  const save = (task: Task | null, key: string, d: RowDraft) => {
    const needsQ = d.type === "soru" || d.type === "deneme";
    const next: Task = {
      ...(task ?? { id: nextId("t"), studentId, status: "bekliyor" as const, source: "coach" as const, draft: true }),
      date: d.date,
      subject: d.subject as SubjectId,
      type: d.type as TaskType,
      topic: d.topic.trim(),
      targetQuestions: needsQ ? Number(d.q) : undefined,
      targetMinutes: Number(d.m),
      review: undefined,
    };
    // Var olan görev koçun düzenlemesiyle güncellenir: öğrencinin alanlarına dokunulmaz (task-guard).
    if (task) dispatch({ type: "task/coachEdit", id: task.id, edit: { date: next.date, subject: next.subject, type: next.type, title: next.title, topic: next.topic, description: next.description, targetQuestions: next.targetQuestions, targetMinutes: next.targetMinutes } });
    else dispatch({ type: "task/upsert", task: next });
    if (task) stopEdit(task.id);
    else {
      setFresh((f) => f.filter((k) => k !== key));
      requestAnimationFrame(() => addRef.current?.focus());
    }
  };

  const header = ["Gün", "Ders", "Tür", "Konu", "Soru", "Süre", "Durum", ""];

  return (
    <div className="rounded-card border border-line-subtle bg-surface">
      <div aria-hidden className={cn("hidden border-b border-line-subtle px-4 py-2 text-xs font-medium text-fg-muted", GRID)}>
        {header.map((h, i) => (
          <span key={i}>{h}</span>
        ))}
      </div>
      <ul aria-label="Haftanın görevleri" className="divide-y divide-line-subtle">
        {sorted.length === 0 && fresh.length === 0 ? <li className="px-4 py-4 text-sm text-fg-muted">Bu hafta görev yok. “Satır ekle” ile başla ya da dosyadan yükle.</li> : null}
        {sorted.map((t) =>
          editing.has(t.id) && !readOnly ? (
            <EditRow
              key={t.id}
              initial={{
                date: awaiting(t, "Gün") ? "" : t.date,
                subject: awaiting(t, "Ders") ? "" : t.subject,
                type: awaiting(t, "Tür") ? "" : t.type,
                topic: awaiting(t, "Konu") ? "" : t.topic,
                q: t.targetQuestions && !awaiting(t, "Soru sayısı") ? String(t.targetQuestions) : "",
                m: awaiting(t, "Süre") ? "" : String(t.targetMinutes),
              }}
              days={selectable.length ? selectable : days}
              onCancel={() => stopEdit(t.id)}
              onSave={(d) => save(t, t.id, d)}
            />
          ) : (
            <ReadRow key={t.id} task={t} progress={progress} readOnly={readOnly} onOpen={onOpenTask ? () => onOpenTask(t) : undefined} onEdit={() => setEditing((s) => new Set(s).add(t.id))} onDelete={() => onRemoveTask(t)} />
          ),
        )}
        {(readOnly ? [] : fresh).map((k) => (
          <EditRow
            key={k}
            isNew
            initial={{ date: last && last.date >= DEMO_TODAY ? last.date : (selectable[0] ?? days[0]!), subject: last?.subject ?? "mat", type: "soru", topic: "", q: "20", m: "40" }}
            days={selectable.length ? selectable : days}
            onCancel={() => setFresh((f) => f.filter((x) => x !== k))}
            onSave={(d) => save(null, k, d)}
          />
        ))}
      </ul>
      {readOnly ? null : (
        <div className="border-t border-line-subtle px-3 py-2.5 lg:px-4">
          <Button ref={addRef} variant="ghost" size="sm" onClick={() => setFresh((f) => [...f, `yeni-${Date.now()}`])} disabled={!selectable.length}>
            <Plus aria-hidden /> Satır ekle
          </Button>
        </div>
      )}
    </div>
  );
}

function StatusCell({ t, progress, readOnly }: { t: Task; progress: boolean; readOnly: boolean }) {
  if (t.review?.length)
    return (
      <Badge tone="warning" size="sm">
        Seçim gerekiyor
      </Badge>
    );
  if (t.draft)
    return (
      <Badge tone="info" size="sm">
        Taslak
      </Badge>
    );
  const own =
    t.source === "self" ? (
      <Badge tone="outline" size="sm">
        Öğrencinin
      </Badge>
    ) : null;
  // İçinde bulunulan haftada öğrencinin kendi görevinin yalnızca kaynağı yazar; geçmiş haftada durumu da yazar.
  if (own && !readOnly) return own;
  if (!progress)
    return (
      own ?? (
        <span className="text-meta text-fg-muted">
          Durum kapalı<span className="sr-only"> (paylaşım açık değil)</span>
        </span>
      )
    );
  const status = <span className={cn("text-meta", t.status === "tamamlandi" ? "text-success" : t.status === "atlandi" ? "text-danger" : "text-fg-secondary")}>{STATUS_LABEL[t.status]}</span>;
  return own ? (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {status} {own}
    </span>
  ) : (
    status
  );
}

function ReadRow({ task: t, progress, readOnly, onOpen, onEdit, onDelete }: { task: Task; progress: boolean; readOnly: boolean; onOpen?: () => void; onEdit: () => void; onDelete: () => void }) {
  const name = taskName(t) || "Konu yazılmamış";
  const record = readOnly && progress ? taskRecord(t) : "";
  const actions = t.draft && !readOnly ? (
    <div className="relative z-10 flex shrink-0 justify-end">
      <IconButton size="sm" className="max-sm:size-control-lg" label={t.review?.length ? `${name}: düzelt` : `${name}: düzenle`} icon={<Pencil />} onClick={onEdit} />
      <IconButton size="sm" className="max-sm:size-control-lg" label={`${name}: taslağı sil`} icon={<Trash2 />} onClick={onDelete} />
    </div>
  ) : null;
  // Satırın tamamı görev ayrıntısını açar: düğme görev adındadır, dokunma alanı satırı kaplar.
  const nameEl = onOpen ? (
    <button type="button" data-gorev-ac aria-label={`${name}, ayrıntıları aç`} onClick={onOpen} className="rounded-sm text-left after:absolute after:inset-0">
      {name}
    </button>
  ) : (
    name
  );
  const review = t.review?.length ? (
    <ul className="mt-1 space-y-0.5 lg:col-span-full lg:mt-0">
      {t.review.map((r) => (
        <li key={r} className="flex items-start gap-1 text-xs text-fg-secondary">
          <TriangleAlert className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
          {r}
        </li>
      ))}
    </ul>
  ) : null;
  return (
    <li className={cn("px-3 py-2.5 lg:px-4", GRID, onOpen && "relative transition-colors hover:bg-subtle")}>
      {/* Masaüstü: sütunlar */}
      <span className="hidden text-sm text-fg lg:block">
        {formatWeekdayShort(t.date)} <span className="text-fg-muted">{formatDayMonthShort(t.date)}</span>
      </span>
      <span className="hidden lg:block">{awaiting(t, "Ders") ? <span className="text-meta text-fg-muted">Seçilmedi</span> : <SubjectChip id={t.subject} />}</span>
      <span className="hidden text-sm text-fg-secondary lg:block">{awaiting(t, "Tür") ? <span className="text-meta text-fg-muted">Seçilmedi</span> : TASK_TYPES[t.type].short}</span>
      <span className="hidden min-w-0 lg:block">
        <span className="block text-sm text-fg [overflow-wrap:anywhere]">{nameEl}</span>
        {t.title ? <span className="block text-xs text-fg-muted [overflow-wrap:anywhere]">{t.topic}</span> : null}
        {record ? <span className="num block text-xs text-fg-secondary">{record}</span> : null}
      </span>
      <span className="hidden text-sm tabular-nums text-fg-secondary lg:block">{t.targetQuestions ? `${t.targetQuestions} soru` : "—"}</span>
      <span className="hidden text-sm tabular-nums text-fg-secondary lg:block">{awaiting(t, "Süre") ? "—" : formatDuration(t.targetMinutes)}</span>
      <span className="hidden lg:block">
        <StatusCell t={t} progress={progress} readOnly={readOnly} />
      </span>
      <span className="hidden lg:block">{actions}</span>
      {/* Telefon: iki satırlık özet */}
      <div className="flex items-start gap-2 lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 text-meta text-fg-muted">
            <span>
              {formatWeekdayShort(t.date)} {formatDayMonthShort(t.date)}
            </span>
            {awaiting(t, "Ders") ? null : <SubjectChip id={t.subject} />}
            <StatusCell t={t} progress={progress} readOnly={readOnly} />
          </p>
          <p className="mt-1 text-sm text-fg [overflow-wrap:anywhere]">{nameEl}</p>
          <p className="text-xs text-fg-muted">{[awaiting(t, "Tür") ? "Tür seçilmedi" : TASK_TYPES[t.type].short, t.targetQuestions ? `${t.targetQuestions} soru` : "", awaiting(t, "Süre") ? "süre seçilmedi" : formatDuration(t.targetMinutes)].filter(Boolean).join(" · ")}</p>
          {record ? <p className="num text-xs text-fg-secondary">{record}</p> : null}
        </div>
        {actions}
      </div>
      {review}
    </li>
  );
}

function FieldCell({ label, error, children, className, stack }: { label: string; error?: string; children: (a: { "aria-label": string; "aria-invalid"?: boolean }) => ReactNode; className?: string; stack?: boolean }) {
  return (
    <div className={cn("min-w-0", className)}>
      <span aria-hidden className={cn("mb-1 block text-xs text-fg-muted", !stack && "lg:hidden")}>
        {label}
      </span>
      {children({ "aria-label": label, "aria-invalid": error ? true : undefined })}
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}

/**
 * Satır düzenleme. "table": Tablo görünümünde sütunlara hizalı (masaüstü). "stack": dosya önizlemesinde,
 * pencere içinde alt alta; etiketler her zaman görünür.
 */
function EditRow({
  initial,
  days,
  onSave,
  onCancel,
  isNew,
  layout = "table",
  focusFirst,
}: {
  initial: RowDraft;
  days: string[];
  onSave: (d: RowDraft) => void;
  onCancel: () => void;
  isNew?: boolean;
  layout?: "table" | "stack";
  focusFirst?: boolean;
}) {
  const [d, setD] = useState<RowDraft>(() => ({ ...initial, date: initial.date === "" || days.includes(initial.date) ? initial.date : days[0]! }));
  const [err, setErr] = useState<RowErrors>({});
  const ref = useRef<HTMLLIElement>(null);
  const set = <K extends keyof RowDraft>(k: K, v: RowDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const needsQ = d.type === "soru" || d.type === "deneme";
  const stack = layout === "stack";

  useEffect(() => {
    if (focusFirst) ref.current?.querySelector<HTMLElement>("button, input")?.focus();
    // Yalnızca açılışta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    const e: RowErrors = {};
    const q = Number(d.q);
    const m = Number(d.m);
    if (!d.date) e.date = "Gün seç.";
    if (!d.subject) e.subject = "Ders seç.";
    if (!d.type) e.type = "Tür seç.";
    if (!d.topic.trim()) e.topic = "Konu yaz.";
    else if (d.topic.trim().length > 80) e.topic = "En fazla 80 karakter.";
    if (needsQ && (!Number.isInteger(q) || q < 1 || q > 300)) e.q = "1–300 arası.";
    if (!d.m || !Number.isInteger(m) || m < 5 || m > 600) e.m = "5–600 dk.";
    setErr(e);
    if (Object.keys(e).length) return;
    onSave(d);
  };
  const onKey = (e: KeyboardEvent) => {
    // Açılır listenin içindeki tuşlar (listeyi kapatan Escape gibi) satırı etkilemez.
    if (!(e.currentTarget as HTMLElement).contains(e.target as Node)) return;
    // Enter yalnızca metin kutularında kaydeder; seçim kutusunda listeyi açar.
    if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
      submit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    }
  };

  return (
    <li
      ref={ref}
      className={cn("grid grid-cols-2 gap-2 bg-subtle px-3 py-3", stack ? "sm:grid-cols-3" : cn("lg:px-4", GRID))}
      onKeyDown={onKey}
      aria-label={isNew ? "Yeni satır" : "Satırı düzenle"}
    >
      <FieldCell label="Gün" error={err.date} stack={stack}>
        {(a) => <Select {...a} value={d.date} placeholder="Gün seç" onValueChange={(v) => set("date", v)} options={days.map((x) => ({ value: x, label: `${formatWeekdayShort(x)} ${formatDayMonthShort(x)}` }))} />}
      </FieldCell>
      <FieldCell label="Ders" error={err.subject} stack={stack}>
        {(a) => <Select {...a} value={d.subject} placeholder="Ders seç" onValueChange={(v) => set("subject", v as SubjectId)} options={SUBJECT_LIST.map((s) => ({ value: s, label: SUBJECTS[s].name }))} />}
      </FieldCell>
      <FieldCell label="Tür" error={err.type} stack={stack}>
        {(a) => <Select {...a} value={d.type} placeholder="Tür seç" onValueChange={(v) => set("type", v as TaskType)} options={TYPE_LIST.map((t) => ({ value: t, label: TASK_TYPES[t].short }))} />}
      </FieldCell>
      <FieldCell label="Konu" error={err.topic} stack={stack} className={stack ? "col-span-2 sm:col-span-3" : "col-span-2 row-start-2 lg:col-span-1 lg:row-start-auto"}>
        {(a) => <Input {...a} value={d.topic} maxLength={120} onChange={(e) => set("topic", e.target.value)} autoFocus={isNew} />}
      </FieldCell>
      <FieldCell label="Soru" error={err.q} stack={stack}>
        {(a) => <Input {...a} inputMode="numeric" value={needsQ ? d.q : ""} disabled={!needsQ} placeholder={needsQ ? "" : "—"} onChange={(e) => set("q", e.target.value.replace(/\D/g, ""))} />}
      </FieldCell>
      <FieldCell label="Süre (dk)" error={err.m} stack={stack}>
        {(a) => <Input {...a} inputMode="numeric" value={d.m} onChange={(e) => set("m", e.target.value.replace(/\D/g, ""))} />}
      </FieldCell>
      {stack ? null : <span className="hidden text-meta text-fg-muted lg:block">{isNew ? "Yeni taslak" : "Düzenleniyor"}</span>}
      <div className={cn("flex items-end justify-end gap-1", stack && "col-span-2 sm:col-span-3")}>
        {stack ? (
          <>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Vazgeç
            </Button>
            <Button variant="secondary" size="sm" onClick={submit}>
              <Check aria-hidden /> Düzeltmeyi kaydet
            </Button>
          </>
        ) : (
          <>
            <IconButton size="sm" label="Vazgeç" icon={<X />} onClick={onCancel} />
            <IconButton size="sm" label={isNew ? "Satırı ekle" : "Satırı kaydet"} icon={<Check />} onClick={submit} />
          </>
        )}
      </div>
    </li>
  );
}
