import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/account-settings";

export const metadata: Metadata = { title: "Hesabım" };

export default function Page() {
  return <AccountSettings ctx="org" backHref="/kurum/daha-fazla" />;
}
