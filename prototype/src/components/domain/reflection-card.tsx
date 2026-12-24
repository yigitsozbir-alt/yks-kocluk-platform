"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, Hourglass, MoonStar, Pencil } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { DEMO_STUDENT, coachAccess } from "@/state/access";
import { useStore } from "@/state/store";
import { useToast } from "@/components/ui/toast";
import type { Reflection } from "@/data/types";
import { cn } from "@/lib/cn";
import { DEMO_TODAY } from "@/lib/dates";

const ENERGY: { v: Reflection["energy"]; label: string }[] = [
  { v: 1, label: "Çok düşük" },
  { v: 2, label: "Düşük" },
  { v: 3, label: "Orta" },
  { v: 4, label: "İyi" },
  { v: 5, label: "Çok iyi" },
];

/** Gün sonu yansıması (PRD J8 §3). İsteğe bağlı; not varsayılan olarak yalnızca öğrenciye görünür. */
export function ReflectionCard() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const saved = state.reflections.find((r) => r.date === DEMO_TODAY);
  const coach = coachAccess(state, DEMO_STUDENT.id, "reflections.read");
  const [editing, setEditing] = useState(!saved);
  const [energy, setEnergy] = useState<Reflection["energy"] | null>(saved?.energy ?? null);
  const [note, setNote] = useState(saved?.note ?? "");
  const [error, setError] = useState<string | null>(null);

  const share =
    coach.ok
      ? { icon: <Eye className="size-3.5" aria-hidden />, text: "Koçun görüyor" }
      : coach.reason === "scope_pending"
        ? { icon: <Hourglass className="size-3.5" aria-hidden />, text: "Paylaşım veli onayı bekliyor — şimdilik yalnızca sen görürsün" }
        : { icon: <EyeOff className="size-3.5" aria-hidden />, text: "Yalnızca sen görürsün" };

  const save = () => {
    if (!energy) {
      setError("Kaydetmek için bugünkü enerjini seç.");
      return;
    }
    dispatch({ type: "reflection/save", reflection: { date: DEMO_TODAY, energy, note: note.trim(), savedAt: new Date().toISOString() } });
    setEditing(false);
    setError(null);
    toast({ title: "Gün sonu notun kaydedildi", description: share.text });
  };

  return (
    <Card>
      <CardHeader
        icon={<MoonStar />}
        title="Gün sonu"
        description="İsteğe bağlı · iki dakikanı alır"
        action={
          !editing && saved ? (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil aria-hidden /> Düzenle
            </Button>
          ) : null
        }
      />
      <CardBody className="flex flex-col gap-4">
        {!editing && saved ? (
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-fg">
              Enerjin: <span className="font-semibold">{ENERGY.find((e) => e.v === saved.energy)?.label}</span> <span className="num text-fg-muted">({saved.energy}/5)</span>
            </p>
            {saved.note ? <p className="rounded-lg bg-subtle px-3 py-2 text-fg-secondary">{saved.note}</p> : null}
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <span id="energy-label" className="text-sm font-medium text-fg">
                Bugün çalışma enerjin nasıldı?
              </span>
              <RadioGroup.Root
                aria-labelledby="energy-label"
                aria-describedby={error ? "energy-err" : undefined}
                value={energy ? String(energy) : ""}
                onValueChange={(v) => {
                  setEnergy(Number(v) as Reflection["energy"]);
                  setError(null);
                }}
                className="grid grid-cols-5 gap-1.5"
              >
                {ENERGY.map((e) => (
                  <RadioGroup.Item
                    key={e.v}
                    value={String(e.v)}
                    aria-label={`${e.v} — ${e.label}`}
                    className={cn(
                      "flex h-14 flex-col items-center justify-center gap-0.5 rounded-lg border border-line bg-surface transition-colors hover:bg-subtle",
                      "data-[state=checked]:border-primary data-[state=checked]:bg-primary-subtle",
                    )}
                  >
                    <span className="num text-base font-semibold text-fg">{e.v}</span>
                    <span className="text-micro leading-none text-fg-muted">{e.label}</span>
                  </RadioGroup.Item>
                ))}
              </RadioGroup.Root>
              {error ? (
                <p id="energy-err" className="text-meta text-danger">
                  {error}
                </p>
              ) : null}
            </div>
            <Field label="Kısa not" optional hint="Sağlıkla ilgili bilgi (hastalık, ilaç, uyku sorunu vb.) paylaşma. Böyle bir konu varsa güvendiğin bir yetişkinle konuş.">
              {(a) => <Textarea {...a} value={note} maxLength={280} onChange={(e) => setNote(e.target.value)} placeholder="Bugün neler iyi gitti, ne zorladı?" />}
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-meta text-fg-muted">
                {share.icon} {share.text}
              </span>
              <div className="flex gap-2">
                {saved ? (
                  <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                    Vazgeç
                  </Button>
                ) : null}
                <Button size="sm" onClick={save}>
                  Kaydet
                </Button>
              </div>
            </div>
          </>
        )}
        {!editing ? (
          <p className="inline-flex flex-wrap items-center gap-1.5 text-meta text-fg-muted">
            {share.icon} {share.text} ·{" "}
            <Link href="/ogrenci/gizlilik" className="text-link underline underline-offset-2 hover:decoration-2">
              Paylaşımı yönet
            </Link>
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
