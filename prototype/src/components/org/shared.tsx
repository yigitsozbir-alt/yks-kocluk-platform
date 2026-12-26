"use client";

import type { State } from "@/state/store";
import type { Relationship, RelationshipStatus } from "@/data/types";
import type { BadgeTone } from "@/components/ui/badge";

export const REL_STATUS: Record<RelationshipStatus, { label: string; tone: BadgeTone; hint: string }> = {
  active: { label: "Etkin", tone: "success", hint: "Koltuk atanmış, ilişki sürüyor." },
  pending_seat: { label: "Koltuk bekliyor", tone: "warning", hint: "Öğrenci kabul etti; koltuk eklenince etkinleşir." },
  pending_guardian: { label: "Veli onayı bekliyor", tone: "info", hint: "Öğrenci reşit değil; veli onaylayınca etkinleşir. Koltuk tüketmez." },
  ended: { label: "Sona erdi", tone: "neutral", hint: "İlişki bitti; koltuk boşaldı." },
};

export const BILLING_LABEL: Record<Relationship["billing"], string> = {
  org_pays: "Kurum öder",
  student_pays: "Öğrenci/veli öder",
  offline: "Platform dışında",
};

export function seatUsage(state: State) {
  const used = state.orgStudents.filter((s) => s.status === "active" && s.billing === "org_pays").length;
  const pendingSeat = state.orgStudents.filter((s) => s.status === "pending_seat").length;
  const pendingGuardian = state.orgStudents.filter((s) => s.status === "pending_guardian").length;
  return { used, total: state.orgSettings.seats, free: Math.max(0, state.orgSettings.seats - used), pendingSeat, pendingGuardian };
}

export function coachOptions(state: State, opts: { includeSuspended?: boolean } = {}) {
  return state.members
    .filter((m) => m.role === "coach" && (opts.includeSuspended || m.status === "active"))
    .map((m) => ({ value: m.id, label: m.status === "suspended" ? `${m.name} (askıda)` : m.name }));
}

/** Öğrenci devralabilecek koçlar, yükleri ve varsa öğrenci sınırlarıyla. `adding`: devredilecek öğrenci sayısı. */
export function transferOptions(state: State, adding: number, exclude: string[] = []) {
  return coachOptions(state)
    .filter((o) => !exclude.includes(o.value))
    .map((o) => {
      const cap = coachCapacity(state, o.value);
      const load = coachLoad(state, o.value);
      return { ...o, label: cap === null ? `${o.label} · ${load} öğrenci` : `${o.label} · ${load}/${cap}${load + adding > cap ? " (sınır aşılır)" : ""}` };
    });
}

export function memberName(state: State, id: string | null) {
  if (id === null) return "Atanmadı";
  return state.members.find((m) => m.id === id)?.name ?? "—";
}

/** Koçun etkin ve bekleyen öğrenci sayısı (biten ilişkiler hariç). */
export function coachLoad(state: State, id: string) {
  return state.orgStudents.filter((s) => s.coachId === id && s.status !== "ended").length;
}

/** Koç kapasitesi: null = belirlenmedi (açık karar). */
export function coachCapacity(state: State, id: string): number | null {
  return state.orgSettings.coachCapacity[id] ?? null;
}

export function unassignedStudents(state: State) {
  return state.orgStudents.filter((s) => s.coachId === null && s.status !== "ended");
}

/** Yeniden doğrulama gerektiren işlemler için dürüst prototip notu (SECURITY §2.4) */
export function ReauthNote() {
  return <p className="text-meta text-fg-muted">Gerçek üründe bu işlem son 10 dakika içinde parola ve iki aşamalı doğrulama ister. Prototipte bu adım atlanır.</p>;
}
