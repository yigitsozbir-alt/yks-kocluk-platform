import type { Metadata } from "next";
import { GuardiansView } from "@/components/student/guardians-view";

export const metadata: Metadata = { title: "Veliler" };

export default function Page() {
  return <GuardiansView />;
}
