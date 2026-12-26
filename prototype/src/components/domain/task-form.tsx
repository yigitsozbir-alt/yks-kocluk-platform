"use client";
import { startTransition, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Lock } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Segmented } from "@/components/ui/segmented";
import { Banner } from "@/components/ui/banner";
import { SUBJECTS, SUBJECT_ORDER, TASK_TYPES } from "@/data/subjects";
import type { SubjectId, Task, TaskType } from "@/data/types";
import { formatDayMonth, formatWeekday } from "@/lib/format";
import { useStore } from "@/state/store";
import { useToast } from "@/components/ui/toast";
import { TYPE } from "@/lib/typography";
import { coachCanPlan, coachEditConflicts, lockedFields, lockedForCoach, LOCK_TEXT, STUDENT_WEEK_TEXT, studentCanEdit, studentCanPlan, type CoachTaskEdit } from "@/state/task-guard";
import { SubjectDot } from "./subject";

interface Errors {
  topic?: string;
  questions?: string;
  minutes?: string;
  /** Kayıt kurala uymadığı için yapılmadı (ör. öğrenci bu arada görevi tamamladı ya da görev başka haftada). */
  general?: string;
}

/** Değiştirilemeyen alan: değer ve kilit, alanın yerinde. Neden, kilitli alanların hemen altında yazar. */
function LockedValue({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={TYPE.label}>{label}</span>
      <p className="flex h-control-field min-w-0 items-center gap-2 rounded-control border border-line-subtle bg-subtle px-3 text-sm text-fg-secondary">
        <Lock className="size-3.5 shrink-0 text-fg-muted" aria-hidden />
        <span className="min-w-0 truncate">{children}</span>
      </p>
    </div>
  );
}

const DESC_MAX = 280;

/** Sık kullanılan konular — yalnızca hızlı doldurma önerisi; serbest yazım her zaman mümkün. */
const TOPIC_HINTS: Partial<Record<SubjectId, string[]>> = {
  mat: ["Türev", "İntegral", "Limit ve süreklilik", "Fonksiyonlar", "Problemler"],
  geo: ["Üçgenler", "Çember ve daire", "Analitik geometri", "Katı cisimler"],
  fiz: ["Elektrik", "Manyetizma", "Kuvvet ve hareket", "Dalgalar"],
  kim: ["Mol kavramı", "Asitler ve bazlar", "Kimyasal tepkimeler", "Organik kimya"],
  bio: ["Hücre", "Kalıtım", "Sinir sistemi", "Ekoloji"],
  tur: ["Paragraf", "Sözcükte anlam", "Cümlede anlam", "Dil bilgisi"],
  tar: ["Osmanlı kuruluş dönemi", "Kurtuluş Savaşı", "İnkılaplar"],
  cog: ["İklim tipleri", "Nüfus", "Harita bilgisi"],
};

export interface TaskFormProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Task | null;
  studentId: string;
  days: string[];
  defaultDay: string;
  mode?: "student" | "coach";
  /** Koçun düzenlemesinde: öğrenci ilerlemesini paylaşıyor mu. Kapalıysa form öğrencinin kaydına dair ipucu vermez. */
  progress?: boolean;
  /** Kayıttan sonra (ör. plan o güne geçsin). */
  onSaved?: (t: Task) => void;
  /** Bildirimdeki "Görevi aç" eylemi. */
  onOpenTask?: (id: string) => void;
}

export interface TaskFormHandle {
  /** Formu açar. Yeni görev için gün; düzenleme için görevin kendisi (gün görevden alınır). */
  open: (day: string, task?: Task | null) => void;
}

/**
 * Açık/kapalı durumunu kendi içinde tutan form (Faz 1.3, INP). Açmak için `handle.current.open(gün)`.
 * Böylece "Görev ekle"ye basınca yalnızca bu bileşen yeniden oluşturulur; çağıran ekran (ör. haftalık plan
 * panosu, yüzlerce öğe) yeniden oluşturulmaz. Davranış `TaskForm` ile aynıdır; tek fark açılışın bir React
 * geçişi olmasıdır (kapanış acildir: Escape, kaplama ve "Vazgeç" anında işler).
 */
export function TaskFormHost({ handle, ...props }: Omit<TaskFormProps, "open" | "onOpenChange" | "initial" | "defaultDay"> & { handle: Ref<TaskFormHandle> }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(props.days[0] ?? "");
  const [initial, setInitial] = useState<Task | null>(null);
  useImperativeHandle(
    handle,
    () => ({
      // Açılış bir React geçişidir: panel kesilebilir biçimde oluşturulur, ana iş parçacığı o sırada girişe
      // yanıt verir. Panelin ilk açılışı (kod ilk kez çalışır) yavaş cihazda en pahalı etkileşimdi.
      open: (d, task = null) => {
        startTransition(() => {
          setInitial(task);
          setDay(task?.date ?? d);
          setOpen(true);
        });
      },
    }),
    [],
  );
  return <TaskForm {...props} open={open} onOpenChange={setOpen} initial={initial} defaultDay={day} />;
}

export function TaskForm({ open, onOpenChange, initial, studentId, days, defaultDay, mode = "student", progress = true, onSaved, onOpenTask }: TaskFormProps) {
  const { state, dispatch, nextId } = useStore();
  const toast = useToast();
  const [day, setDay] = useState(defaultDay);
  const [subject, setSubject] = useState<SubjectId>("mat");
  const [type, setType] = useState<TaskType>("soru");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState("20");
  const [minutes, setMinutes] = useState("40");
  const [errors, setErrors] = useState<Errors>({});
  const refs = {
    topic: useRef<HTMLInputElement>(null),
    questions: useRef<HTMLInputElement>(null),
    minutes: useRef<HTMLInputElement>(null),
  };

  // Form her açılışta (ya da açıkken görev/gün değişince) sıfırlanır. Faz 1.3 (INP): bu, eskiden bir useEffect'teydi;
  // effect, pencere ilk çizildikten sonra ikinci bir tam oluşturma ve işleme turu tetikliyordu. React'in "önceki
  // değerle karşılaştırıp oluşturma sırasında güncelle" kalıbı aynı sonucu tek turda verir.
  const [synced, setSynced] = useState<{ open: boolean; initial?: Task | null; defaultDay: string }>(() => ({ open: false, initial, defaultDay }));
  if (synced.open !== open || synced.initial !== initial || synced.defaultDay !== defaultDay) {
    setSynced({ open, initial, defaultDay });
    if (open) {
      setDay(initial?.date ?? defaultDay);
      setSubject(initial?.subject === "genel" || !initial ? "mat" : initial.subject);
      setType(initial?.type ?? "soru");
      setTitle(initial?.title ?? "");
      setTopic(initial?.topic ?? "");
      setDescription(initial?.description ?? "");
      setQuestions(initial?.targetQuestions ? String(initial.targetQuestions) : "20");
      setMinutes(String(initial?.targetMinutes ?? 40));
      setErrors({});
    }
  }

  const types: TaskType[] = mode === "coach" || initial?.type === "deneme" ? ["soru", "konu", "tekrar", "deneme"] : ["soru", "konu", "tekrar"];
  const needsQuestions = type === "soru" || type === "deneme";
  const errorCount = (["topic", "questions", "minutes"] as const).filter((k) => errors[k]).length;
  // Koçun düzenlemesi: kilitler görevin depodaki şu anki hâlinden hesaplanır (form açıkken öğrenci işaretlemiş olabilir).
  const current = mode === "coach" && initial ? (state.tasks.find((t) => t.id === initial.id) ?? initial) : null;
  // İlerleme kapalıyken kilitli alanları tek tek göstermek öğrencinin kaydını ele verirdi: görev bütünüyle kilitlidir.
  const hidden = !!current && lockedForCoach(current, progress);
  const lock = current && !hidden ? lockedFields(current) : null;
  const lockWhy = current && (lock?.date || lock?.subject || lock?.type) ? (current.status !== "bekliyor" ? LOCK_TEXT.marked : LOCK_TEXT.result) : null;

  const submit = () => {
    if (hidden) return setErrors({ general: LOCK_TEXT.hidden });
    // Depo aynı kuralı uygular; önceden denetlenmezse "Görev eklendi" yazıp eklemeyebilirdi.
    if (mode === "student" && (!studentCanPlan(day) || (initial && !studentCanEdit(initial)))) return setErrors({ general: STUDENT_WEEK_TEXT });
    if (mode === "coach" && !current && !coachCanPlan(day)) return setErrors({ general: LOCK_TEXT.pastTarget });
    const e: Errors = {};
    const m = Number(minutes);
    const q = Number(questions);
    if (!topic.trim()) e.topic = "Konu adını yaz. Örn. “Türev — temel kurallar”.";
    else if (topic.trim().length > 80) e.topic = "Konu adı en fazla 80 karakter olabilir.";
    if (needsQuestions && (!Number.isInteger(q) || q < 1 || q > 300)) e.questions = "Soru sayısı 1 ile 300 arasında olmalı.";
    if (!Number.isInteger(m) || m < 5 || m > 600) e.minutes = "Süre 5 ile 600 dakika arasında olmalı.";
    // Koçun düzenlemesi öğrencinin kaydını (işaret, sonuç, süre, not) korumuyorsa kaydedilmez; neden alanın yanında yazar.
    const edit: CoachTaskEdit | null = current
      ? { date: day, subject, type, title: title.trim() || undefined, topic: topic.trim(), description: description.trim() || undefined, targetQuestions: needsQuestions ? q : undefined, targetMinutes: m }
      : null;
    if (current && edit && !e.topic && !e.questions && !e.minutes) {
      for (const c of coachEditConflicts(current, edit)) {
        if (c.field === "questions") e.questions = c.message;
        else if (c.field === "minutes") e.minutes = c.message;
        else e.general ??= c.message;
      }
    }
    setErrors(e);
    if (e.general) return;
    const first = (["topic", "questions", "minutes"] as const).find((k) => e[k]);
    if (first) {
      // İlk hatalı alana odaklan; hata metni aria-describedby ile okunur.
      requestAnimationFrame(() => refs[first].current?.focus());
      return;
    }
    const task: Task = {
      id: initial?.id ?? nextId("t"),
      studentId,
      date: day,
      subject,
      type,
      title: mode === "coach" ? title.trim() || undefined : initial?.title,
      topic: topic.trim(),
      description: description.trim() || undefined,
      targetQuestions: needsQuestions ? q : undefined,
      targetMinutes: m,
      status: initial?.status ?? "bekliyor",
      source: mode === "coach" ? "coach" : "self",
      draft: mode === "coach" ? (initial?.draft ?? true) : undefined,
      result: initial?.result,
      actualMinutes: initial?.actualMinutes,
      note: initial?.note,
    };
    // Faz 1.3 (INP): panel hemen kapanır (acil güncelleme, anında geri bildirim). Deponun güncellenmesi, sayfanın
    // yeni görevle yeniden oluşturulması ve bildirim aynı React geçişindedir: kesilebilir, arka planda oluşturulur.
    // Bildirim geçişin içindedir, çünkü "Görevi aç" düğmesi ancak görev depoda varken anlamlıdır.
    onOpenChange(false);
    startTransition(() => {
      // Koçun düzenlemesi yalnızca koçun alanlarını yazar; öğrencinin alanlarına depo dokunmaz (task-guard).
      if (current && edit) dispatch({ type: "task/coachEdit", id: current.id, edit });
      else dispatch({ type: "task/upsert", task });
      onSaved?.(task);
      toast({
        title: initial ? "Görev güncellendi" : mode === "coach" ? "Taslağa eklendi" : "Görev eklendi",
        description: `${formatWeekday(day)} · ${SUBJECTS[subject].name} · ${task.title ?? task.topic}${mode === "coach" && !initial ? " — öğrenci, “Ata” deyince görür" : ""}`,
        action: onOpenTask && mode === "student" ? { label: "Görevi aç", onClick: () => onOpenTask(task.id) } : undefined,
      });
    });
  };

  const hints = TOPIC_HINTS[subject] ?? [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        deferBody
        open={open}
        title={initial ? "Görevi düzenle" : mode === "coach" ? "Plana görev ekle" : "Görev ekle"}
        description={
          mode === "coach"
            ? initial && !initial.draft
              ? "Görev öğrenciye atanmış; kaydettiğin değişikliği planında hemen görür."
              : "Taslak olarak eklenir; öğrenci, planı atadığında görür."
            : "Kendi eklediğin görevleri bu hafta içinde düzenleyebilir ya da silebilirsin."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Vazgeç
            </Button>
            <Button onClick={submit}>{initial ? "Kaydet" : "Ekle"}</Button>
          </>
        }
      >
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(ev) => {
            ev.preventDefault();
            submit();
          }}
        >
          {initial?.review?.length ? (
            <Banner tone="warning" title="Dosyadan okunamayanlar">
              <ul className="list-disc pl-4">
                {initial.review.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              Alanları kontrol edip kaydedince görev atanabilir olur.
            </Banner>
          ) : null}
          {errors.general ? (
            <Banner tone="danger" title={initial ? "Değişiklik kaydedilmedi" : "Görev eklenmedi"}>
              {errors.general}
            </Banner>
          ) : null}
          {errorCount > 0 ? (
            <Banner tone="danger" title={errorCount === 1 ? "Bir alanı düzeltmen gerekiyor" : `${errorCount} alanı düzeltmen gerekiyor`}>
              Hatalı alanlar kırmızıyla işaretlendi.
            </Banner>
          ) : null}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
            {lock?.date ? (
              <LockedValue label="Gün">{`${formatWeekday(day)}, ${formatDayMonth(day)}`}</LockedValue>
            ) : (
              <Field label="Gün" required>
                {(a) => (
                  <Select
                    {...a}
                    value={day}
                    onValueChange={setDay}
                    options={days.map((d) => ({ value: d, label: `${formatWeekday(d)}, ${formatDayMonth(d)}` }))}
                  />
                )}
              </Field>
            )}
            {lock?.subject ? (
              <LockedValue label="Ders">{SUBJECTS[subject].name}</LockedValue>
            ) : (
              <Field label="Ders" required>
                {(a) => (
                  <Select
                    {...a}
                    value={subject}
                    onValueChange={(v) => setSubject(v as SubjectId)}
                    options={SUBJECT_ORDER.map((s) => ({ value: s, label: SUBJECTS[s].name, icon: <SubjectDot id={s} /> }))}
                  />
                )}
              </Field>
            )}
          </div>
          {lock?.type ? (
            <LockedValue label="Tür">{TASK_TYPES[type].label}</LockedValue>
          ) : (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg" id="task-type-label">
                Tür<span className="ml-0.5 text-danger" aria-hidden>*</span>
              </span>
              <Segmented<TaskType>
                label="Görev türü"
                value={type}
                onValueChange={setType}
                className="w-full [&>button]:flex-1"
                options={types.map((t) => ({ value: t, label: TASK_TYPES[t].short }))}
              />
            </div>
          )}
          {lockWhy ? (
            <p className={`-mt-2 flex items-start gap-1.5 ${TYPE.hint}`}>
              <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>{lockWhy}</span>
            </p>
          ) : null}
          {mode === "coach" ? (
            <Field label="Görev adı" optional hint="Boş bırakırsan öğrenci konu adını görür. Örn. “Karma tekrar testi”.">
              {(a) => <Input {...a} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />}
            </Field>
          ) : null}
          <Field label="Konu" required error={errors.topic}>
            {(a) => <Input {...a} ref={refs.topic} value={topic} maxLength={100} onChange={(e) => setTopic(e.target.value)} placeholder="Örn. Türev — temel kurallar" autoComplete="off" />}
          </Field>
          {hints.length ? (
            <div className="-mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={`${SUBJECTS[subject].name} için konu önerileri`}>
              <span className="text-xs text-fg-muted">Öneri:</span>
              {hints.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => {
                    setTopic(h);
                    setErrors((x) => ({ ...x, topic: undefined }));
                  }}
                  className="h-7 rounded-md border border-line bg-surface px-2 text-xs text-fg-secondary hover:bg-subtle hover:text-fg"
                >
                  {h}
                </button>
              ))}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            {needsQuestions ? (
              <Field label="Soru sayısı" required error={errors.questions} hint={lock?.questionsFloor != null && !errors.questions ? "Azaltılamaz; öğrenci sonuç girdi." : undefined}>
                {(a) => <Input {...a} ref={refs.questions} inputMode="numeric" value={questions} onChange={(e) => setQuestions(e.target.value.replace(/\D/g, "").slice(0, 3))} className="num" />}
              </Field>
            ) : null}
            {lock?.minutes ? (
              <div className={needsQuestions ? "" : "col-span-2"}>
                <LockedValue label="Süre (dk)">{minutes}</LockedValue>
                <p className={`mt-1.5 ${TYPE.hint}`}>{LOCK_TEXT.minutes}</p>
              </div>
            ) : (
              <Field label="Süre (dk)" required error={errors.minutes} className={needsQuestions ? "" : "col-span-2"}>
                {(a) => <Input {...a} ref={refs.minutes} inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))} className="num" />}
              </Field>
            )}
          </div>
          <Field label="Açıklama" optional hint={`${description.length}/${DESC_MAX} karakter. ${mode === "coach" ? "Öğrenci görev ayrıntısında görür." : "Kendine kısa bir hatırlatma."}`}>
            {(a) => <Textarea {...a} value={description} maxLength={DESC_MAX} onChange={(e) => setDescription(e.target.value)} placeholder={mode === "coach" ? "Örn. Kitabın 3. testinden başla." : "Örn. Okuldaki ödevle birlikte"} className="min-h-20" />}
          </Field>
          <button type="submit" className="sr-only">
            Gönder
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
