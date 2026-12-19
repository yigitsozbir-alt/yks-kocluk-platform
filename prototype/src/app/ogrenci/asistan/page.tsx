import type { Metadata } from "next";
import { AssistantPreview } from "@/components/assistant/assistant-preview";

export const metadata: Metadata = { title: "Asistan (önizleme)" };

export default function Page() {
  return <AssistantPreview role="student" />;
}
