import type { Metadata } from "next";
import { RelationshipsView } from "@/components/org/relationships-view";

export const metadata: Metadata = { title: "İlişkiler" };

export default function Page() {
  return <RelationshipsView />;
}
