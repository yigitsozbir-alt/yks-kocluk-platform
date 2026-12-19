import type { Metadata } from "next";
import { RegisterOrg } from "@/components/auth/register";

export const metadata: Metadata = { title: "Kurum hesabı oluştur" };

export default function Page() {
  return <RegisterOrg />;
}
