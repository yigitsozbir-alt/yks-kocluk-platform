import type { Metadata } from "next";
import { ExamsView } from "@/components/student/exams-view";

export const metadata: Metadata = { title: "Denemeler" };

export default function Page() {
  return <ExamsView />;
}
