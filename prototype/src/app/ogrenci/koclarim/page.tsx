import type { Metadata } from "next";
import { CoachesView } from "@/components/student/coaches-view";

export const metadata: Metadata = { title: "Koçlarım" };

export default function Page() {
  return <CoachesView />;
}
