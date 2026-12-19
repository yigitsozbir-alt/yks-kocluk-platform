import type { Metadata } from "next";
import { RetentionView } from "@/components/org/retention-view";

export const metadata: Metadata = { title: "Saklama ve silme" };

export default function Page() {
  return <RetentionView />;
}
