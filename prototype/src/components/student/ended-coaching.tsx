"use client";

import Link from "next/link";
import { useStore } from "@/state/store";
import { coachingOf, taskLocked } from "@/state/access";
import { endReasonLabel, endedByText } from "@/state/relationship-end";
import { countedTasks } from "@/state/selectors";
import { COACHES, ELIF } from "@/data/elif";
import type { Relationship, Task } from "@/data/types";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { formatDateLong } from "@/lib/format";

/** Telefonda 44 px dokunma alanı. */
export const BTN_PHONE = "max-sm:h-control-lg max-sm:min-h-control-lg";
const coachName = (rel: Relationship) => COACHES[rel.coachId]?.name ?? "Koçun";

/** Koçun seçtiği neden ve yazdığı not; kendi sözü olduğu için tırnak içinde. Notun satır sonları boşluk olur: duyuru ekranı doldurmaz. */
export function EndReasonText({ rel }: { rel: Relationship }) {
  const reason = endReasonLabel(rel);
  if (!reason) return null;
  return (
    <>
      <p>Nedeni: “{reason}”</p>
      {rel.endNote ? <p className="[overflow-wrap:anywhere]">Notu: “{rel.endNote}”</p> : null}
    </>
  );
}

/** Koçun bitirdiği koçluk, öğrencinin ilk açtığı ekranda, kapatılana kadar durur. Öğrencinin kendi bitirdiği duyurulmaz. */
export function EndedCoachingNotice() {
  const { state, dispatch } = useStore();
  const ended = state.relationships.filter((r) => r.studentId === ELIF.id && r.endedBy === "coach" && !state.dismissedEndNotices.includes(r.id));
  if (!ended.length) return null;
  return (
    <div className="space-y-3">
      {ended.map((rel) => (
        <Banner
          key={rel.id}
          tone="info"
          title={endedByText(rel, coachName(rel))}
          action={
            <>
              <Button asChild size="sm" variant="secondary" className={BTN_PHONE}>
                <Link href="/ogrenci/koclarim">Koçlarım’ı aç</Link>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className={BTN_PHONE}
                aria-label={`Kapat: ${coachName(rel)} koçluğunun bitiş duyurusu`}
                onClick={() => {
                  dispatch({ type: "student/dismissEndNotice", relationshipId: rel.id });
                  // Düğme duyuruyla birlikte gider; klavye odağı sayfanın içeriğinde kalır.
                  document.getElementById("icerik")?.focus({ preventScroll: true });
                }}
              >
                Kapat
              </Button>
            </>
          }
        >
          <EndReasonText rel={rel} />
          <p>Atadığı görevler kilitlendi: okuyabilirsin ama işaretleyemezsin. Girdiğin kayıtlar sende duruyor.</p>
        </Banner>
      ))}
    </div>
  );
}

/** Plan ekranında: açık haftada koçluğu biten koçun görevi varsa neden kilitli olduğunu ve kaçının sayılmadığını söyler. */
export function LockedTasksNote({ tasks }: { tasks: Task[] }) {
  const { state } = useStore();
  const byCoaching = new Map<Relationship, Task[]>();
  for (const t of tasks) {
    const rel = taskLocked(state, t) ? coachingOf(state, t) : undefined;
    if (rel) byCoaching.set(rel, [...(byCoaching.get(rel) ?? []), t]);
  }
  return [...byCoaching].map(([rel, list]) => {
    const waiting = list.length - countedTasks(state, list).length;
    return (
      <Banner key={rel.id} tone="neutral" className="mb-3" title={`${coachName(rel)} ile koçluğun sona erdi`}>
        Atadığı görevler {rel.endedAt ? `${formatDateLong(rel.endedAt)} tarihinden beri ` : ""}kilitli: okuyabilirsin ama işaretleyemezsin.
        {waiting ? ` Kalan ${waiting} görev haftalık sayılara katılmaz.` : ""}
      </Banner>
    );
  });
}
