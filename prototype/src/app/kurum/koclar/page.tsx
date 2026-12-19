import type { Metadata } from "next";
import { CoachesView } from "@/components/org/coaches-view";

export const metadata: Metadata = { title: "Koçlar" };

export default function Page() {
  return <CoachesView />;
}
