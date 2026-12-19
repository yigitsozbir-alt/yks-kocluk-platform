"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, Clock, KeyRound, Plus, X } from "lucide-react";
import { useStore } from "@/state/store";
import { SUBJECTS, SUBJECT_ORDER } from "@/data/subjects";
import { COACHES, ELIF } from "@/data/elif";
import { pickCoach } from "@/data/matching";
import type { SubjectId } from "@/data/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { RadioCards } from "@/components/ui/radio-cards";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { SubjectIcon } from "@/components/domain/subject";
import { cn } from "@/lib/cn";
import { TYPE } from "@/lib/typography";
import { formatDuration } from "@/lib/format";
import { getPendingMinor, setPendingInviteCode } from "@/lib/pending-entry";
import { PublicShell } from "@/components/public/public-shell";

const STEPS = ["Sınıf ve alan", "Hedef bölümler", "Haftalık süre", "Güçlü ve zayıf dersler", "Başlangıç planı", "Koçla çalışma"] as const;

/** Son adım: koçla nasıl başlanacağı. "ata": otomatik koç ataması (data/matching.ts). */
type CoachMode = "ata" | "kod" | "yok";
const GRADES = ["9", "10", "11", "12", "Mezun"].map((g) => ({ value: g, label: g === "Mezun" ? "Mezun" : `${g}. sınıf` }));
const FIELDS = [
  { value: "SAY", label: "Sayısal", description: "Matematik ve fen" },
  { value: "EA", label: "Eşit ağırlık", description: "Matematik ve Türkçe–sosyal" },
  { value: "SÖZ", label: "Sözel", description: "Türkçe ve sosyal bilimler" },
  { value: "DİL", label: "Yabancı dil", description: "YDT" },
];
const YEARS = ["2027", "2028", "2029"];
const HOURS = [
  { value: "8", label: "10 saatten az", description: "Okul yoğun, hafta sonu ağırlıklı" },
  { value: "15", label: "10–20 saat", description: "Hafta içi kısa, hafta sonu uzun" },
  { value: "25", label: "20–30 saat", description: "Her gün düzenli" },
  { value: "35", label: "30 saatten fazla", description: "Mezun veya yoğun dönem" },
];
const TARGET_SUGGESTIONS = ["Tıp Fakültesi", "Bilgisayar Mühendisliği", "Hukuk", "Psikoloji", "Diş Hekimliği", "Endüstri Mühendisliği", "İşletme", "Öğretmenlik"];
const MAX_TARGETS = 5;

type Level = "zayif" | "orta" | "guclu";
const FIELD_SUBJECTS: Record<string, SubjectId[]> = {
  SAY: ["mat", "geo", "fiz", "kim", "bio", "tur"],
  EA: ["mat", "geo", "tur", "tar", "cog"],
  SÖZ: ["tur", "tar", "cog", "mat"],
  DİL: ["tur", "mat", "tar"],
};

/**
 * Kural tabanlı başlangıç planı (yapay zekâ yok): haftalık süre derslere ağırlıkla dağıtılır.
 * Zayıf ders ×1,5, orta ×1, güçlü ×0,7; 15 dakikaya yuvarlanır. Ağırlıklar bir öneridir.
 */
function starterPlan(hours: number, subjects: SubjectId[], levels: Partial<Record<SubjectId, Level>>) {
  const w = (s: SubjectId) => (levels[s] === "zayif" ? 1.5 : levels[s] === "guclu" ? 0.7 : 1);
  const total = subjects.reduce((a, s) => a + w(s), 0) || 1;
  return subjects
    .map((s) => ({ id: s, minutes: Math.max(30, Math.round(((hours * 60 * w(s)) / total) / 15) * 15), level: levels[s] ?? "orta" }))
    .sort((a, b) => b.minutes - a.minutes);
}

export function Onboarding() {
  const router = useRouter();
  const toast = useToast();
  const { dispatch } = useStore();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [grade, setGrade] = useState("");
  const [year, setYear] = useState("2027");
  const [field, setField] = useState("");
  const [err1, setErr1] = useState<{ grade?: string; field?: string }>({});
  const [targets, setTargets] = useState<string[]>([]);
  const [targetText, setTargetText] = useState("");
  const [hours, setHours] = useState("");
  const [levels, setLevels] = useState<Partial<Record<SubjectId, Level>>>({});
  const [usePlan, setUsePlan] = useState(true);
  const [coachMode, setCoachMode] = useState<CoachMode>("yok");
  const [code, setCode] = useState("");
  const [assigned, setAssigned] = useState<{ coachId: string; minor: boolean } | null>(null);

  const subjects = useMemo(() => FIELD_SUBJECTS[field] ?? SUBJECT_ORDER.slice(0, 6), [field]);
  const plan = useMemo(() => starterPlan(Number(hours || 15), subjects, levels), [hours, subjects, levels]);

  const go = (n: number) => {
    setStep(n);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const finish = (withCode?: string) => {
    dispatch({
      type: "profile/patch",
      patch: {
        grade: grade || "12",
        field: field || "SAY",
        targetYear: Number(year),
        targets,
        weeklyHours: Number(hours || 15),
        strong: Object.entries(levels).filter(([, v]) => v === "guclu").map(([k]) => k),
        weak: Object.entries(levels).filter(([, v]) => v === "zayif").map(([k]) => k),
      },
    });
    if (withCode) {
      setPendingInviteCode(withCode);
      return router.push("/davet");
    }
    if (coachMode === "ata") {
      // Prototip: atama tarayıcıda yapılır; koça ya da veliye bildirim gitmez. Yaş bilinmiyorsa örnek öğrencininki.
      const coach = pickCoach();
      const minor = getPendingMinor() ?? ELIF.minor;
      dispatch({ type: "relationship/autoAssign", studentId: ELIF.id, studentFirstName: ELIF.name.split(" ")[0]!, coachId: coach.id, coachName: coach.name, minor });
      setAssigned({ coachId: coach.id, minor });
      requestAnimationFrame(() => headingRef.current?.focus());
      return;
    }
    toast({ title: "Profilin hazır", description: usePlan ? "Başlangıç planın bu haftaya eklendi (prototip: örnek plan gösterilir)." : "Planını kendin oluşturabilirsin.", tone: "success" });
    router.push("/ogrenci");
  };

  const addTarget = (t: string) => {
    const v = t.trim();
    if (!v || targets.includes(v) || targets.length >= MAX_TARGETS) return;
    setTargets((x) => [...x, v]);
    setTargetText("");
  };

  const optional = step > 0;
  const last = step === STEPS.length - 1;

  let body: ReactNode = null;
  if (step === 0)
    body = (
      <div className="space-y-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-fg">
            Sınıf<span className="ml-0.5 text-danger" aria-hidden>*</span>
          </legend>
          <RadioCards label="Sınıf" value={grade} onValueChange={(v) => { setGrade(v); setErr1((e) => ({ ...e, grade: undefined })); }} options={GRADES} compact columns="grid-cols-3 sm:grid-cols-5" />
          {err1.grade ? <p className="mt-1.5 text-sm text-danger" role="alert">{err1.grade}</p> : null}
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-fg">
            Hedef sınav yılı<span className="ml-0.5 text-danger" aria-hidden>*</span>
          </legend>
          <Segmented label="Hedef sınav yılı" value={year} onValueChange={setYear} options={YEARS.map((y) => ({ value: y, label: `${y} YKS` }))} />
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-fg">
            Alan<span className="ml-0.5 text-danger" aria-hidden>*</span>
          </legend>
          <RadioCards label="Alan" value={field} onValueChange={(v) => { setField(v); setErr1((e) => ({ ...e, field: undefined })); }} options={FIELDS} />
          {err1.field ? <p className="mt-1.5 text-sm text-danger" role="alert">{err1.field}</p> : null}
          <p className="mt-2 text-meta text-fg-muted">
            Yalnızca TYT’ye hazırlananlar için ayrı bir seçenek olup olmayacağı henüz belli değil. <OpenDecision code="J1" note="TYT_ONLY alan seçeneği belgelerde öneri olarak duruyor; tarih yok." />
          </p>
        </fieldset>
        <p className="text-meta text-fg-muted">
          Okulunu ve T.C. kimlik numaranı sormuyoruz. Şehrin isteğe bağlı olarak sorulup sorulmayacağı açık karar. <OpenDecision code="Q-13" note="Şehir/okul gibi demografik alanların toplanıp toplanmayacağı M4 öncesi kararlaştırılacak." />
        </p>
      </div>
    );
  else if (step === 1)
    body = (
      <div className="space-y-5">
        <Field label="Bölüm ekle" optional hint={`En fazla ${MAX_TARGETS} bölüm. Sonradan Akademik profil ekranından değiştirebilirsin.`}>
          {(a) => (
            <div className="flex gap-2">
              <Input
                {...a}
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTarget(targetText);
                  }
                }}
                placeholder="Örneğin Tıp Fakültesi"
                maxLength={60}
                disabled={targets.length >= MAX_TARGETS}
              />
              <Button type="button" variant="secondary" onClick={() => addTarget(targetText)} disabled={!targetText.trim() || targets.length >= MAX_TARGETS}>
                <Plus aria-hidden /> Ekle
              </Button>
            </div>
          )}
        </Field>
        {targets.length ? (
          <ul className="flex flex-wrap gap-2" aria-label="Seçilen bölümler">
            {targets.map((t) => (
              <li key={t} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface py-1 pl-3 pr-1 text-sm text-fg">
                {t}
                <button type="button" onClick={() => setTargets((x) => x.filter((y) => y !== t))} aria-label={`${t} bölümünü kaldır`} className="inline-flex size-7 items-center justify-center rounded-full text-fg-muted hover:bg-hover hover:text-fg">
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div>
          <p className="mb-2 text-sm text-fg-secondary">Sık seçilenler</p>
          <div className="flex flex-wrap gap-2">
            {TARGET_SUGGESTIONS.filter((s) => !targets.includes(s)).map((s) => (
              <button key={s} type="button" onClick={() => addTarget(s)} disabled={targets.length >= MAX_TARGETS} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-dashed border-line px-3 text-sm text-fg-secondary transition-colors hover:border-line-strong hover:text-fg disabled:opacity-50">
                <Plus className="size-3.5" aria-hidden /> {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  else if (step === 2)
    body = (
      <div className="space-y-4">
        <RadioCards label="Haftada ders dışında kaç saat çalışabilirsin?" value={hours} onValueChange={setHours} options={HOURS} />
        <p className="text-meta text-fg-muted">Bu bir tahmin; başlangıç planının yoğunluğunu ayarlamak için kullanılır. Planını her hafta değiştirebilirsin.</p>
      </div>
    );
  else if (step === 3)
    body = (
      <div className="space-y-1">
        {!field ? <Banner tone="info" className="mb-3">Alan seçmediğin için genel ders listesi gösteriliyor.</Banner> : null}
        <ul className="divide-y divide-line-subtle rounded-lg border border-line-subtle bg-surface">
          {subjects.map((s) => (
            <li key={s} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-2.5 text-sm font-medium text-fg">
                <SubjectIcon id={s} size="sm" />
                {SUBJECTS[s].name}
              </span>
              <Segmented
                size="sm"
                label={`${SUBJECTS[s].name} için öz değerlendirme`}
                value={levels[s] ?? "orta"}
                onValueChange={(v) => setLevels((l) => ({ ...l, [s]: v }))}
                options={[
                  { value: "zayif", label: "Zayıf" },
                  { value: "orta", label: "Orta" },
                  { value: "guclu", label: "Güçlü" },
                ]}
              />
            </li>
          ))}
        </ul>
        <p className="pt-2 text-meta text-fg-muted">Öz değerlendirme yalnızca senin içindir; bir koçla çalışırsan bunu ancak Temel profil paylaşımıyla görür.</p>
      </div>
    );
  else if (step === 4)
    body = (
      <div className="space-y-5">
        <Card>
          <CardBody className="pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-fg">Haftalık dağılım önerisi</h3>
              <span className="text-sm text-fg-secondary">Toplam {formatDuration(plan.reduce((a, p) => a + p.minutes, 0))}</span>
            </div>
            <ul className="mt-4 space-y-3">
              {plan.map((p) => {
                const max = plan[0]?.minutes ?? 1;
                return (
                  <li key={p.id} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-fg">
                      <SubjectIcon id={p.id} size="sm" />
                      <span className="truncate">{SUBJECTS[p.id].name}</span>
                    </span>
                    <ProgressBar value={p.minutes} max={max} label={`${SUBJECTS[p.id].name} haftalık süre`} valueText={formatDuration(p.minutes)} tone={p.level === "zayif" ? "warning" : "primary"} />
                    <span className="w-16 text-right tabular-nums text-fg-secondary">{formatDuration(p.minutes)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-meta text-fg-muted">Kural tabanlı: zayıf işaretlediğin derslere daha fazla süre ayrılır. Yapay zekâ kullanılmaz. Ağırlıklar bir öneridir.</p>
          </CardBody>
        </Card>
        <RadioCards
          label="Başlangıç planı"
          value={usePlan ? "evet" : "hayir"}
          onValueChange={(v) => setUsePlan(v === "evet")}
          options={[
            { value: "evet", label: "Bu dağılımla başla", description: "Bu haftaya örnek görevler eklenir; hepsini düzenleyebilirsin." },
            { value: "hayir", label: "Boş planla başla", description: "Görevleri kendin eklersin." },
          ]}
        />
      </div>
    );
  else
    body = (
      <div className="space-y-5">
        <RadioCards
          label="Koçla çalışma"
          columns="grid-cols-1"
          value={coachMode}
          onValueChange={setCoachMode}
          options={[
            { value: "ata", label: "Bana koç atansın", description: "Kişisel Koçluk: öğrenci arayan koçlardan biri sana atanır." },
            { value: "kod", label: "Koç kodum var", description: "Koçunun verdiği bağlantı kodunu girersin." },
            { value: "yok", label: "Şimdilik tek başıma", description: "Uygulamanın tamamını kendin kullanırsın. Koçu sonra Koçlarım sayfasından da isteyebilirsin." },
          ]}
        />
        {coachMode === "kod" ? (
          <>
            <Field label="Bağlantı kodu" optional hint="Prototip: K7QM-4XPT-29">
              {(a) => <Input {...a} value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XX" autoComplete="off" spellCheck={false} className="font-mono uppercase tracking-wider" />}
            </Field>
            <p className="text-meta text-fg-muted">Kabul etmeden önce neleri paylaşacağını sen seçersin.</p>
          </>
        ) : null}
        {coachMode === "ata" ? (
          <Banner tone="info" title="Koçun nasıl seçilir?">
            “Öğrenci arıyorum” seçeneğini açan koçlar arasından, şu an en az öğrencisi olan koç sana atanır. 18 yaşından küçüksen koçluk, velin onay verince başlar. Koçun başta planını, ilerlemeni, denemelerini ve mesajlarını görür; gün sonu notların kapalı kalır.
          </Banner>
        ) : null}
      </div>
    );

  const next = () => {
    if (step === 0) {
      const e: typeof err1 = {};
      if (!grade) e.grade = "Sınıfını seç.";
      if (!field) e.field = "Alanını seç.";
      setErr1(e);
      if (Object.keys(e).length) {
        const group = e.grade ? "Sınıf" : "Alan";
        requestAnimationFrame(() => document.querySelector<HTMLElement>(`[role="radiogroup"][aria-label="${group}"] [role="radio"]`)?.focus());
        return;
      }
    }
    if (last) return finish(coachMode === "kod" && code.trim() ? code.trim() : undefined);
    go(step + 1);
  };

  if (assigned) {
    const c = COACHES[assigned.coachId];
    return (
      <PublicShell minimal signedIn>
        <div className="px-4 py-8 sm:py-12">
          <div className="mx-auto w-full max-w-xl" data-coach-assigned="">
            <h1 ref={headingRef} tabIndex={-1} className={cn(TYPE.authTitle, "outline-none")}>
              Koçun atandı
            </h1>
            <p className="mt-2 text-body text-fg-secondary">Öğrenci arayan koçlar arasından, şu an en az öğrencisi olan koç seçildi.</p>
            <Card className="mt-8">
              <CardBody className="flex items-start gap-3 pt-5">
                <Avatar name={c?.name ?? "Koç"} size="lg" tone="coach" />
                <div className="min-w-0">
                  <p className="text-base font-semibold text-fg">{c?.name}</p>
                  <p className="text-meta text-fg-muted">{c?.title}</p>
                  <div className="mt-2">
                    {assigned.minor ? (
                      <Badge tone="warning" size="sm" icon={<Clock />}>
                        Veli onayı bekliyor
                      </Badge>
                    ) : (
                      <Badge tone="success" size="sm" icon={<Check />}>
                        Etkin
                      </Badge>
                    )}
                  </div>
                </div>
              </CardBody>
            </Card>
            <ul className="mt-6 list-disc space-y-2 pl-5 text-body text-fg-secondary">
              {assigned.minor ? <li>18 yaşından küçük olduğun için koçluk, velin onay verince başlar.</li> : null}
              <li>Koçun başta planını, ilerlemeni, denemelerini ve mesajlarını görür. Gün sonu notların kapalı kalır; paylaşımı Koçlarım sayfasından değiştirebilirsin.</li>
            </ul>
            <p className="mt-4 text-meta text-fg-muted">Prototip: atama örnektir; koça ve veline gerçek bir bildirim gitmez.</p>
            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line-subtle pt-6 sm:flex-row sm:justify-end">
              {/* Telefonda birincil eylem 44 px (h-control-lg); iki düğme aynı yükseklikte kalsın diye ikisi de lg. */}
              <Button asChild size="lg" variant="secondary">
                <Link href="/ogrenci/koclarim">Koçlarım’ı aç</Link>
              </Button>
              <Button asChild size="lg">
                <Link href="/ogrenci">Bugün ekranına git</Link>
              </Button>
            </div>
          </div>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell minimal signedIn>
      <div className="px-4 py-8 sm:py-12">
        <div className="mx-auto grid w-full max-w-4xl gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Kurulum adımları" className="hidden lg:block">
            <ol className="space-y-1">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <span
                    aria-current={i === step ? "step" : undefined}
                    className={cn("flex items-center gap-3 rounded-md px-2 py-2 text-sm", i === step ? "bg-subtle font-medium text-fg" : i < step ? "text-fg-secondary" : "text-fg-muted")}
                  >
                    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums", i < step ? "border-primary bg-primary text-on-primary" : i === step ? "border-primary text-primary" : "border-line")}>
                      {i < step ? <Check className="size-3.5" aria-hidden /> : i + 1}
                    </span>
                    {s}
                    {i < step ? <span className="sr-only"> (tamamlandı)</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0">
            <div className="mb-6">
              <p className="text-sm text-fg-secondary">
                Adım {step + 1} / {STEPS.length}
                {optional ? " · isteğe bağlı" : " · zorunlu"}
              </p>
              <ProgressBar className="mt-2" value={step + 1} max={STEPS.length} label="Kurulum ilerlemesi" valueText={`${STEPS.length} adımdan ${step + 1}.`} />
            </div>
            <h1 ref={headingRef} tabIndex={-1} className={cn(TYPE.authTitle, "outline-none")}>
              {step === 0 ? "Seni biraz tanıyalım" : STEPS[step]}
            </h1>
            <p className="mt-2 text-body text-fg-secondary">
              {step === 0
                ? "Bu üç bilgi planını ve deneme hesaplarını doğru kurmamız için gerekli."
                : step === 4
                  ? "Verdiğin bilgilere göre hazırlanan ilk hafta önerisi."
                  : "Bu adımı atlayabilir, sonra profilinden tamamlayabilirsin."}
            </p>

            <div className="mt-8">{body}</div>

            <div className="mt-10 flex flex-col-reverse gap-3 border-t border-line-subtle pt-6 sm:flex-row sm:items-center">
              {step > 0 ? (
                <Button size="lg" variant="ghost" onClick={() => go(step - 1)} className="sm:mr-auto">
                  <ArrowLeft aria-hidden /> Geri
                </Button>
              ) : (
                <span className="sm:mr-auto" />
              )}
              {optional && !last ? (
                <Button size="lg" variant="secondary" onClick={() => go(step + 1)}>
                  Atla
                </Button>
              ) : null}
              {/* Telefonda birincil eylem 44 px (h-control-lg); satır aynı yükseklikte kalsın diye Geri ve Atla da lg. */}
              <Button size="lg" onClick={next}>
                {last && coachMode === "kod" && code.trim() ? (
                  <>
                    <KeyRound aria-hidden /> Kodu kullan ve bitir
                  </>
                ) : last ? (
                  "Kurulumu bitir"
                ) : (
                  "Devam et"
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
