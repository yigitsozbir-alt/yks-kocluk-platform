import type { Metadata } from "next";
import { Login } from "@/components/auth/login";

export const metadata: Metadata = { title: "Giriş yap" };

export default function Page() {
  return <Login />;
}
