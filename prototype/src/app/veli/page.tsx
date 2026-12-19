import type { Metadata } from "next";
import { GuardianSummary } from "@/components/guardian/guardian-summary";

export const metadata: Metadata = { title: "Özet" };

export default function Page() {
  return <GuardianSummary />;
}
