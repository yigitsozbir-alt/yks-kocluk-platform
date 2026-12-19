import type { Metadata } from "next";
import { GuardianApprovals } from "@/components/guardian/guardian-approvals";

export const metadata: Metadata = { title: "Onaylar" };

export default function Page() {
  return <GuardianApprovals />;
}
