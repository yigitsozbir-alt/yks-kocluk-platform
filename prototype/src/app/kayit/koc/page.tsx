import type { Metadata } from "next";
import { RegisterCoach } from "@/components/auth/register";

export const metadata: Metadata = { title: "Koç hesabı oluştur" };

export default function Page() {
  return <RegisterCoach />;
}
