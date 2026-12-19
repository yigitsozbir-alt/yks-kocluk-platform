import type { Metadata } from "next";
import { OrgStudentsView } from "@/components/org/org-students-view";

export const metadata: Metadata = { title: "Öğrenciler" };

export default function Page() {
  return <OrgStudentsView />;
}
