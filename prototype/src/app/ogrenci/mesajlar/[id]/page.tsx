import type { Metadata } from "next";
import { MessagesView } from "@/components/messages/messages-view";
import { ALL_THREADS } from "@/data/roster";

export const metadata: Metadata = { title: "Sohbet" };

export function generateStaticParams() {
  return ALL_THREADS.filter((t) => t.studentId === "elif").map((t) => ({ id: t.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MessagesView role="student" selectedId={id} />;
}
