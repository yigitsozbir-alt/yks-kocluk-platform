import type { Metadata } from "next";
import { DesignSystem } from "@/components/public/design-system";

export const metadata: Metadata = { title: "Tasarım sistemi" };

export default function Page() {
  return <DesignSystem />;
}
