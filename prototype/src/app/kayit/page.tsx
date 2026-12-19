import type { Metadata } from "next";
import { RoleSelect } from "@/components/auth/register";

export const metadata: Metadata = { title: "Hesap oluştur" };

export default function Page() {
  return <RoleSelect />;
}
