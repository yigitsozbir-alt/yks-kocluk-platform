import type { Metadata } from "next";
import { RegisterStudent } from "@/components/auth/register";

export const metadata: Metadata = { title: "Öğrenci hesabı oluştur" };

export default function Page() {
  return <RegisterStudent />;
}
