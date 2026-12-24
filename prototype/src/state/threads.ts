/**
 * Sohbetler, bakan kişinin iznine göre. Mesaj ekranı ve menüdeki okunmamış sayısı aynı yerden beslenir.
 * Okuma izni yoksa mesajlar, son mesajın zamanı ve okunmamış sayısı ekrana hiç gönderilmez.
 */
import type { Message, Thread } from "@/data/types";
import { access, type Access, type Actor } from "./access";
import type { State } from "./reducer";
import { unreadCount } from "./selectors";

export interface ThreadView {
  /** Okuma izni yoksa mesajlar ve okundu zamanları boştur. */
  thread: Thread;
  read: Access;
  write: Access;
  unread: number;
  last?: Message;
}

export function threadViews(state: Pick<State, "threads" | "relationships">, viewer: Actor): ThreadView[] {
  const side = viewer.role;
  if (side !== "student" && side !== "coach") return [];
  return state.threads
    .filter((t) => (side === "student" ? t.studentId : t.coachId) === viewer.id)
    .map((t) => {
      const read = access(state, viewer, "messages.read", t.studentId, t.coachId);
      const thread: Thread = read.ok ? t : { ...t, messages: [], readAt: { student: "", coach: "" } };
      return { thread, read, write: access(state, viewer, "messages.write", t.studentId, t.coachId), unread: unreadCount(thread, side), last: thread.messages.at(-1) };
    });
}

/** Okunmamış mesajı olan sohbet sayısı. */
export function unreadThreads(state: Pick<State, "threads" | "relationships">, viewer: Actor): number {
  return threadViews(state, viewer).filter((v) => v.unread > 0).length;
}
