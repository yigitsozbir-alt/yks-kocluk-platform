import type { Metadata } from "next";
import { GuardianBilling } from "@/components/guardian/guardian-billing";

export const metadata: Metadata = { title: "Faturalama" };

export default function Page() {
  return <GuardianBilling />;
}
