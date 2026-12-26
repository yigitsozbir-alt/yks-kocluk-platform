"use client";

import { useState, type KeyboardEvent } from "react";
import { Info, Plus, X } from "lucide-react";
import { useStore, type AcademicProfile } from "@/state/store";
import { activeCoaching } from "@/state/access";
import { SUBJECTS, SUBJECT_ORDER } from "@/data/subjects";
import type { SubjectId } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ALT_EYLEM, useToast } from "@/components/ui/toast";
import { SubjectIcon } from "@/components/domain/subject";
import { OpenDecision } from "@/components/domain/open-decision";
import { cn } from "@/lib/cn";

const GRADES = ["9", "10", "11", "12", "Mezun"].map((g) => ({ value: g, label: g === "Mezun" ? "Mezun" : `${g}. sınıf` }));
const FIELDS = [
  { value: "SAY", label: "Sayısal" },
  { value: "EA", label: "Eşit ağırlık" },
  { value: "SÖZ", label: "Sözel" },
  { value: "DİL", label: "Yabancı dil" },
];
const YEARS = [2027, 2028, 2029].map((y) => ({ value: String(y), label: `${y} YKS` }));
const MAX_TARGETS = 5;

type Errors = Partial<Record<"weeklyHours" | "targets", string>>;

function validate(p: AcademicProfile): Errors {
  const e: Errors = {};
  if (!Number.isFinite(p.weeklyHours) || p.weeklyHours < 1 || p.weeklyHours > 80) e.weeklyHours = "1 ile 80 saat arasında bir değer gir.";
  if (p.targets.length === 0) e.targets = "En az bir hedef ekle.";
  return e;
}

export function ProfileView() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [draft, setDraft] = useState<AcademicProfile>(state.profile);
  const [hoursText, setHoursText] = useState(String(state.profile.weeklyHours));
  const [newTarget, setNewTarget] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const dirty = JSON.stringify(draft) !== JSON.stringify(state.profile) || hoursText !== String(state.profile.weeklyHours);

  const set = <K extends keyof AcademicProfile>(k: K, v: AcademicProfile[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const addTarget = () => {
    const v = newTarget.trim();
    if (!v || draft.targets.length >= MAX_TARGETS) return;
    if (draft.targets.some((t) => t.toLocaleLowerCase("tr-TR") === v.toLocaleLowerCase("tr-TR"))) {
      setNewTarget("");
      return;
    }
    set("targets", [...draft.targets, v.slice(0, 60)]);
    setNewTarget("");
    setErrors((e) => ({ ...e, targets: undefined }));
  };
  const onTargetKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTarget();
    }
  };

  const toggleSubject = (list: "strong" | "weak", id: SubjectId) => {
    const other = list === "strong" ? "weak" : "strong";
    setDraft((d) => {
      const has = d[list].includes(id);
      return { ...d, [list]: has ? d[list].filter((x) => x !== id) : [...d[list], id], [other]: d[other].filter((x) => x !== id) };
    });
  };

  const save = () => {
    const next = { ...draft, weeklyHours: Number(hoursText.replace(",", ".")) };
    const e = validate(next);
    setErrors(e);
    if (Object.keys(e).length) {
      toast({ title: "Kaydedilemedi", description: "İşaretli alanları düzelt.", tone: "danger" });
      return;
    }
    dispatch({ type: "profile/patch", patch: next });
    setDraft(next);
    toast({ title: "Akademik profil güncellendi", tone: "success" });
  };

  const reset = () => {
    setDraft(state.profile);
    setHoursText(String(state.profile.weeklyHours));
    setErrors({});
  };

  return (
    <div className="mx-auto max-w-2xl pb-24 md:pb-0">
      <PageHeader title="Akademik profil" description="Planının ve koçunun önerilerinin temeli. İstediğin zaman değiştirebilirsin." back={{ href: "/ogrenci/daha-fazla", label: "Daha fazla", mobileOnly: true }} />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-5"
      >
        <Card>
          <CardHeader title="Sınav bilgileri" />
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Field label="Sınıf">{(a) => <Select {...a} value={draft.grade} onValueChange={(v) => set("grade", v)} options={GRADES} />}</Field>
            <Field label="Alan">{(a) => <Select {...a} value={draft.field} onValueChange={(v) => set("field", v)} options={FIELDS} />}</Field>
            <Field label="Hedef sınav">{(a) => <Select {...a} value={String(draft.targetYear)} onValueChange={(v) => set("targetYear", Number(v))} options={YEARS} />}</Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Hedeflerin" description={`Hedef bölüm veya üniversite; en fazla ${MAX_TARGETS}.`} />
          <CardBody className="space-y-3">
            <ul className="flex flex-wrap gap-2" aria-label="Hedefler">
              {draft.targets.map((t) => (
                <li key={t} className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-subtle pl-3 pr-1 text-sm text-fg">
                  {t}
                  <button type="button" onClick={() => set("targets", draft.targets.filter((x) => x !== t))} className="inline-flex size-6 items-center justify-center rounded-full text-fg-muted hover:bg-hover hover:text-fg" aria-label={`${t} hedefini kaldır`}>
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
              {draft.targets.length === 0 ? <li className="text-sm text-fg-muted">Henüz hedef yok.</li> : null}
            </ul>
            <Field label="Yeni hedef" error={errors.targets} hint={draft.targets.length >= MAX_TARGETS ? "En fazla 5 hedef ekleyebilirsin." : "Enter ile ekle."}>
              {(a) => (
                <div className="flex gap-2">
                  <Input {...a} value={newTarget} onChange={(e) => setNewTarget(e.target.value)} onKeyDown={onTargetKey} placeholder="Örn. Eczacılık" maxLength={60} disabled={draft.targets.length >= MAX_TARGETS} />
                  <Button type="button" variant="secondary" onClick={addTarget} disabled={!newTarget.trim() || draft.targets.length >= MAX_TARGETS}>
                    <Plus aria-hidden /> Ekle
                  </Button>
                </div>
              )}
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Çalışma ritmi" />
          <CardBody>
            <Field label="Haftalık çalışma hedefi" error={errors.weeklyHours} hint="Saat cinsinden; planındaki görev sürelerinin toplamıyla karşılaştırılır.">
              {(a) => (
                <div className="flex max-w-48 items-center gap-2">
                  <Input {...a} inputMode="numeric" value={hoursText} onChange={(e) => setHoursText(e.target.value.replace(/[^\d]/g, "").slice(0, 2))} className="num" />
                  <span className="text-sm text-fg-muted">saat</span>
                </div>
              )}
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Dersler" description="Bir ders aynı anda yalnızca bir listede olabilir." />
          <CardBody className="space-y-5">
            <SubjectPicker label="Güçlü olduğun dersler" selected={draft.strong} onToggle={(id) => toggleSubject("strong", id)} />
            <SubjectPicker label="Geliştirmek istediğin dersler" selected={draft.weak} onToggle={(id) => toggleSubject("weak", id)} />
          </CardBody>
        </Card>

        <p className="flex items-start gap-2 text-meta leading-relaxed text-fg-muted">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Sınıf, alan, hedefler ve hedef yıl{activeCoaching(state, "elif") ? " koçunla" : ", bir koçla çalıştığında"} “Temel profil” kapsamında paylaşılır. Kayıtta doğum ayın ve yılın sorulur; doğum günün ve şehrin sorulmaz. <OpenDecision code="Q-13 · Q-17" note="Şehir ve doğum tarihinin (yaş doğrulaması için) toplanıp toplanmayacağı açık karardır." />
          </span>
        </p>

        <div {...ALT_EYLEM} className={cn("flex items-center justify-end gap-2", "max-md:fixed max-md:inset-x-0 max-md:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-md:z-20 max-md:border-t max-md:border-line-subtle max-md:bg-chrome max-md:px-4 max-md:py-3 max-md:backdrop-blur-md")}>
          {dirty ? <span className="mr-auto text-meta text-fg-muted" aria-live="polite">Kaydedilmemiş değişiklik var</span> : null}
          <Button type="button" variant="ghost" onClick={reset} disabled={!dirty}>
            Geri al
          </Button>
          <Button type="submit" disabled={!dirty}>
            Kaydet
          </Button>
        </div>
      </form>
    </div>
  );
}

function SubjectPicker({ label, selected, onToggle }: { label: string; selected: string[]; onToggle: (id: SubjectId) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-fg">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {SUBJECT_ORDER.map((id) => {
          const on = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(id)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
                on ? "border-primary bg-primary-subtle font-medium text-fg" : "border-line bg-surface text-fg-secondary hover:bg-subtle",
              )}
            >
              <SubjectIcon id={id} size="sm" />
              {SUBJECTS[id].name}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
