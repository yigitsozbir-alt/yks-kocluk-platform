"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Banner } from "@/components/ui/banner";
import { Checkbox } from "@/components/ui/checkbox";
import { EXAM_SECTIONS, EXAM_TYPE_LABEL, branchSection, calcNet, hasBranch, isBranch, onlySubject, validResult } from "@/data/exam-defs";
import type { ExamCoverage, ExamResult, ExamType } from "@/data/types";
import { useStore } from "@/state/store";
import { canConvertExam, DEMO_COACH, DEMO_STUDENT } from "@/state/access";
import { useToast } from "@/components/ui/toast";
import { formatDateLong, formatNet } from "@/lib/format";
import { DEMO_TODAY } from "@/lib/dates";
import { cn } from "@/lib/cn";

type Row = { d: string; y: string };
const toInt = (s: string) => (s === "" ? 0 : Number.parseInt(s, 10) || 0);
/** Telefonda (yan tutulunca da) ve tablette birincil eylem 44 px; yan yana ya da alt alta duran iki düğme aynı yükseklikte kalsın diye ikisi de. */
export const BTN_PHONE = "max-sm:h-control-lg max-sm:min-h-control-lg pointer-coarse:h-control-lg pointer-coarse:min-h-control-lg";
/** Aynı yere çift dokunuşta iki basış arasındaki en uzun süre (ms). */
const DOUBLE_TAP = 500;

/**
 * Kaydı öteki türe (tam ya da branş) çevirir, sonucu bildirir ve "Geri al" sunar. Girilen sayılar değişmez; kaydı silip
 * yeniden eklemek gerekmez. Kayıttan sonraki bildirim ile deneme ayrıntısı aynı yolu kullanır.
 */
export function useConvertExam(by: "student" | "coach") {
  const { dispatch, current } = useStore();
  const toast = useToast();
  return (exam: ExamResult, press: { timeStamp: number }) => {
    const wasBranch = isBranch(exam);
    const subject = (wasBranch ? branchSection(exam) : onlySubject(exam))?.key;
    if (!subject) return;
    // Bildirimdeki düğmeye sonradan, başka ekrandan da basılabilir: kayıt o arada silinmiş, koçun izni kapanmış olabilir.
    const now = current();
    const refused = now.deletedExams.includes(exam.id) ? "Bu kayıt silinmiş." : canConvertExam(now, by === "coach" ? DEMO_COACH : DEMO_STUDENT, exam) ? null : "Bu kaydı değiştirme iznin yok.";
    if (refused) return toast({ title: "Deneme çevrilmedi", description: refused, tone: "info" });
    const toFull = { type: "exam/coverage", id: exam.id, coverage: "tam", by } as const;
    const toBranch = { type: "exam/coverage", id: exam.id, coverage: "brans", subject, by } as const;
    dispatch(wasBranch ? toFull : toBranch);
    toast({
      ...(wasBranch
        ? { title: "Tam denemeye çevrildi", description: "Öteki dersler boş sayıldı; genel netlere ve ortalamalara girer." }
        : { title: "Branş denemesine çevrildi", description: "Genel netlere girmez; “Branş denemeleri” bölümünde görünür." }),
      action: {
        label: "Geri al",
        onClick: (e) => {
          // "Çevir"e çift dokunulunca ikinci basış buraya gelir: bu bildirim aynı yerde açılır. Çevirme geri alınmaz, bildirim açık kalır.
          if (e.timeStamp - press.timeStamp < DOUBLE_TAP) return e.preventDefault();
          dispatch(wasBranch ? toBranch : toFull);
        },
      },
    });
  };
}

/**
 * Deneme girişi (PRD J9). Ders bazında D/Y girilir, boş otomatik hesaplanır; net canlı gösterilir.
 * Branş denemesinde yalnızca seçilen dersin satırı vardır; kayıt genel netlere girmez. Tam deneme seçiliyken yalnızca
 * bir ders doldurulursa kayıt yine branş denemesidir; tam deneme olduğunu kullanıcı kutuyu işaretleyerek söyler.
 */
export function ExamForm({ open, onOpenChange, defaultType, studentId, enteredBy = "self", minDate, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; defaultType: ExamType; studentId: string; enteredBy?: "self" | "coach"; /** Koç girerken en eski gün: koçluğun başladığı gün (daha eskisini göremez). */ minDate?: string; onSaved?: (e: ExamResult) => void }) {
  const { dispatch, nextId } = useStore();
  const toast = useToast();
  const convert = useConvertExam(enteredBy === "coach" ? "coach" : "student");
  const [type, setType] = useState<ExamType>(defaultType);
  const [coverage, setCoverage] = useState<ExamCoverage>("tam");
  const [subject, setSubject] = useState(""); // branş denemesinin dersi; "" = seçilmedi
  const [keepFull, setKeepFull] = useState(false); // tek ders dolu ama kullanıcı "tam deneme" dedi
  const [name, setName] = useState("");
  const [publisher, setPublisher] = useState("");
  const [date, setDate] = useState(DEMO_TODAY);
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const subjects = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setType(defaultType);
    setCoverage("tam");
    setSubject("");
    setKeepFull(false);
    setName("");
    setPublisher("");
    setDate(DEMO_TODAY);
    setRows({});
    setErrors({});
    setSubmitted(false);
  }, [open, defaultType]);

  const all = EXAM_SECTIONS[type];
  const branch = coverage === "brans" && hasBranch(type);
  const sections = branch ? all.filter((s) => s.key === subject) : all;
  const row = (k: string) => rows[k] ?? { d: "", y: "" };
  const written = all.filter((s) => row(s.key).d || row(s.key).y);
  // Bir derste sonuç varken 0 yazılan ders boş sayılır; yoksa öteki derslere 0 yazılan branş denemesi tam deneme olurdu.
  const answered = written.filter((s) => toInt(row(s.key).d) + toInt(row(s.key).y) > 0);
  const filled = answered.length ? answered : written;
  // Tam deneme seçiliyken yalnızca bir ders dolu. Tam sayılsaydı öteki dersler 0 net olur, genel ortalamayı düşürürdü;
  // bu yüzden branş denemesi olarak kaydedilir. Form bunu kayıttan önce yazar, kaydı bekletmez.
  const only = !branch && hasBranch(type) && filled.length === 1 ? filled[0]! : null;
  const sectionError = (k: string, q: number) => {
    const d = toInt(row(k).d);
    const y = toInt(row(k).y);
    return validResult({ d, y, b: q - d - y }, q) ? null : `Doğru + yanlış ${q} soruyu geçemez.`;
  };
  const example = branch ? "Sentetik Matematik Denemesi 3" : "Sentetik TYT Deneme 8";

  /** Tam ve branş arasında geçişte yazılan sayılar korunur. Tek ders doluysa branşın dersi odur. */
  const changeCoverage = (v: ExamCoverage) => {
    setCoverage(v);
    if (v === "brans" && filled.length === 1) setSubject(filled[0]!.key);
    setErrors({});
  };

  const total = sections.reduce((s, x) => s + calcNet({ d: toInt(row(x.key).d), y: toInt(row(x.key).y), b: 0 }), 0);

  const validate = () => {
    const e: Record<string, string> = {};
    if (branch && !subject) e.subject = "Dersi seç.";
    if (!name.trim()) e.name = `Deneme adını yaz. Örn. “${example}”.`;
    if (!date) e.date = "Tarih seç.";
    else if (date > DEMO_TODAY) e.date = "Gelecekteki bir tarih için sonuç girilemez.";
    else if (minDate && date < minDate) e.date = `Koçluğunuz ${formatDateLong(minDate)} tarihinde başladı; daha önceki denemeleri öğrenci girer.`;
    for (const s of sections) {
      const err = sectionError(s.key, s.questions);
      if (err) e[s.key] = err;
    }
    if (sections.length && sections.every((s) => !row(s.key).d && !row(s.key).y)) e.form = branch ? "Doğru veya yanlış sayısını gir." : "En az bir dersin doğru veya yanlış sayısını gir.";
    return e;
  };

  const submit = () => {
    if (!open) return; // hızlı çift dokunuş: form kapanırken ikinci basış aynı kaydı bir daha eklemesin
    setSubmitted(true);
    const e = validate();
    setErrors(e);
    if (e.subject) subjects.current?.querySelector("button")?.focus();
    if (Object.keys(e).length) return;
    const single = branch ? sections[0]! : keepFull ? null : only;
    const exam: ExamResult = {
      id: nextId("ex"),
      studentId,
      type,
      ...(single ? { coverage: "brans" } : {}),
      name: name.trim(),
      publisher: publisher.trim() || undefined,
      date,
      enteredBy,
      sections: Object.fromEntries((single ? [single] : all).map((s) => {
        const d = toInt(row(s.key).d);
        const y = toInt(row(s.key).y);
        return [s.key, { d, y, b: s.questions - d - y }];
      })),
    };
    dispatch({ type: "exam/add", exam });
    onOpenChange(false);
    onSaved?.(exam);
    toast(
      !single
        ? { title: "Deneme eklendi", description: `${exam.name} · ${formatNet(total)} net. ${only ? "Öteki dersler boş sayıldı." : "Grafikler güncellendi."}` }
        : branch
          ? { title: "Branş denemesi eklendi", description: `${single.label} ${formatNet(total)} net. “Branş denemeleri” bölümünde görünür.` }
          : {
              title: "Branş denemesi eklendi",
              description: `Yalnızca ${single.label} dolu; genel netlere girmez. Tam denemeyse çevir.`,
              tone: "warning",
              action: { label: "Çevir", onClick: (press) => convert(exam, press) },
            },
    );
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
              {branch ? null : <span className="text-fg-muted">Toplam</span>}
              <span className="text-base font-semibold text-fg">{formatNet(total)}</span>
              <span className="text-fg-muted">net</span>
            </div>
            <Button variant="outline" className={BTN_PHONE} onClick={() => onOpenChange(false)}>
              Vazgeç
            </Button>
            <Button className={BTN_PHONE} onClick={submit}>
              Kaydet
            </Button>
          </>
        }
      >
        <form className="flex flex-col gap-5" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-fg">Tür</span>
            <Segmented<ExamType>
              label="Deneme türü"
              value={type}
              onValueChange={(v) => { setType(v); setSubject(""); setKeepFull(false); setRows({}); setErrors({}); }}
              className="w-full [&>button]:flex-1"
              options={(["TYT", "AYT", "YDT"] as const).map((t) => ({ value: t, label: t }))}
            />
            {type === "AYT" ? <p className="text-meta text-fg-muted">{enteredBy === "coach" ? "AYT Sayısal testleri gösteriliyor." : "Alanın Sayısal olduğu için AYT Sayısal testleri gösteriliyor."}</p> : null}
          </div>
          {hasBranch(type) ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg">Deneme kapsamı</span>
              <Segmented<ExamCoverage>
                label="Deneme kapsamı"
                value={coverage}
                onValueChange={changeCoverage}
                className="w-full [&>button]:flex-1"
                options={[
                  { value: "tam", label: "Tam deneme" },
                  { value: "brans", label: "Branş denemesi" },
                ]}
              />
              {/* Satır hep durur, metni değişir: ekran okuyucu yeni durumu kendiliğinden okur. Tam denemenin iki cümlesi aynı sayıda satır tutar; yazarken alanlar yerinden oynamaz. */}
              <p role="status" className="text-meta text-fg-muted">
                {branch
                  ? "Tek dersin denemesi. Genel netlere girmez, kendi dersinde ayrı gösterilir."
                  : only && !keepFull
                    ? "Şu an yalnızca bir ders dolu; branş denemesi olarak kaydedilir."
                    : "Bütün derslerin denemesi. Genel netlere ve ortalamalara girer."}
              </p>
            </div>
          ) : null}
          {branch ? (
            <div ref={subjects} role="group" aria-labelledby="branch-subject" aria-describedby={errors.subject ? "err-subject" : undefined} className="flex flex-col gap-1.5">
              <span id="branch-subject" className="text-sm font-medium text-fg">
                Ders<span className="sr-only"> (zorunlu)</span>
                <span className="ml-0.5 text-danger" aria-hidden>*</span>
              </span>
              <Segmented
                label="Ders"
                value={subject}
                onValueChange={(v) => {
                  setSubject(v);
                  setErrors((prev) => {
                    const n = { ...prev };
                    delete n.subject;
                    delete n.form;
                    return n;
                  });
                }}
                className="w-full [&>button]:flex-1"
                options={all.map((s) => ({ value: s.key, label: s.short }))}
              />
              {errors.subject ? (
                <p id="err-subject" role="alert" className="flex items-start gap-1.5 text-meta text-danger">
                  <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <span>{errors.subject}</span>
                </p>
              ) : null}
            </div>
          ) : null}
          <Field label="Deneme adı" required error={errors.name}>
            {(a) => <Input {...a} value={name} onChange={(e) => setName(e.target.value)} placeholder={`Örn. ${example}`} maxLength={80} />}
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
            <legend className="mb-2 text-sm font-medium text-fg">{branch ? `${type} branş sonucu` : `${EXAM_TYPE_LABEL[type]} sonuçları`}</legend>
            {sections.length ? (
              <div className="hidden grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_3.5rem_4.5rem] gap-2 px-1 text-xs font-medium text-fg-muted sm:grid" aria-hidden>
                <span>Test</span>
                <span className="text-center">Doğru</span>
                <span className="text-center">Yanlış</span>
                <span className="text-center">Boş</span>
                <span className="text-right">Net</span>
              </div>
            ) : (
              <p className="text-sm text-fg-muted">Önce dersi seç.</p>
            )}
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
            {only ? (
              <Banner tone="warning" title={keepFull ? "Tam deneme olarak kaydedilir" : "Branş denemesi olarak kaydedilir"}>
                <p>{keepFull ? "Öteki dersler boş sayılır; genel netlere ve ortalamalara girer." : `Yalnızca ${only.label} dolu; genel netlere ve ortalamalara girmez.`}</p>
                <Checkbox className="mt-3" checked={keepFull} onCheckedChange={setKeepFull} label="Bu bir tam deneme, öteki dersler boş" />
              </Banner>
            ) : null}
          </fieldset>

          <div className="flex items-center justify-between rounded-lg bg-subtle px-3 py-2.5 text-sm sm:hidden" aria-live="polite">
            <span className="text-fg-secondary">{branch ? "Net" : "Toplam net"}</span>
            <span className="num text-base font-semibold text-fg">{formatNet(total)}</span>
          </div>
          <p className="sr-only" aria-live="polite">{branch ? "Net" : "Toplam net"} {formatNet(total)}</p>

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
