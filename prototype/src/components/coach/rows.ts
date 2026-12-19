"use client";

import { useMemo } from "react";
import { useStore, type State } from "@/state/store";
import { CURRENT_WEEK, examSummary, examsOf, riskFlags, tasksInWeek, unreadCount, weekCompletionSoFar, type Flag } from "@/state/selectors";
import { FULL_ROSTER, type RosterEntry } from "@/data/roster";
import type { ExamResult, Relationship, Thread } from "@/data/types";
import { daysSince } from "@/lib/dates";

export const COACH_ID = "burak";

/** Mesaj durumu: okunmamış (öğrenci yazdı, koç okumadı) · yanıt bekliyor (okundu, yanıtlanmadı) · güncel · kapalı (paylaşım kapalı). */
export type MsgStatus = "unread" | "awaiting" | "ok" | "closed" | "none";
export const MSG_LABEL: Record<MsgStatus, string> = { unread: "Okunmamış", awaiting: "Yanıt bekliyor", ok: "Güncel", closed: "Kapalı", none: "—" };

export interface CoachRow {
  s: RosterEntry;
  rel?: Relationship;
  active: boolean;
  canExams: boolean;
  canProgress: boolean;
  completion: number;
  plannedSoFar: number;
  lastNet: number | null;
  delta: number | null;
  lastExam: ExamResult | null;
  tytNets: number[];
  unread: number;
  thread?: Thread;
  flags: Flag[];
  idleDays: number;
  msg: MsgStatus;
}

export function buildRow(state: State, s: RosterEntry): CoachRow {
  const rel = state.relationships.find((r) => r.studentId === s.id && r.coachId === COACH_ID && r.status !== "ended");
  const active = rel?.status === "active";
  const canExams = active && rel?.scopes["exams.read"] === "on";
  const canProgress = active && rel?.scopes["progress.read"] === "on";
  const sum = canExams ? examSummary(state, s.id, "TYT") : { last: null, lastNet: null, delta: null };
  const thread = state.threads.find((t) => t.studentId === s.id && t.coachId === COACH_ID);
  const unread = thread ? unreadCount(thread, "coach") : 0;
  const lastMsg = thread?.messages[thread.messages.length - 1];
  const msg: MsgStatus = !active ? "none" : rel?.scopes.messages !== "on" ? "closed" : !thread || !lastMsg ? "none" : unread > 0 ? "unread" : lastMsg.from === "student" ? "awaiting" : "ok";
  return {
    s,
    rel,
    active,
    canExams,
    canProgress,
    completion: canProgress ? weekCompletionSoFar(state, s.id) : 0,
    plannedSoFar: tasksInWeek(state, s.id, CURRENT_WEEK).length,
    lastNet: sum.lastNet,
    delta: sum.delta,
    lastExam: sum.last,
    tytNets: canExams ? examsOf(state, s.id, "TYT").map((e) => Object.values(e.sections).reduce((a, x) => a + x.d - x.y / 4, 0)) : [],
    unread,
    thread,
    flags: active ? riskFlags(state, s, canExams) : [],
    idleDays: daysSince(s.lastActivity),
    msg,
  };
}

export function useCoachRows(): CoachRow[] {
  const { state } = useStore();
  return useMemo(() => FULL_ROSTER.filter((s) => state.relationships.some((r) => r.studentId === s.id && r.coachId === COACH_ID && r.status !== "ended")).map((s) => buildRow(state, s)), [state]);
}
