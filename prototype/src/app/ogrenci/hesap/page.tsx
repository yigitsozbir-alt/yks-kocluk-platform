import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/account-settings";

export const metadata: Metadata = { title: "Hesap ayarları" };

export default function Page() {
  return <AccountSettings ctx="student" backHref="/ogrenci/daha-fazla" />;
}
