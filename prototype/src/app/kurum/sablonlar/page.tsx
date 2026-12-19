import type { Metadata } from "next";
import { TemplatesView } from "@/components/coach/templates-view";

export const metadata: Metadata = { title: "Şablon kütüphanesi" };

export default function Page() {
  return <TemplatesView owner="org" />;
}
