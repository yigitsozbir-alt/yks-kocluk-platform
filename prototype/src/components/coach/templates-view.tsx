"use client";

import { useState } from "react";
import { Copy, LayoutTemplate, Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/state/store";
import { SUBJECTS, SUBJECT_ORDER, TASK_TYPES } from "@/data/subjects";
import type { SubjectId, TaskType, Template, TemplateTask } from "@/data/types";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { SubjectIcon } from "@/components/domain/subject";
import { formatDayMonth, formatDuration } from "@/lib/format";

const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const DAY_OPTIONS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"].map((l, i) => ({ value: String(i), label: l }));
const SUBJECT_OPTIONS = SUBJECT_ORDER.map((id) => ({ value: id, label: SUBJECTS[id].name }));
const TYPE_OPTIONS = (Object.keys(TASK_TYPES) as TaskType[]).filter((t) => t !== "deneme").map((t) => ({ value: t, label: TASK_TYPES[t].label }));

type Owner = "all" | "coach" | "org";

export function TemplatesView({ owner = "coach" }: { owner?: "coach" | "org" }) {
  const { state, dispatch, nextId } = useStore();
  const toast = useToast();
  const [filter, setFilter] = useState<Owner>("all");
  const [editing, setEditing] = useState<Template | null>(null);
  const [deleting, setDeleting] = useState<Template | null>(null);
  const list = state.templates.filter((t) => filter === "all" || t.owner === filter).filter((t) => owner === "coach" || t.owner === "org");
  const canEdit = (t: Template) => t.owner === owner;

  const blank = (): Template => ({ id: nextId("tpl"), name: "", description: "", owner, audience: "", tasks: [], updatedAt: new Date().toISOString(), shared: owner === "org" });

  return (
    <div>
      <PageHeader
        title={owner === "coach" ? "Şablonlar" : "Şablon kütüphanesi"}
        description={owner === "coach" ? "Sık kullandığın haftalık planları şablon olarak sakla; öğrenci planına tek adımda uygula." : "Kurumdaki tüm koçların kullanabileceği ortak şablonlar."}
        actions={
          <Button onClick={() => setEditing(blank())}>
            <Plus aria-hidden /> Yeni şablon
          </Button>
        }
      />
      {owner === "coach" ? (
        <Segmented
          label="Şablon kaynağı"
          value={filter}
          onValueChange={setFilter}
          className="mb-4"
          options={[
            { value: "all", label: "Tümü" },
            { value: "coach", label: "Benim" },
            { value: "org", label: "Kurum" },
          ]}
        />
      ) : null}

      {list.length === 0 ? (
        <div className="rounded-card border border-dashed border-line">
          <EmptyState icon={<LayoutTemplate />} title="Henüz şablon yok" description="İlk şablonunu oluştur; sonra herhangi bir öğrencinin planına uygulayabilirsin." action={<Button onClick={() => setEditing(blank())}>Yeni şablon</Button>} />
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => {
            const minutes = t.tasks.reduce((s, x) => s + x.targetMinutes, 0);
            return (
              <li key={t.id} className="flex flex-col rounded-card border border-line-subtle bg-surface p-4 shadow-card">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold text-fg">{t.name}</h2>
                    <p className="text-meta text-fg-muted">{t.audience}</p>
                  </div>
                  <Badge tone={t.owner === "org" ? "org" : "coach"} size="sm">
                    {t.owner === "org" ? "Kurum" : "Benim"}
                  </Badge>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-fg-secondary">{t.description}</p>
                <ol className="mt-4 grid grid-cols-7 gap-1" aria-label="Günlere göre görev dağılımı">
                  {DAY_SHORT.map((d, i) => {
                    const dayTasks = t.tasks.filter((x) => x.day === i);
                    return (
                      <li key={d} className="flex flex-col items-center gap-1">
                        <span className="text-caption text-fg-muted">{d}</span>
                        <span role="img" className="flex min-h-10 flex-col items-center gap-0.5" aria-label={`${d}: ${dayTasks.length} görev${dayTasks.length ? ` (${dayTasks.map((x) => SUBJECTS[x.subject].name).join(", ")})` : ""}`}>
                          {dayTasks.slice(0, 3).map((x, k) => (
                            <SubjectIcon key={k} id={x.subject} size="sm" />
                          ))}
                          {dayTasks.length > 3 ? <span className="num text-caption text-fg-muted">+{dayTasks.length - 3}</span> : null}
                          {dayTasks.length === 0 ? <span className="text-caption text-fg-muted">—</span> : null}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <p className="num mt-3 text-meta text-fg-muted">
                  {t.tasks.length} görev · {formatDuration(minutes)} · güncelleme {formatDayMonth(t.updatedAt)}
                </p>
                <div className="mt-3 flex gap-1 border-t border-line-subtle pt-3">
                  {canEdit(t) ? (
                    <>
                      <Button size="sm" variant="secondary" onClick={() => setEditing(t)}>
                        <Pencil aria-hidden /> Düzenle
                      </Button>
                      <IconButton label={`${t.name} şablonunu sil`} icon={<Trash2 />} className="ml-auto" onClick={() => setDeleting(t)} />
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        dispatch({ type: "template/upsert", template: { ...t, id: nextId("tpl"), owner: "coach", name: `${t.name} (kopya)`, updatedAt: new Date().toISOString() } });
                        toast({ title: "Şablon kopyalandı", description: "Kopyayı istediğin gibi düzenleyebilirsin.", tone: "success" });
                      }}
                    >
                      <Copy aria-hidden /> Kopyala ve düzenle
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <TemplateEditor
        template={editing}
        onClose={() => setEditing(null)}
        onSave={(tpl) => {
          const exists = state.templates.some((x) => x.id === tpl.id);
          dispatch({ type: "template/upsert", template: { ...tpl, updatedAt: new Date().toISOString() } });
          setEditing(null);
          toast({ title: exists ? "Şablon güncellendi" : "Şablon oluşturuldu", tone: "success" });
        }}
      />

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent
          size="sm"
          title="Şablonu sil"
          description={`“${deleting?.name}” silinecek. Daha önce bu şablonla atanmış görevler etkilenmez.`}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary">Vazgeç</Button>
              </DialogClose>
              <Button
                variant="danger"
                onClick={() => {
                  if (!deleting) return;
                  const removed = deleting;
                  dispatch({ type: "template/delete", id: removed.id });
                  setDeleting(null);
                  toast({ title: "Şablon silindi", action: { label: "Geri al", onClick: () => dispatch({ type: "template/upsert", template: removed }) } });
                }}
              >
                Sil
              </Button>
            </>
          }
        />
      </Dialog>
    </div>
  );
}

type RowErr = { topic?: string; minutes?: string };

function TemplateEditor({ template, onClose, onSave }: { template: Template | null; onClose: () => void; onSave: (t: Template) => void }) {
  return (
    <Sheet open={!!template} onOpenChange={(o) => !o && onClose()}>
      {template ? <EditorBody key={template.id} template={template} onSave={onSave} onCancel={onClose} /> : null}
    </Sheet>
  );
}

function EditorBody({ template, onSave, onCancel }: { template: Template; onSave: (t: Template) => void; onCancel: () => void }) {
  const [name, setName] = useState(template.name);
  const [audience, setAudience] = useState(template.audience);
  const [description, setDescription] = useState(template.description);
  const [tasks, setTasks] = useState<TemplateTask[]>(template.tasks);
  const [errors, setErrors] = useState<{ name?: string; tasks?: string; rows?: Record<number, RowErr> }>({});
  const isNew = !template.name;

  const update = (i: number, patch: Partial<TemplateTask>) => setTasks((ts) => ts.map((t, k) => (k === i ? { ...t, ...patch } : t)));

  const submit = () => {
    const rows: Record<number, RowErr> = {};
    tasks.forEach((t, i) => {
      const e: RowErr = {};
      if (!t.topic.trim()) e.topic = "Konu gerekli.";
      if (!(t.targetMinutes >= 5 && t.targetMinutes <= 600)) e.minutes = "5–600 dk.";
      if (Object.keys(e).length) rows[i] = e;
    });
    const errs = { name: name.trim() ? undefined : "Şablon adı gerekli.", tasks: tasks.length ? undefined : "En az bir görev ekle.", rows };
    setErrors(errs);
    if (errs.name || errs.tasks || Object.keys(rows).length) return;
    onSave({ ...template, name: name.trim(), audience: audience.trim(), description: description.trim(), tasks: [...tasks].sort((a, b) => a.day - b.day) });
  };

  return (
    <SheetContent
      title={isNew ? "Yeni şablon" : "Şablonu düzenle"}
      description="Gün, ders, tür, konu ve süre. Şablon uygulanırken görevler seçilen haftanın günlerine yerleşir."
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            Vazgeç
          </Button>
          <Button onClick={submit}>Kaydet</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Şablon adı" required error={errors.name}>
          {(a) => <Input {...a} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Örn. AYT fen yoğun hafta" />}
        </Field>
        <Field label="Hedef kitle" optional>
          {(a) => <Input {...a} value={audience} maxLength={60} onChange={(e) => setAudience(e.target.value)} placeholder="Örn. 12. sınıf · Sayısal" />}
        </Field>
        <Field label="Açıklama" optional>
          {(a) => <Textarea {...a} value={description} maxLength={240} onChange={(e) => setDescription(e.target.value)} className="min-h-16" />}
        </Field>

        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-fg">Görevler ({tasks.length})</legend>
          {errors.tasks ? (
            <p className="text-meta text-danger" role="alert">
              {errors.tasks}
            </p>
          ) : null}
          {tasks.map((t, i) => {
            const re = errors.rows?.[i];
            return (
              <div key={i} className="rounded-lg border border-line-subtle p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-fg-muted">Görev {i + 1}</span>
                  <IconButton size="sm" label={`Görev ${i + 1}'i kaldır`} icon={<X />} onClick={() => setTasks((ts) => ts.filter((_, k) => k !== i))} />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Select aria-label={`Görev ${i + 1} günü`} size="sm" value={String(t.day)} onValueChange={(v) => update(i, { day: Number(v) })} options={DAY_OPTIONS} />
                  <Select aria-label={`Görev ${i + 1} dersi`} size="sm" value={t.subject} onValueChange={(v) => update(i, { subject: v as SubjectId })} options={SUBJECT_OPTIONS} />
                  <Select aria-label={`Görev ${i + 1} türü`} size="sm" value={t.type} onValueChange={(v) => update(i, { type: v as TaskType, targetQuestions: v === "soru" ? (t.targetQuestions ?? 20) : undefined })} options={TYPE_OPTIONS} className="col-span-2 sm:col-span-1" />
                  <div className="col-span-2">
                    <Input aria-label={`Görev ${i + 1} konusu`} aria-invalid={re?.topic ? true : undefined} value={t.topic} onChange={(e) => update(i, { topic: e.target.value })} placeholder="Konu" className="h-8 text-meta" />
                    {re?.topic ? <p className="mt-1 text-xs text-danger">{re.topic}</p> : null}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Input aria-label={`Görev ${i + 1} süresi (dakika)`} aria-invalid={re?.minutes ? true : undefined} inputMode="numeric" value={String(t.targetMinutes || "")} onChange={(e) => update(i, { targetMinutes: Number(e.target.value.replace(/\D/g, "").slice(0, 3)) })} className="num h-8 text-meta" />
                      <span className="text-xs text-fg-muted">dk</span>
                    </div>
                    {re?.minutes ? <p className="mt-1 text-xs text-danger">{re.minutes}</p> : null}
                  </div>
                </div>
              </div>
            );
          })}
          <Button variant="outline" size="sm" onClick={() => setTasks((ts) => [...ts, { day: ts.length ? Math.min(6, ts[ts.length - 1]!.day + 1) : 0, subject: "mat", type: "soru", topic: "", targetQuestions: 20, targetMinutes: 40 }])}>
            <Plus aria-hidden /> Görev ekle
          </Button>
        </fieldset>
      </div>
    </SheetContent>
  );
}
