import type { Metadata } from "next";
import { OrgSettingsView } from "@/components/org/org-settings-view";

export const metadata: Metadata = { title: "Ayarlar" };

export default function Page() {
  return <OrgSettingsView />;
}
