import type { Metadata } from "next";
import { AuditView } from "@/components/org/audit-view";

export const metadata: Metadata = { title: "Denetim kaydı" };

export default function Page() {
  return <AuditView />;
}
