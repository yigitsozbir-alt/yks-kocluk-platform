"use client";

import { useEffect, useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Banner } from "@/components/ui/banner";
import { EXAM_SECTIONS, EXAM_TYPE_LABEL, calcNet } from "@/data/exam-defs";
import type { ExamResult, ExamType } from "@/data/types";
import { useStore } from "@/state/store";
import { useToast } from "@/components/ui/toast";
import { formatDateLong, formatNet } from "@/lib/format";
import { DEMO_TODAY } from "@/lib/dates";
import { cn } from "@/lib/cn";

type Row = { d: string; y: string };
const toInt = (s: string) => (s === "" ? 0 : Number.parseInt(s, 10) || 0);

/** Deneme girişi (PRD J9). Ders bazında D/Y girilir, boş otomatik hesaplanır; net canlı gösterilir. */
export function ExamForm({ open, onOpenChange, defaultType, studentId, enteredBy = "self", minDate, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; defaultType: ExamType; studentId: string; enteredBy?: "self" | "coach"; /** Koç girerken en eski gün: koçluğun başladığı gün (daha eskisini göremez). */ minDate?: string; onSaved?: (e: ExamResult) => void }) {
  const { dispatch, nextId } = useStore();
  const toast = useToast();
  const [type, setType] = useState<ExamType>(defaultType);
  const [name, setName] = useState("");
  const [publisher, setPublisher] = useState("");
  const [date, setDate] = useState(DEMO_TODAY);
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(defaultType);
    setName("");
    setPublisher("");
    setDate(DEMO_TODAY);
    setRows({});
    setErrors({});
    setSubmitted(false);
  }, [open, defaultType]);

  const sections = EXAM_SECTIONS[type];
  const row = (k: string) => rows[k] ?? { d: "", y: "" };
  const sectionError = (k: string, q: number) => {
    const r = row(k);
    if (toInt(r.d) + toInt(r.y) > q) return `Doğru + yanlış ${q} soruyu geçemez.`;
    return null;
  };
  const total = sections.reduce((s, x) => s + calcNet({ d: toInt(row(x.key).d), y: toInt(row(x.key).y), b: 0 }), 0);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Deneme adını yaz. Örn. “Sentetik TYT Deneme 8”.";
    if (!date) e.date = "Tarih seç.";
    else if (date > DEMO_TODAY) e.date = "Gelecekteki bir tarih için sonuç girilemez.";
    else if (minDate && date < minDate) e.date = `Koçluğunuz ${formatDateLong(minDate)} tarihinde başladı; daha önceki denemeleri öğrenci girer.`;
    for (const s of sections) {
      const err = sectionError(s.key, s.questions);
      if (err) e[s.key] = err;
    }
    if (sections.every((s) => !row(s.key).d && !row(s.key).y)) e.form = "En az bir dersin doğru veya yanlış sayısını gir.";
    return e;
  };

  const submit = () => {
    setSubmitted(true);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    const exam: ExamResult = {
      id: nextId("ex"),
      studentId,
      type,
      name: name.trim(),
      publisher: publisher.trim() || undefined,
      date,
      enteredBy,
      sections: Object.fromEntries(sections.map((s) => {
        const d = toInt(row(s.key).d);
        const y = toInt(row(s.key).y);
        return [s.key, { d, y, b: s.questions - d - y }];
      })),
    };
    dispatch({ type: "exam/add", exam });
    onOpenChange(false);
    onSaved?.(exam);
    toast({ title: "Deneme eklendi", description: `${exam.name} · ${formatNet(total)} net. Grafikler güncellendi.` });
  };

  const setRow = (k: string, field: keyof Row, v: string) => {
    setRows((prev) => ({ ...prev, [k]: { ...row(k), [field]: v.replace(/\D/g, "").slice(0, 3) } }));
    if (submitted) setErrors((prev) => {
      const n = { ...prev };
      delete n[k];
      delete n.form;
      return n;
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title="Deneme sonucu ekle"
        description="Ders bazında doğru ve yanlış sayılarını gir; boş ve net otomatik hesaplanır."
        footer={
          <>
            <div className="num mr-auto hidden items-baseline gap-1.5 text-sm sm:flex" aria-hidden>
              <span className="text-fg-muted">Toplam</span>
              <span className="text-base font-semibold text-fg">{formatNet(total)}</span>
              <span className="text-fg-muted">net</span>
            </div>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Vazgeç
            </Button>
            <Button onClick={submit}>Kaydet</Button>
          </>
        }
      >
        <form className="flex flex-col gap-5" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-fg">Tür</span>
            <Segmented<ExamType>
              label="Deneme türü"
              value={type}
              onValueChange={(v) => { setType(v); setRows({}); setErrors({}); }}
              className="w-full [&>button]:flex-1"
              options={(["TYT", "AYT", "YDT"] as const).map((t) => ({ value: t, label: t }))}
            />
            {type === "AYT" ? <p className="text-meta text-fg-muted">{enteredBy === "coach" ? "AYT Sayısal testleri gösteriliyor." : "Alanın Sayısal olduğu için AYT Sayısal testleri gösteriliyor."}</p> : null}
          </div>
          <Field label="Deneme adı" required error={errors.name}>
            {(a) => <Input {...a} value={name} onChange={(e) => setName(e.target.value)} placeholder="Örn. Sentetik TYT Deneme 8" maxLength={80} />}
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Yayın" optional>
              {(a) => <Input {...a} value={publisher} onChange={(e) => setPublisher(e.target.value)} placeholder="Örn. Sentetik Yayınları" maxLength={60} />}
            </Field>
            <Field label="Tarih" required error={errors.date}>
              {(a) => <Input {...a} type="date" value={date} min={minDate} max={DEMO_TODAY} onChange={(e) => setDate(e.target.value)} />}
            </Field>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium text-fg">{EXAM_TYPE_LABEL[type]} sonuçları</legend>
            <div className="hidden grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_3.5rem_4.5rem] gap-2 px-1 text-xs font-medium text-fg-muted sm:grid" aria-hidden>
              <span>Test</span>
              <span className="text-center">Doğru</span>
              <span className="text-center">Yanlış</span>
              <span className="text-center">Boş</span>
              <span className="text-right">Net</span>
            </div>
            {sections.map((s) => {
              const r = row(s.key);
              const d = toInt(r.d);
              const y = toInt(r.y);
              const b = Math.max(0, s.questions - d - y);
              const err = errors[s.key];
              const errId = `err-${s.key}`;
              return (
                <div key={s.key} className={cn("rounded-lg border px-3 py-2.5", err ? "border-danger-line bg-danger-bg" : "border-line-subtle bg-surface")}>
                  <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_3.5rem_4.5rem]">
                    <div className="col-span-3 min-w-0 sm:col-span-1">
                      <p className="truncate text-sm font-medium text-fg">{s.label}</p>
                      <p className="num text-xs text-fg-muted">{s.questions} soru</p>
                    </div>
                    <label className="sr-only" htmlFor={`d-${s.key}`}>{s.label} doğru sayısı</label>
                    <div className="flex flex-col gap-1 sm:block">
                      <span className="text-caption text-fg-muted sm:hidden" aria-hidden>Doğru</span>
                      <Input id={`d-${s.key}`} inputMode="numeric" value={r.d} onChange={(e) => setRow(s.key, "d", e.target.value)} aria-invalid={!!err || undefined} aria-describedby={err ? errId : undefined} className="num h-9 text-center" placeholder="0" />
                    </div>
                    <label className="sr-only" htmlFor={`y-${s.key}`}>{s.label} yanlış sayısı</label>
                    <div className="flex flex-col gap-1 sm:block">
                      <span className="text-caption text-fg-muted sm:hidden" aria-hidden>Yanlış</span>
                      <Input id={`y-${s.key}`} inputMode="numeric" value={r.y} onChange={(e) => setRow(s.key, "y", e.target.value)} aria-invalid={!!err || undefined} aria-describedby={err ? errId : undefined} className="num h-9 text-center" placeholder="0" />
                    </div>
                    <div className="flex flex-col gap-1 text-sm sm:block sm:text-center">
                      <span className="text-caption text-fg-muted sm:hidden" aria-hidden>Boş</span>
                      <span className="num text-fg-secondary">
                        <span className="sr-only">Boş: </span>
                        {b}
                      </span>
                    </div>
                    <div className="col-span-2 flex flex-col gap-1 text-sm sm:col-span-1 sm:block sm:text-right">
                      <span className="text-caption text-fg-muted sm:hidden" aria-hidden>Net</span>
                      <span className="num font-semibold text-fg">
                        <span className="sr-only">Net: </span>
                        {formatNet(calcNet({ d, y, b }))}
                      </span>
                    </div>
                  </div>
                  {err ? (
                    <p id={errId} className="mt-1.5 text-meta text-danger">
                      {err}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </fieldset>

          <div className="flex items-center justify-between rounded-lg bg-subtle px-3 py-2.5 text-sm sm:hidden" aria-live="polite">
            <span className="text-fg-secondary">Toplam net</span>
            <span className="num text-base font-semibold text-fg">{formatNet(total)}</span>
          </div>
          <p className="sr-only" aria-live="polite">Toplam net {formatNet(total)}</p>

          {errors.form ? (
            <Banner tone="danger" role="alert">
              {errors.form}
            </Banner>
          ) : null}
          <Banner tone="neutral">Net, prototipte doğru − yanlış ÷ 4 ile hesaplanır. Üretimde net sunucuda, resmî kural kataloğuna göre hesaplanır.</Banner>
          <button type="submit" className="sr-only">Kaydet</button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
