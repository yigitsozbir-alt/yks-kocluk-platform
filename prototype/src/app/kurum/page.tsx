import type { Metadata } from "next";
import { OrgOverview } from "@/components/org/org-overview";

export const metadata: Metadata = { title: "Genel bakış" };

export default function Page() {
  return <OrgOverview />;
}
