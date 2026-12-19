import type { Metadata } from "next";
import { CoachHome } from "@/components/coach/coach-home";

export const metadata: Metadata = { title: "Öğrenciler" };

export default function Page() {
  return <CoachHome />;
}
