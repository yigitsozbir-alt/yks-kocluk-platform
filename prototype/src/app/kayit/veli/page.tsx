import type { Metadata } from "next";
import { RegisterGuardian } from "@/components/auth/register";

export const metadata: Metadata = { title: "Veli hesabı oluştur" };

export default function Page() {
  return <RegisterGuardian />;
}
