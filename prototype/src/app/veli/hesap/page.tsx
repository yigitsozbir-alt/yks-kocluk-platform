import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/account-settings";

export const metadata: Metadata = { title: "Hesap" };

export default function Page() {
  return <AccountSettings ctx="guardian" />;
}
