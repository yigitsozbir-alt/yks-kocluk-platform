import type { Metadata } from "next";
import { CoachNotesView } from "@/components/student/notes-view";

export const metadata: Metadata = { title: "Koç notları" };

export default function Page() {
  return <CoachNotesView />;
}
