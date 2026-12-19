import type { Metadata } from "next";
import { OrgBillingView } from "@/components/org/billing-view";

export const metadata: Metadata = { title: "Faturalama" };

export default function Page() {
  return <OrgBillingView />;
}
