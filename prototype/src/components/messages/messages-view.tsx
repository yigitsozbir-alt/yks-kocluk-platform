"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, Ellipsis, Flag, Inbox, Info, Lock, MessageCircle, Search, SendHorizontal, ShieldCheck } from "lucide-react";
import { useStore } from "@/state/store";
import { can, DEMO_COACH, DEMO_STUDENT, type Denial } from "@/state/access";
import { unreadCount } from "@/state/selectors";
import { threadViews, type ThreadView } from "@/state/threads";
import type { Message } from "@/data/types";
import { COACHES } from "@/data/elif";
import { findStudent } from "@/data/roster";
import { Avatar } from "@/components/ui/avatar";
import { Badge, CountBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { RadioCards } from "@/components/ui/radio-cards";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { ALT_EYLEM, useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { DEMO_TODAY, diffDays, isoDay, newestFirst } from "@/lib/dates";
import { formatDateLong, formatDayMonthShort, formatTime, formatWeekday, matchesSearch, trCollator } from "@/lib/format";

export type MessagesRole = "student" | "coach";

const MAX_LEN = 2000;

interface ThreadInfo extends ThreadView {
  /** Karşı tarafın adı */
  name: string;
  sub: string;
  ended: boolean;
}

/** Yazışmanın neden kapalı olduğu, kısa. Listede önizlemenin yerinde, açılan sohbette başlık olarak durur. */
function closedLabel(reason: Denial | null): string {
  if (reason === "pending") return "Koçluk henüz başlamadı";
  if (reason === "scope_pending") return "Veli onayı bekleniyor";
  if (reason === "scope_off") return "Mesajlaşma kapalı";
  return "Yazışma kapandı";
}

/** Aynı nedenin açıklaması: ne oldu ve yazışma ne zaman açılır. */
function closedText(role: MessagesRole, reason: Denial | null): string {
  if (reason === "pending") return "Koçluk başlayınca yazışabilirsiniz.";
  if (reason === "scope_pending") return "Mesajlaşma için veli onayı bekleniyor. Onaylanınca yazışabilirsiniz.";
  if (reason === "scope_off") return role === "student" ? "Mesajlaşmayı kapattın. Yeniden yazışmak için “Mesajlaşma” paylaşımını aç." : "Öğrenci mesajlaşmayı kapattı. Yeniden açtığında yazışma kaldığı yerden sürer.";
  return role === "student" ? "Bu koçluk ilişkisi sona erdi. Geçmiş mesajlar salt okunurdur; yeni mesaj gönderilemez." : "Bu koçluk sona erdi; yazışmayı artık göremezsin.";
}

function basePath(role: MessagesRole) {
  return role === "student" ? "/ogrenci/mesajlar" : "/koc/mesajlar";
}

function useThreads(role: MessagesRole): ThreadInfo[] {
  const { threads, relationships } = useStore().state;
  return useMemo(() => {
    const infos = threadViews({ threads, relationships }, role === "student" ? DEMO_STUDENT : DEMO_COACH).map((v): ThreadInfo => {
      const ended = v.write.reason === "ended" || v.write.reason === "none";
      if (role === "student") {
        const c = COACHES[v.thread.coachId];
        return { ...v, name: c?.name ?? "Koç", sub: c?.orgName ?? "", ended };
      }
      const s = findStudent(v.thread.studentId);
      const profile = can({ relationships }, DEMO_COACH, "profile.read", v.thread.studentId) ? s : undefined;
      return { ...v, name: s?.name ?? "Öğrenci", sub: profile ? `${profile.grade === "Mezun" ? "Mezun" : `${profile.grade}. sınıf`} · ${profile.field}` : "", ended };
    });
    // Etkin sohbetler önce, sonra son mesaj zamanına göre yeniden eskiye
    return infos.sort((a, b) => Number(a.ended) - Number(b.ended) || newestFirst(a.last?.at, b.last?.at));
  }, [threads, relationships, role]);
}

/** Paylaşılan mesajlaşma ekranı: mobilde liste → sohbet, md ve üstünde iki bölme. */
export function MessagesView({ role, selectedId }: { role: MessagesRole; selectedId?: string }) {
  const threads = useThreads(role);
  const selected = selectedId ? threads.find((t) => t.thread.id === selectedId) : undefined;

  return (
    <div
      className={cn(
        "md:grid md:h-[calc(100dvh-8.5rem)] md:min-h-[520px] md:grid-cols-[17rem_minmax(0,1fr)] md:overflow-hidden md:rounded-card md:border md:border-line md:bg-surface md:shadow-xs lg:h-[calc(100dvh-9rem)] lg:grid-cols-[20rem_minmax(0,1fr)]",
        selected && "max-md:-mb-24",
      )}
    >
      <ThreadList role={role} threads={threads} selectedId={selectedId} className={selected ? "max-md:hidden" : undefined} />
      {selected ? (
        <Conversation key={`${selected.thread.id}-${selected.read.ok}`} role={role} info={selected} />
      ) : selectedId ? (
        <section className="flex min-h-[50vh] items-center justify-center md:min-h-0" aria-label="Sohbet">
          <EmptyState
            icon={<Inbox />}
            title="Sohbet bulunamadı"
            description="Bu sohbet kaldırılmış olabilir ya da erişimin yok."
            action={
              <Button asChild variant="secondary">
                <Link href={basePath(role)}>Mesajlara dön</Link>
              </Button>
            }
          />
        </section>
      ) : (
        <section className="hidden items-center justify-center bg-canvas/40 md:flex" aria-label="Sohbet">
          <EmptyState
            icon={<MessageCircle />}
            title="Bir sohbet seç"
            description={role === "student" ? "Koçlarınla yazışmaların burada görünür. Velin bu mesajları göremez." : "Soldaki listeden bir öğrenci seçerek yazışmayı aç."}
          />
        </section>
      )}
    </div>
  );
}

function ThreadList({ role, threads, selectedId, className }: { role: MessagesRole; threads: ThreadInfo[]; selectedId?: string; className?: string }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const totalUnread = threads.reduce((s, t) => s + t.unread, 0);
  const visible = threads
    .filter((t) => (filter === "unread" ? t.unread > 0 : true))
    .filter((t) => (query ? matchesSearch(t.name, query) : true));
  const sorted = role === "coach" && query ? [...visible].sort((a, b) => trCollator.compare(a.name, b.name)) : visible;

  return (
    <section aria-labelledby="mesajlar-baslik" className={cn("flex min-h-0 flex-col md:border-r md:border-line-subtle", className)}>
      <div className="space-y-3 pb-3 md:border-b md:border-line-subtle md:px-4 md:pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <h1 id="mesajlar-baslik" className="text-2xl font-semibold tracking-tight text-fg md:text-lg">
            Mesajlar
          </h1>
          <p className="text-meta text-fg-muted" aria-live="polite">
            {totalUnread > 0 ? `${totalUnread} okunmamış` : "Hepsi okundu"}
          </p>
        </div>
        {role === "coach" ? (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
              <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Öğrenci ara" aria-label="Öğrenci ara" className="pl-9" />
            </div>
            <Segmented
              label="Sohbet filtresi"
              value={filter}
              onValueChange={setFilter}
              size="sm"
              options={[
                { value: "all", label: "Tümü" },
                { value: "unread", label: `Okunmamış${totalUnread ? ` (${threads.filter((t) => t.unread).length})` : ""}` },
              ]}
            />
          </>
        ) : null}
      </div>
      {sorted.length === 0 ? (
        <EmptyState
          compact
          icon={<Inbox />}
          title={query ? "Eşleşen sohbet yok" : filter === "unread" ? "Okunmamış mesaj yok" : "Henüz sohbet yok"}
          description={query ? "Aramayı değiştirmeyi dene." : role === "student" ? "Bir koçla bağlantı kurduğunda sohbet burada açılır." : undefined}
        />
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-line-subtle overflow-hidden rounded-card border border-line bg-surface md:overflow-y-auto md:rounded-none md:border-0 md:bg-transparent" aria-label="Sohbetler">
          {sorted.map((t) => (
            <ThreadRow key={t.thread.id} role={role} info={t} active={t.thread.id === selectedId} />
          ))}
        </ul>
      )}
      {role === "student" ? (
        <p className="mt-3 flex items-start gap-2 px-1 text-meta leading-relaxed text-fg-muted md:mt-0 md:border-t md:border-line-subtle md:px-4 md:py-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          Mesajlar yalnızca sen ve koçun arasındadır; velin göremez.
        </p>
      ) : null}
    </section>
  );
}

function ThreadRow({ role, info, active }: { role: MessagesRole; info: ThreadInfo; active: boolean }) {
  const me = role;
  const preview = !info.read.ok ? closedLabel(info.read.reason) : info.last ? `${info.last.from === me ? "Sen: " : ""}${info.last.text}` : "Henüz mesaj yok";
  return (
    <li>
      <Link
        href={`${basePath(role)}/${info.thread.id}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-hover focus-visible:relative focus-visible:z-10",
          active && "bg-subtle hover:bg-subtle md:shadow-[inset_2px_0_0_var(--action-primary)]",
        )}
      >
        <Avatar name={info.name} size="md" tone={role === "student" ? "coach" : "student"} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className={cn("truncate text-body text-fg", info.unread > 0 ? "font-semibold" : "font-medium")}>{info.name}</span>
            {info.last ? <span className="num ml-auto shrink-0 text-xs text-fg-muted">{shortStamp(info.last.at)}</span> : null}
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <span className={cn("line-clamp-1 flex-1 text-meta", info.unread > 0 ? "text-fg" : "text-fg-muted")}>{preview}</span>
            <CountBadge count={info.unread} label={`${info.unread} okunmamış mesaj`} />
          </span>
          {info.ended ? (
            <Badge tone="neutral" size="sm" className="mt-1.5" icon={<Lock />}>
              İlişki sona erdi
            </Badge>
          ) : info.sub ? (
            <span className="mt-0.5 block truncate text-xs text-fg-muted">{info.sub}</span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}

function shortStamp(iso: string) {
  const d = diffDays(isoDay(new Date(iso)), DEMO_TODAY);
  if (d === 0) return formatTime(iso);
  if (d === -1) return "Dün";
  if (d > -7) return formatWeekday(iso);
  return formatDayMonthShort(iso);
}

function dayLabel(day: string) {
  const d = diffDays(day, DEMO_TODAY);
  if (d === 0) return "Bugün";
  if (d === -1) return "Dün";
  if (d > -7) return formatWeekday(day);
  return formatDateLong(day);
}

function Conversation({ role, info }: { role: MessagesRole; info: ThreadInfo }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const { thread } = info;
  const other = role === "student" ? "coach" : "student";
  // Açılış anındaki okuma zamanı: "okunmamış" ayırıcısı bu değere göre çizilir.
  const [openedReadAt] = useState(thread.readAt[role]);
  const [draft, setDraft] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const firstUnreadId = thread.messages.find((m) => m.from === other && m.at > openedReadAt)?.id;
  const msgCount = thread.messages.length;

  useEffect(() => {
    if (unreadCount(thread, role) > 0) dispatch({ type: "thread/read", threadId: thread.id, by: role });
  }, [thread, role, dispatch]);

  useEffect(() => {
    // md ve üstünde mesaj alanı kendi içinde kayar; mobilde sayfa kayar.
    if (window.matchMedia("(min-width: 768px)").matches) endRef.current?.scrollIntoView({ block: "end" });
    else window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [msgCount]);

  const groups = useMemo(() => {
    const out: { day: string; items: Message[] }[] = [];
    for (const m of thread.messages) {
      const day = isoDay(new Date(m.at));
      const g = out.at(-1);
      if (g && g.day === day) g.items.push(m);
      else out.push({ day, items: [m] });
    }
    return out;
  }, [thread.messages]);

  const lastOwn = [...thread.messages].reverse().find((m) => m.from === role);
  const seen = lastOwn ? thread.readAt[other] >= lastOwn.at : false;

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    dispatch({ type: "message/send", threadId: thread.id, from: role, text: text.slice(0, MAX_LEN) });
    setDraft("");
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  return (
    <section aria-labelledby="sohbet-baslik" className="flex min-h-0 flex-col">
      <header className="sticky top-14 z-10 -mx-4 flex items-center gap-3 border-b border-line-subtle bg-chrome px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 md:static md:mx-0 md:bg-surface md:px-5 md:py-3">
        <Link href={basePath(role)} aria-label="Sohbet listesine dön" className="-ml-2 inline-flex size-10 shrink-0 items-center justify-center rounded-md text-fg-secondary hover:bg-hover hover:text-fg md:hidden">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <Avatar name={info.name} size="md" tone={role === "student" ? "coach" : "student"} />
        <div className="min-w-0 flex-1">
          <h2 id="sohbet-baslik" className="truncate text-body font-semibold text-fg">
            {info.name}
          </h2>
          {info.ended || info.sub ? <p className="truncate text-xs text-fg-muted">{!info.ended ? info.sub : info.read.ok ? "İlişki sona erdi · salt okunur" : "İlişki sona erdi"}</p> : null}
        </div>
        {role === "coach" && !info.ended ? (
          <Button asChild variant="ghost" size="sm" className="max-sm:hidden">
            <Link href={`/koc/ogrenciler/${thread.studentId}`}>Öğrenci özeti</Link>
          </Button>
        ) : null}
        <Menu>
          <MenuTrigger asChild>
            <IconButton label="Sohbet seçenekleri" icon={<Ellipsis />} />
          </MenuTrigger>
          <MenuContent>
            {role === "coach" ? (
              info.ended ? null : (
                <MenuItem asChild className="sm:hidden">
                  <Link href={`/koc/ogrenciler/${thread.studentId}`}>
                    <Info /> Öğrenci özeti
                  </Link>
                </MenuItem>
              )
            ) : (
              <MenuItem asChild>
                <Link href="/ogrenci/koclarim">
                  <Info /> Koç ilişkisi ve izinler
                </Link>
              </MenuItem>
            )}
            <MenuItem destructive onSelect={() => setReportOpen(true)}>
              <Flag /> Sohbeti bildir
            </MenuItem>
          </MenuContent>
        </Menu>
      </header>

      {!info.read.ok ? (
        <div className="flex min-h-[50vh] flex-1 items-center justify-center md:min-h-0">
          <EmptyState icon={<Lock />} title={closedLabel(info.read.reason)} description={closedText(role, info.read.reason)} />
        </div>
      ) : (
        <div className="min-h-0 flex-1 md:overflow-y-auto" tabIndex={0} role="region" aria-label="Mesaj geçmişi">
          <div role="log" aria-label={`${info.name} ile mesajlar`} aria-live="polite" aria-relevant="additions" className="space-y-1 py-4 md:px-5">
            {groups.map((g) => (
              <div key={g.day} className="space-y-1">
                <div className="flex items-center gap-3 py-3" role="separator" aria-label={dayLabel(g.day)}>
                  <span className="h-px flex-1 bg-line-subtle" aria-hidden />
                  <span className="text-xs font-medium text-fg-muted">{dayLabel(g.day)}</span>
                  <span className="h-px flex-1 bg-line-subtle" aria-hidden />
                </div>
                {g.items.map((m, i) => {
                  const mine = m.from === role;
                  const prev = g.items[i - 1];
                  const grouped = prev?.from === m.from;
                  return (
                    <div key={m.id}>
                      {m.id === firstUnreadId ? (
                        <div className="flex items-center gap-3 py-2" role="separator" aria-label="Okunmamış mesajlar">
                          <span className="h-px flex-1 bg-primary/40" aria-hidden />
                          <span className="text-xs font-semibold text-link">Okunmamış</span>
                          <span className="h-px flex-1 bg-primary/40" aria-hidden />
                        </div>
                      ) : null}
                      <div className={cn("flex", mine ? "justify-end" : "justify-start", !grouped && "pt-2")}>
                        <div className={cn("max-w-[85%] sm:max-w-[70%]")}>
                          <p
                            className={cn(
                              "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-body leading-relaxed",
                              mine ? "rounded-br-md bg-primary text-on-primary" : "rounded-bl-md border border-line-subtle bg-subtle text-fg",
                            )}
                          >
                            <span className="sr-only">{mine ? "Sen: " : `${info.name}: `}</span>
                            {m.text}
                          </p>
                          <p className={cn("num mt-1 px-1 text-caption text-fg-muted", mine && "text-right")}>
                            <time dateTime={m.at}>{formatTime(m.at)}</time>
                            {mine && m.id === lastOwn?.id ? <span> · {seen ? "Görüldü" : "Gönderildi"}</span> : null}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            {thread.messages.length === 0 ? (
              <EmptyState compact icon={<MessageCircle />} title="Henüz mesaj yok" description={!info.write.ok ? undefined : role === "student" ? "Koçuna ilk mesajını yaz." : "Öğrenciye ilk mesajını yaz."} />
            ) : null}
          </div>
          <div ref={endRef} aria-hidden />
        </div>
      )}

      {!info.read.ok ? null : info.write.ok ? (
        <form
          {...ALT_EYLEM}
          className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 border-t border-line-subtle bg-chrome px-4 pb-3 pt-3 backdrop-blur-md sm:-mx-6 sm:px-6 md:static md:mx-0 md:bg-surface md:px-5 md:pb-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label htmlFor="mesaj-yaz" className="sr-only">
            {info.name} kişisine mesaj yaz
          </label>
          <div className="flex items-end gap-2">
            <Textarea
              id="mesaj-yaz"
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, MAX_LEN))}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder="Mesaj yaz…"
              aria-describedby="mesaj-ipucu"
              autoGrow
            />
            <IconButton type="submit" label="Gönder" icon={<SendHorizontal />} variant="primary" size="lg" disabled={!draft.trim()} />
          </div>
          <p id="mesaj-ipucu" className="mt-1.5 flex justify-between gap-2 text-xs text-fg-muted">
            <span>
              <span className="max-sm:hidden">Enter gönderir, Shift + Enter yeni satır. </span>Prototip: mesaj yalnızca bu sekmede tutulur, kimseye gitmez.
            </span>
            {draft.length > MAX_LEN - 200 ? <span className="num shrink-0">{draft.length}/{MAX_LEN}</span> : null}
          </p>
        </form>
      ) : (
        <div className="border-t border-line-subtle py-4 md:px-5">
          <p className="flex items-start gap-2 text-sm text-fg-secondary">
            <Lock className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden />
            <span>
              {closedText(role, info.write.reason)}
              {role === "student" && info.write.reason === "scope_off" ? (
                <>
                  {" "}
                  <Link href="/ogrenci/gizlilik#paylasim" className="font-medium text-link underline underline-offset-2 hover:decoration-2">
                    Paylaşımı düzenle
                  </Link>
                </>
              ) : null}
            </span>
          </p>
        </div>
      )}

      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} name={info.name} onDone={() => toast({ title: "Bildirim kaydedildi (prototip)", description: "Hiçbir yere gönderilmedi. Üretimde bildirimin kime ulaşacağı henüz karar aşamasında.", tone: "info" })} />
    </section>
  );
}

type ReportReason = "dil" | "zorbalik" | "kisisel" | "diger";

function ReportDialog({ open, onOpenChange, name, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; name: string; onDone: () => void }) {
  const [reason, setReason] = useState<ReportReason | "">("");
  const [detail, setDetail] = useState("");
  const [error, setError] = useState(false);
  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setReason("");
      setDetail("");
      setError(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        title="Sohbeti bildir"
        description={`${name} ile olan yazışmada rahatsız edici ya da güvensiz bir durum varsa bize bildir.`}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Vazgeç</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                if (!reason) {
                  setError(true);
                  return;
                }
                close(false);
                onDone();
              }}
            >
              Bildir
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p id="bildir-neden" className="mb-2 text-sm font-medium text-fg">
              Neden <span className="text-danger">*</span>
            </p>
            <RadioCards<ReportReason>
              label="Bildirme nedeni"
              value={reason}
              onValueChange={(v) => {
                setReason(v);
                setError(false);
              }}
              columns="grid-cols-1"
              describedBy={error ? "bildir-hata" : undefined}
              options={[
                { value: "dil", label: "Uygunsuz dil" },
                { value: "zorbalik", label: "Taciz, tehdit veya zorbalık" },
                { value: "kisisel", label: "Uygunsuz kişisel bilgi isteniyor" },
                { value: "diger", label: "Diğer" },
              ]}
            />
            {error ? (
              <p id="bildir-hata" className="mt-2 text-sm text-danger" role="alert">
                Bir neden seç.
              </p>
            ) : null}
          </div>
          <Field label="Açıklama" optional hint="En fazla 500 karakter.">
            {(a) => <Textarea {...a} value={detail} maxLength={500} onChange={(e) => setDetail(e.target.value)} rows={3} />}
          </Field>
          <p className="rounded-lg bg-subtle px-3 py-2.5 text-meta leading-relaxed text-fg-secondary">
            Acil bir tehlike varsa beklemeden 112’yi ara. Bu prototipte bildirim yalnızca ekranda gösterilir, hiçbir yere iletilmez.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
