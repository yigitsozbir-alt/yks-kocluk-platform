import type { Metadata } from "next";
import { PrivacyView } from "@/components/student/privacy-view";

export const metadata: Metadata = { title: "Gizlilik ve veri" };

export default function Page() {
  return <PrivacyView />;
}
