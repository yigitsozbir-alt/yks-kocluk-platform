import type { Metadata } from "next";
import { AssistantPreview } from "@/components/assistant/assistant-preview";

export const metadata: Metadata = { title: "Koç asistanı (önizleme)" };

export default function Page() {
  return <AssistantPreview role="coach" />;
}
