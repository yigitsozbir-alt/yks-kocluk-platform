import type { Metadata } from "next";
import { TemplatesView } from "@/components/coach/templates-view";

export const metadata: Metadata = { title: "Şablonlar" };

export default function Page() {
  return <TemplatesView owner="coach" />;
}
