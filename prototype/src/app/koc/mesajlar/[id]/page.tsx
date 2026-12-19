import type { Metadata } from "next";
import { MessagesView } from "@/components/messages/messages-view";
import { ALL_THREADS, EXTRA_DATA } from "@/data/roster";

export const metadata: Metadata = { title: "Sohbet" };

// Ölçek örneğindeki öğrencilerin sohbetleri de önceden üretilir (statik dışa aktarmada istek anında sayfa üretilemez).
export function generateStaticParams() {
  return [...ALL_THREADS, ...EXTRA_DATA.threads].filter((t) => t.coachId === "burak").map((t) => ({ id: t.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MessagesView role="coach" selectedId={id} />;
}
